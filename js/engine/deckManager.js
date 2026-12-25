/**
 * deckManager.js — 動態因果牌組排程器
 * 功能：
 *  1. 固定第 1 題為經典開場題（id: 1）
 *  2. 其餘題目隨機抽選至指定題數（5～100 題）
 *  3. 絕不讓因果後續題單獨出現（杜絕無前情的空泛題目）
 *  4. 玩家回答故事起點題後，自動將其後續關卡安插到接下來 2～6 題內
 *  5. 當題數 > 82 題時，把彈性空位保留於牌組最尾端並做搬移交換，確保 100 題零遺失、零重複、零斷鏈
 */

export const OPENER_ID = 1;

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * 依據 levels.json 自動分析題庫結構：開場題、故事起點、因果後續、獨立題與旗標對照表
 */
export function buildLevelMeta(levels = []) {
  const byId = new Map();
  const checkpointIds = new Set();
  const starterIds = new Set();
  const standaloneIds = [];
  const flagToCheckpoints = {};

  for (const lv of levels) {
    byId.set(lv.id, lv);
    if (Array.isArray(lv.variants) && lv.variants.length > 0) {
      checkpointIds.add(lv.id);
      for (const v of lv.variants) {
        if (v.requiresFlag) {
          if (!flagToCheckpoints[v.requiresFlag]) {
            flagToCheckpoints[v.requiresFlag] = [];
          }
          if (!flagToCheckpoints[v.requiresFlag].includes(lv.id)) {
            flagToCheckpoints[v.requiresFlag].push(lv.id);
          }
        }
      }
    }
  }

  // 讓每個旗標對應的後續關卡依 id 由小到大排序（確保 2→9→92、4→13→76、6→16→58 順序正確）
  for (const key of Object.keys(flagToCheckpoints)) {
    flagToCheckpoints[key].sort((a, b) => a - b);
  }

  // 找出所有會設定旗標且本身不是 checkpoint 的故事起點題
  const multiHopStarters = new Set();
  for (const lv of levels) {
    if (lv.id === OPENER_ID || checkpointIds.has(lv.id)) continue;
    const setFlags = [
      ...(lv.pull?.setFlags || []),
      ...(lv.stay?.setFlags || []),
    ];
    if (setFlags.length > 0) {
      starterIds.add(lv.id);
      const linked = new Set();
      for (const fl of setFlags) {
        for (const cid of flagToCheckpoints[fl] || []) {
          linked.add(cid);
        }
      }
      if (linked.size > 1) multiHopStarters.add(lv.id);
    } else {
      standaloneIds.push(lv.id);
    }
  }

  const baseCount = 1 + starterIds.size + standaloneIds.length; // 1 + 15 + 66 = 82

  return {
    byId,
    checkpointIds,
    starterIds,
    multiHopStarters,
    standaloneIds,
    flagToCheckpoints,
    baseCount,
  };
}

/**
 * 決定指定題數該放入幾題故事起點題，讓短局也有飽滿因果體驗
 */
export function getRecommendedStarterCount(meta, targetCount) {
  const remaining = Math.max(0, targetCount - 1);
  if (remaining === 0) return 0;
  if (targetCount >= meta.baseCount) return meta.starterIds.size;
  if (remaining < 3) return 0;
  return Math.min(meta.starterIds.size, Math.max(1, Math.floor(targetCount * 0.2)));
}

/**
 * 建立本局起始隨機牌組（index 0 固定為經典第 1 題；彈性空位嚴格留在最尾端）
 */
export function buildInitialDeck(levels, requestedCount) {
  const meta = buildLevelMeta(levels);
  const maxN = levels.length;
  const targetCount = Math.min(maxN, Math.max(3, Math.round(Number(requestedCount) || 20)));

  const openerId = meta.byId.has(OPENER_ID) ? OPENER_ID : levels[0].id;
  const deck = new Array(targetCount).fill(null);
  deck[0] = openerId;

  const flex = Math.max(0, targetCount - meta.baseCount); // 100 題時為 18
  const baseLen = targetCount - flex; // 0..baseLen-1 放開場+起點+獨立題；baseLen..targetCount-1 為彈性空位

  const starterQuota = getRecommendedStarterCount(meta, targetCount);
  const chosenStarters =
    targetCount >= meta.baseCount
      ? shuffle([...meta.starterIds])
      : shuffle([...meta.starterIds]).slice(0, starterQuota);

  const standalones = shuffle(meta.standaloneIds);
  const chosenStandalones = standalones.slice(0, Math.max(0, (baseLen - 1) - chosenStarters.length));

  const twoHop = chosenStarters.filter((id) => meta.multiHopStarters.has(id));
  const oneHop = chosenStarters.filter((id) => !meta.multiHopStarters.has(id));

  const occupied = new Set([0]);
  const pickRandomFreeIndex = (minIdx, maxIdx) => {
    const lo = Math.max(1, Math.min(baseLen - 1, minIdx));
    const hi = Math.max(lo, Math.min(baseLen - 1, maxIdx));
    const candidates = [];
    for (let i = lo; i <= hi; i += 1) {
      if (!occupied.has(i)) candidates.push(i);
    }
    if (!candidates.length) {
      for (let i = 1; i < baseLen; i += 1) {
        if (!occupied.has(i)) candidates.push(i);
      }
    }
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    occupied.add(chosen);
    return chosen;
  };

  // 多段連鎖起點（哲學教授／大白鵝／AI）排在前半段，確保二段與三段結局都排得下
  const twoHopMax = Math.max(1, Math.floor((baseLen - 1) * 0.5));
  for (const id of twoHop) {
    deck[pickRandomFreeIndex(1, twoHopMax)] = id;
  }

  // 單段連鎖起點排在前 72%
  const oneHopMax = Math.max(1, Math.floor((baseLen - 1) * 0.72));
  for (const id of oneHop) {
    deck[pickRandomFreeIndex(1, oneHopMax)] = id;
  }

  // 填滿 baseLen 內的所有剩餘空格（尾端的 flex 個 null 槽保留給動態因果後續）
  const freeIndices = [];
  for (let i = 1; i < baseLen; i += 1) {
    if (deck[i] === null) freeIndices.push(i);
  }
  const shuffledFree = shuffle(freeIndices);
  for (let k = 0; k < chosenStandalones.length; k += 1) {
    if (k < shuffledFree.length) {
      deck[shuffledFree[k]] = chosenStandalones[k];
    }
  }

  return {
    deck,
    targetCount,
    meta,
  };
}

/**
 * 將一個 checkpoint 關卡安插到 currentIdx 之後的適當位置
 */
function injectCheckpointIntoDeck(state, meta, checkpointId, currentIdx, minGap = 2, maxGap = 5) {
  const deck = state.deck;
  if (currentIdx >= deck.length - 1) return false;
  if (deck.includes(checkpointId)) return false;
  if (state.history.some((h) => h.levelId === checkpointId)) return false;

  const start = Math.min(deck.length - 1, currentIdx + minGap);
  const end = Math.min(deck.length - 1, Math.max(start, currentIdx + maxGap));

  const nullIndices = [];
  const standaloneInWindow = [];
  const standaloneAfter = [];

  for (let i = currentIdx + 1; i < deck.length; i += 1) {
    const id = deck[i];
    if (id === null) {
      nullIndices.push(i);
    } else if (!meta.starterIds.has(id) && !meta.checkpointIds.has(id) && id !== OPENER_ID) {
      if (i >= start && i <= end) {
        standaloneInWindow.push(i);
      } else {
        standaloneAfter.push(i);
      }
    }
  }

  const nullInWindow = nullIndices.filter((i) => i >= start && i <= end);
  if (nullInWindow.length > 0) {
    const pos = nullInWindow[Math.floor(Math.random() * nullInWindow.length)];
    deck[pos] = checkpointId;
    return true;
  }

  if (standaloneInWindow.length > 0) {
    const pos = standaloneInWindow[Math.floor(Math.random() * standaloneInWindow.length)];
    if (nullIndices.length > 0) {
      // 把被挪動的獨立題移到最遠的尾端 null 槽，保留全部題目不遺失
      const farNull = nullIndices[nullIndices.length - 1];
      deck[farNull] = deck[pos];
    }
    deck[pos] = checkpointId;
    return true;
  }

  if (nullIndices.length > 0) {
    deck[nullIndices[0]] = checkpointId;
    return true;
  }

  if (standaloneAfter.length > 0) {
    deck[standaloneAfter[0]] = checkpointId;
    return true;
  }

  return false;
}

/**
 * 玩家完成某一題後，更新伏筆來源紀錄並排入對應的因果後續關卡
 */
export function scheduleFollowUps({ state, levels, level, newlySetFlags = [], currentIdx }) {
  const meta = buildLevelMeta(levels);
  if (!state.flagOrigins || typeof state.flagOrigins !== 'object') {
    state.flagOrigins = {};
  }
  if (!state.deferredFollowUps || typeof state.deferredFollowUps !== 'object') {
    state.deferredFollowUps = {};
  }
  if (!Array.isArray(state.scheduledCheckpoints)) {
    state.scheduledCheckpoints = [];
  }

  const injectedIds = [];
  const qNum = currentIdx + 1;

  // 1) 若剛剛完成的是二段後續，檢查是否有被延後的三段結局（例如 9 -> 92、13 -> 76、16 -> 58）
  const deferredForThis = state.deferredFollowUps[level.id];
  if (Array.isArray(deferredForThis) && deferredForThis.length > 0) {
    delete state.deferredFollowUps[level.id];
    const hasNull = state.deck.slice(currentIdx + 1).includes(null);
    const remainingCount = state.deck.length - 1 - currentIdx;
    if (hasNull || remainingCount >= 4) {
      for (const nextId of deferredForThis) {
        const ok = injectCheckpointIntoDeck(state, meta, nextId, currentIdx, 3, 7);
        if (ok) {
          injectedIds.push(nextId);
          if (!state.scheduledCheckpoints.includes(nextId)) {
            state.scheduledCheckpoints.push(nextId);
          }
        }
      }
    }
  }

  // 2) 若本題新寫入了因果旗標，記錄實際題號並排入第一段後續
  if (newlySetFlags.length > 0) {
    const triggeredIds = [];
    for (const fl of newlySetFlags) {
      state.flagOrigins[fl] = {
        qNum,
        levelId: level.id,
        title: level.title,
      };
      for (const cid of meta.flagToCheckpoints[fl] || []) {
        if (!triggeredIds.includes(cid)) triggeredIds.push(cid);
      }
    }

    triggeredIds.sort((a, b) => a - b);

    if (triggeredIds.length > 0) {
      const firstId = triggeredIds[0];
      const ok = injectCheckpointIntoDeck(state, meta, firstId, currentIdx, 2, 5);
      if (ok) {
        injectedIds.push(firstId);
        if (!state.scheduledCheckpoints.includes(firstId)) {
          state.scheduledCheckpoints.push(firstId);
        }
      }

      const restIds = triggeredIds.slice(1);
      if (restIds.length > 0) {
        if (ok) {
          state.deferredFollowUps[firstId] = [
            ...(state.deferredFollowUps[firstId] || []),
            ...restIds,
          ];
        } else {
          for (const rid of restIds) {
            const ok2 = injectCheckpointIntoDeck(state, meta, rid, currentIdx, 3, 7);
            if (ok2) {
              injectedIds.push(rid);
              if (!state.scheduledCheckpoints.includes(rid)) {
                state.scheduledCheckpoints.push(rid);
              }
            }
          }
        }
      }
    }
  }

  return injectedIds;
}

/**
 * 取出下一題的 raw level（含安全備援：若該格為 null，優先取 deferred 中已就緒的後續題）
 */
export function getNextLevelFromDeck(state, levels, index) {
  const meta = buildLevelMeta(levels);
  let levelId = state.deck?.[index];

  if (levelId === null || levelId === undefined || !meta.byId.has(levelId)) {
    let pickedId = null;

    if (state.deferredFollowUps && typeof state.deferredFollowUps === 'object') {
      for (const [k, list] of Object.entries(state.deferredFollowUps)) {
        if (Array.isArray(list) && list.length > 0) {
          pickedId = list.shift();
          if (list.length === 0) delete state.deferredFollowUps[k];
          break;
        }
      }
    }

    if (pickedId === null) {
      const played = new Set(state.history.map((h) => h.levelId));
      const inDeck = new Set(state.deck.filter((x) => x !== null && x !== undefined));
      const flagSet = new Set(state.flags);
      const fallbackPool = levels.filter((lv) => !played.has(lv.id) && !inDeck.has(lv.id));
      const readyCheckpoint = fallbackPool.find(
        (lv) =>
          Array.isArray(lv.variants) &&
          lv.variants.some((v) => v.requiresFlag && flagSet.has(v.requiresFlag))
      );
      const unusedStandalone = fallbackPool.find(
        (lv) => !meta.checkpointIds.has(lv.id) && lv.id !== OPENER_ID
      );
      const picked = readyCheckpoint || unusedStandalone || fallbackPool[0] || levels[0];
      pickedId = picked.id;
    }

    levelId = pickedId;
    state.deck[index] = levelId;
  }

  return meta.byId.get(levelId);
}

/**
 * 計算目前牌組中「已觸發旗標、等待後續登場」的伏筆數量
 */
export function countPendingFollowUps(state, levels, fromIndex = state.currentIndex) {
  const meta = buildLevelMeta(levels);
  let count = 0;
  for (let i = Math.max(0, fromIndex); i < (state.deck?.length || 0); i += 1) {
    const id = state.deck[i];
    if (id !== null && id !== undefined && meta.checkpointIds.has(id)) {
      count += 1;
    }
  }
  if (state.deferredFollowUps && typeof state.deferredFollowUps === 'object') {
    for (const arr of Object.values(state.deferredFollowUps)) {
      if (Array.isArray(arr)) count += arr.length;
    }
  }
  return count;
}
