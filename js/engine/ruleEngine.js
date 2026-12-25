/**
 * ruleEngine.js — 因果連鎖解析、盲盒機率擲骰、道德分數累加與結尾稱號判定
 */

import { TRAIT_KEYS } from '../state.js';

/**
 * 依據目前持有旗標，解析本關實際套用的題目與選項（含因果變體）
 */
export function resolveLevel(rawLevel, flags = []) {
  const flagSet = new Set(flags);
  let activeVariant = null;

  if (Array.isArray(rawLevel.variants)) {
    for (const variant of rawLevel.variants) {
      const okOne = !variant.requiresFlag || flagSet.has(variant.requiresFlag);
      const okAll =
        !Array.isArray(variant.requiresAll) ||
        variant.requiresAll.every((f) => flagSet.has(f));
      const okNot =
        !variant.excludesFlag || !flagSet.has(variant.excludesFlag);
      if (okOne && okAll && okNot) {
        activeVariant = variant;
        break;
      }
    }
  }

  if (!activeVariant) {
    return {
      ...rawLevel,
      isCausalHit: false,
      causalNote: rawLevel.causalNote || '',
    };
  }

  return {
    ...rawLevel,
    tag: activeVariant.tag ?? rawLevel.tag,
    title: activeVariant.title ?? rawLevel.title,
    desc: activeVariant.desc ?? rawLevel.desc,
    timeLimit: activeVariant.timeLimit !== undefined ? activeVariant.timeLimit : rawLevel.timeLimit,
    isBlindBox: activeVariant.isBlindBox !== undefined ? activeVariant.isBlindBox : rawLevel.isBlindBox,
    causalNote: activeVariant.causalNote || '因果回響已觸發：你先前留下的選擇改寫了這條軌道。',
    pull: activeVariant.pull ? { ...rawLevel.pull, outcomeRoll: null, setFlags: [], flagNote: '', ...activeVariant.pull } : rawLevel.pull,
    stay: activeVariant.stay ? { ...rawLevel.stay, outcomeRoll: null, setFlags: [], flagNote: '', ...activeVariant.stay } : rawLevel.stay,
    isCausalHit: true,
  };
}

/**
 * 依機率權重抽取盲盒／擲骰結果
 */
function rollOutcome(outcomeRoll) {
  const outcomes = outcomeRoll?.outcomes || [];
  if (!outcomes.length) return null;

  const totalChance = outcomes.reduce((acc, item) => acc + (Number(item.chance) || 0), 0);
  let r = Math.random() * (totalChance > 0 ? totalChance : 1);

  for (const item of outcomes) {
    r -= Number(item.chance) || 0;
    if (r <= 0) return item;
  }
  return outcomes[outcomes.length - 1];
}

/**
 * 合併道德傾向分數
 */
function mergeTraits(base = {}, extra = {}) {
  const out = {};
  for (const key of TRAIT_KEYS) {
    const val = (Number(base[key]) || 0) + (Number(extra[key]) || 0);
    if (val !== 0) out[key] = val;
  }
  return out;
}

/**
 * 結算玩家抉擇並回傳完整的更新資訊（不直接變更 DOM）
 */
export function resolveChoice(state, level, choiceKey, { timedOut = false } = {}) {
  const option = choiceKey === 'pull' ? level.pull : level.stay;
  const pullVotePct = Number(level.pull?.votePct ?? 50);
  const stayVotePct = 100 - pullVotePct;

  let deaths = Number(option.deaths) || 0;
  let verdict = option.verdict || (choiceKey === 'pull' ? '你拉下了控制桿' : '你選擇維持不動');
  let commentary = option.commentary || '';
  let traitDelta = mergeTraits(option.traits);
  let effect = option.effect || (deaths === 0 ? 'confetti' : 'explosion');
  let addedFlags = Array.isArray(option.setFlags) ? [...option.setFlags] : [];
  let rollResult = null;

  if (option.outcomeRoll) {
    const rolled = rollOutcome(option.outcomeRoll);
    if (rolled) {
      rollResult = {
        prompt: option.outcomeRoll.label || '盲盒揭曉',
        badgeText: rolled.badgeText || '命運擲骰',
        chancePct: Math.round((Number(rolled.chance) || 0) * 100),
      };
      if (rolled.deaths !== undefined) deaths = Number(rolled.deaths) || 0;
      if (rolled.verdict) verdict = rolled.verdict;
      if (rolled.commentary) commentary = rolled.commentary;
      if (rolled.effect) effect = rolled.effect;
      if (rolled.traits) traitDelta = mergeTraits(traitDelta, rolled.traits);
      if (Array.isArray(rolled.setFlags)) {
        addedFlags = [...addedFlags, ...rolled.setFlags];
      }
    }
  }

  // 超時罰站自動視同不作為
  if (timedOut) {
    verdict = `超時失速！${verdict}`;
    commentary = `倒數歸零時你的手還僵在半空中，電車替你做了決定。${commentary}`;
    traitDelta = mergeTraits(traitDelta, { chaos: 1 });
  }

  // 去重並記錄新旗標（只留下本題新增的因果標記給 UI 顯示）
  const existing = new Set(state.flags);
  const newlySetFlags = [];
  for (const f of addedFlags) {
    if (!existing.has(f)) {
      existing.add(f);
      newlySetFlags.push(f);
    }
  }

  // 寫回狀態
  state.totalDeaths += deaths;
  if (choiceKey === 'pull') state.pulledCount += 1;
  if (rollResult) state.rollCount += 1;
  if (level.isCausalHit) state.causalHits += 1;
  state.flags = [...existing];

  for (const key of TRAIT_KEYS) {
    state.traits[key] = (Number(state.traits[key]) || 0) + (Number(traitDelta[key]) || 0);
  }

  const causalMessage = level.isCausalHit
    ? level.causalNote
    : (option.flagNote && newlySetFlags.length ? option.flagNote : '');

  const record = {
    levelId: level.id,
    tag: level.tag,
    title: level.title,
    choice: choiceKey,
    choiceLabel: option.label,
    timedOut,
    deaths,
    verdict,
    usedRoll: Boolean(rollResult),
    rollText: rollResult ? `${rollResult.badgeText}（${rollResult.chancePct}%）` : '',
    causalHit: Boolean(level.isCausalHit),
  };

  state.history.push(record);

  return {
    choiceKey,
    timedOut,
    deaths,
    verdict,
    commentary,
    traitDelta,
    effect,
    rollResult,
    causalMessage,
    newlySetFlags,
    poll: {
      pullPct: pullVotePct,
      stayPct: stayVotePct,
      playerPct: choiceKey === 'pull' ? pullVotePct : stayVotePct,
      isMajority:
        (choiceKey === 'pull' && pullVotePct >= stayVotePct) ||
        (choiceKey === 'stay' && stayVotePct >= pullVotePct),
    },
    record,
  };
}

/**
 * 找出分數最高的道德維度
 */
export function getDominantTrait(traits) {
  let bestKey = 'utilitarian';
  let bestVal = -Infinity;
  for (const key of TRAIT_KEYS) {
    const val = Number(traits[key]) || 0;
    if (val > bestVal) {
      bestVal = val;
      bestKey = key;
    }
  }
  return bestKey;
}

/**
 * 依總犧牲、拉桿次數與四維光譜匹配結尾稱號
 */
export function evaluateTitle(state, titlesData = []) {
  const dominant = getDominantTrait(state.traits);

  for (const entry of titlesData) {
    const rule = entry.rule || {};
    if (rule.fallback) return entry;

    if (rule.maxDeaths !== undefined && state.totalDeaths > rule.maxDeaths) continue;
    if (rule.minDeaths !== undefined && state.totalDeaths < rule.minDeaths) continue;
    if (rule.minPulled !== undefined && state.pulledCount < rule.minPulled) continue;
    if (rule.maxPulled !== undefined && state.pulledCount > rule.maxPulled) continue;
    if (rule.minCausalHits !== undefined && state.causalHits < rule.minCausalHits) continue;
    if (rule.minRolls !== undefined && state.rollCount < rule.minRolls) continue;
    if (rule.dominantTrait && dominant !== rule.dominantTrait) continue;

    if (rule.minTrait) {
      const ok = Object.entries(rule.minTrait).every(
        ([k, v]) => (Number(state.traits[k]) || 0) >= Number(v)
      );
      if (!ok) continue;
    }

    return entry;
  }

  return titlesData[titlesData.length - 1] || {
    id: 'default',
    kicker: 'END REPORT // SURVIVOR',
    name: '兼職電車長',
    subtitle: '你順利開完了 100 道軌道，哲學系教授決定給你一顆微妙的印章。',
    accent: '#f5c542',
    icon: 'trolley',
  };
}
