/**
 * state.js — 遊戲進度、隨機因果牌組、道德光譜與 localStorage 存檔管理
 */

const SAVE_KEY = 'trolley_absurd_save_v2';
const STATS_KEY = 'trolley_absurd_stats_v1';
const SETTINGS_KEY = 'trolley_absurd_settings_v1';

export const TRAIT_KEYS = ['utilitarian', 'deontologist', 'empathy', 'chaos'];

export const TRAIT_META = {
  utilitarian: { label: '功利算計', short: '功利', color: '#f5c542' },
  deontologist: { label: '原則潔癖', short: '原則', color: '#5c8df6' },
  empathy: { label: '共感優先', short: '共感', color: '#38b6a8' },
  chaos: { label: '混沌樂子人', short: '混沌', color: '#a875f8' },
};

function safeRead(key, fallback = null) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeWrite(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 隱私模式或配額限制時靜默略過
  }
}

function safeRemove(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // 忽略
  }
}

export function clampQuestionCount(val, maxLevels = 100) {
  const n = Math.round(Number(val));
  if (!Number.isFinite(n)) return Math.min(20, maxLevels);
  return Math.max(5, Math.min(maxLevels, n));
}

export function createEmptyTraits() {
  return {
    utilitarian: 0,
    deontologist: 0,
    empathy: 0,
    chaos: 0,
  };
}

export function loadSettings(maxLevels = 100) {
  const saved = safeRead(SETTINGS_KEY, {});
  return {
    noTimer: Boolean(saved?.noTimer),
    sound: saved?.sound !== undefined ? Boolean(saved.sound) : true,
    targetCount: clampQuestionCount(saved?.targetCount ?? 20, maxLevels),
  };
}

export function saveSettings(settings, maxLevels = 100) {
  safeWrite(SETTINGS_KEY, {
    noTimer: Boolean(settings.noTimer),
    sound: Boolean(settings.sound),
    targetCount: clampQuestionCount(settings.targetCount ?? 20, maxLevels),
  });
}

export function loadLifetimeStats() {
  const saved = safeRead(STATS_KEY, null);
  if (!saved || typeof saved !== 'object') {
    return {
      completedRuns: 0,
      lastTitle: '',
      lastDeaths: null,
      lastTotal: null,
      bestAvgDeaths: null,
    };
  }
  return {
    completedRuns: Number(saved.completedRuns) || 0,
    lastTitle: String(saved.lastTitle || ''),
    lastDeaths: saved.lastDeaths === null || saved.lastDeaths === undefined ? null : Number(saved.lastDeaths),
    lastTotal: saved.lastTotal === null || saved.lastTotal === undefined ? null : Number(saved.lastTotal),
    bestAvgDeaths: saved.bestAvgDeaths === null || saved.bestAvgDeaths === undefined ? null : Number(saved.bestAvgDeaths),
  };
}

export function recordCompletedRun(titleName, totalDeaths, totalLevels) {
  const stats = loadLifetimeStats();
  const avg = totalLevels > 0 ? totalDeaths / totalLevels : totalDeaths;
  stats.completedRuns += 1;
  stats.lastTitle = titleName;
  stats.lastDeaths = totalDeaths;
  stats.lastTotal = totalLevels;
  if (stats.bestAvgDeaths === null || avg < stats.bestAvgDeaths) {
    stats.bestAvgDeaths = Math.round(avg * 100) / 100;
  }
  safeWrite(STATS_KEY, stats);
  return stats;
}

export function createNewRunState(deck, settings = loadSettings()) {
  return {
    version: 2,
    totalLevels: deck.length,
    deck: [...deck],
    currentIndex: 0,
    totalDeaths: 0,
    pulledCount: 0,
    rollCount: 0,
    causalHits: 0,
    flags: [],
    flagOrigins: {},
    deferredFollowUps: {},
    scheduledCheckpoints: [],
    traits: createEmptyTraits(),
    history: [],
    finished: false,
    settings: { ...settings },
  };
}

export function getSavedProgressSummary() {
  const data = safeRead(SAVE_KEY, null);
  if (
    !data ||
    data.finished ||
    !Array.isArray(data.deck) ||
    data.deck.length === 0 ||
    !Array.isArray(data.history) ||
    data.history.length === 0 ||
    data.currentIndex >= data.deck.length
  ) {
    return null;
  }
  return {
    currentQuestion: Math.min(data.currentIndex + 1, data.deck.length),
    totalLevels: data.deck.length,
  };
}

export function hasSavedProgress() {
  return getSavedProgressSummary() !== null;
}

export function loadSavedRun(maxLevels = 100) {
  const data = safeRead(SAVE_KEY, null);
  if (!data || typeof data !== 'object' || data.finished || !Array.isArray(data.deck) || !data.deck.length) {
    return null;
  }
  const settings = loadSettings(maxLevels);
  const totalLevels = data.deck.length;
  return {
    version: 2,
    totalLevels,
    deck: [...data.deck],
    currentIndex: Math.min(Math.max(0, Number(data.currentIndex) || 0), totalLevels - 1),
    totalDeaths: Number(data.totalDeaths) || 0,
    pulledCount: Number(data.pulledCount) || 0,
    rollCount: Number(data.rollCount) || 0,
    causalHits: Number(data.causalHits) || 0,
    flags: Array.isArray(data.flags) ? [...new Set(data.flags)] : [],
    flagOrigins: data.flagOrigins && typeof data.flagOrigins === 'object' ? { ...data.flagOrigins } : {},
    deferredFollowUps: data.deferredFollowUps && typeof data.deferredFollowUps === 'object' ? { ...data.deferredFollowUps } : {},
    scheduledCheckpoints: Array.isArray(data.scheduledCheckpoints) ? [...data.scheduledCheckpoints] : [],
    traits: {
      ...createEmptyTraits(),
      ...(data.traits && typeof data.traits === 'object' ? data.traits : {}),
    },
    history: Array.isArray(data.history) ? data.history : [],
    finished: false,
    settings,
  };
}

export function saveRun(state) {
  if (!state) return;
  safeWrite(SAVE_KEY, {
    ...state,
    settings: undefined,
  });
}

export function clearSavedRun() {
  safeRemove(SAVE_KEY);
}
