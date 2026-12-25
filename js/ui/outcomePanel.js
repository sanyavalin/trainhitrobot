/**
 * outcomePanel.js — 選後結果揭曉面板（投票比例、盲盒揭曉、因果伏筆/回響徽章與短評）
 */

import { TRAIT_KEYS, TRAIT_META } from '../state.js';

export function hideOutcomePanel() {
  const panel = document.getElementById('outcome-panel');
  if (panel) panel.hidden = true;
}

export function showOutcomePanel(result, { isLastLevel = false, scheduledCount = 0 } = {}) {
  const panel = document.getElementById('outcome-panel');
  const verdictEl = document.getElementById('outcome-verdict');
  const casualtyEl = document.getElementById('outcome-casualty');
  const rollEl = document.getElementById('outcome-roll');
  const causalEl = document.getElementById('outcome-causal');
  const pollLabelPull = document.getElementById('poll-label-pull');
  const pollLabelStay = document.getElementById('poll-label-stay');
  const pollBarPull = document.getElementById('poll-bar-pull');
  const pollBarStay = document.getElementById('poll-bar-stay');
  const pollNote = document.getElementById('poll-note');
  const commentaryEl = document.getElementById('outcome-commentary');
  const traitsEl = document.getElementById('outcome-traits');
  const nextBtn = document.getElementById('btn-next');

  if (!panel) return;

  verdictEl.textContent = result.verdict;
  if (result.deaths === 0) {
    casualtyEl.textContent = '本題零傷亡！';
    casualtyEl.className = 'pixel-badge badge--teal';
  } else {
    casualtyEl.textContent = `本題犧牲 ${result.deaths}`;
    casualtyEl.className = 'pixel-badge badge--red';
  }

  if (result.rollResult) {
    rollEl.hidden = false;
    rollEl.textContent = `【${result.rollResult.prompt}】擲出：${result.rollResult.badgeText}（觸發機率 ${result.rollResult.chancePct}%）`;
  } else {
    rollEl.hidden = true;
  }

  if (result.causalMessage) {
    causalEl.hidden = false;
    if (result.isHookPlanted) {
      const hint = scheduledCount > 0 ? '（已排進接下來幾題，準備看後續！）' : '';
      causalEl.textContent = `因果伏筆｜${result.causalMessage}${hint}`;
      causalEl.className = 'info-strip strip--purple';
    } else {
      causalEl.textContent = `因果連線｜${result.causalMessage}`;
      causalEl.className = 'info-strip strip--teal';
    }
  } else {
    causalEl.hidden = true;
  }

  pollLabelPull.textContent = `拉桿 ${result.poll.pullPct}%`;
  pollLabelStay.textContent = `不拉 ${result.poll.stayPct}%`;
  pollBarPull.style.width = `${result.poll.pullPct}%`;
  pollBarStay.style.width = `${result.poll.stayPct}%`;

  const choiceWord = result.choiceKey === 'pull' ? '拉桿派' : '不拉派';
  pollNote.textContent = result.poll.isMajority
    ? `你與模擬玩家中的 ${result.poll.playerPct}% ${choiceWord} 站在多數側。`
    : `你選擇了較冷門的路線（僅 ${result.poll.playerPct}% 模擬玩家選${choiceWord}）。`;

  commentaryEl.textContent = result.commentary;

  traitsEl.innerHTML = '';
  for (const key of TRAIT_KEYS) {
    const delta = Number(result.traitDelta?.[key]) || 0;
    if (delta === 0) continue;
    const chip = document.createElement('span');
    chip.className = 'trait-chip';
    const sign = delta > 0 ? '+' : '';
    chip.textContent = `${TRAIT_META[key].short} ${sign}${delta}`;
    traitsEl.appendChild(chip);
  }

  if (nextBtn) {
    nextBtn.textContent = isLastLevel ? '查看結算報告 [SPACE] ▶' : '下一關 [SPACE] ▶';
  }

  panel.hidden = false;
}
