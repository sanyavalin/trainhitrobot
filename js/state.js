/**
 * state.js — 遊戲進度、道德光譜、因果旗標與 localStorage 存檔管理
 */

const SAVE_KEY = 'trolley_absurd_save_v1';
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

export function createEmptyTraits() {
  return {
    utilitarian: 0,
    deontologist: 0,
    empathy: 0,
    chaos: 0,
  };
}

export function loadSettings() {
  const saved = safeRead(SETTINGS_KEY, {});
  return {
    noTimer: Boolean(saved?.noTimer),
    sound: saved?.sound !== undefined ? Boolean(saved.sound) : true,
  };
}

export function saveSettings(settings) {
  safeWrite(SETTINGS_KEY, {
    noTimer: Boolean(settings.noTimer),
    sound: Boolean(settings.sound),
  });
}

export function loadLifetimeStats() {
  const saved = safeRead(STATS_KEY, null);
  if (!saved || typeof saved !== 'object') {
    return {
      completedRuns: 0,
      lastTitle: '',
      lastDeaths: null,
      bestDeaths: null,
    };
  }
  return {
    completedRuns: Number(saved.completedRuns) || 0,
    lastTitle: String(saved.lastTitle || ''),
    lastDeaths: saved.lastDeaths === null || saved.lastDeaths === undefined ? null : Number(saved.lastDeaths),
    bestDeaths: saved.bestDeaths === null || saved.bestDeaths === undefined ? null : Number(saved.bestDeaths),
  };
}

export function recordCompletedRun(titleName, totalDeaths) {
  const stats = loadLifetimeStats();
  stats.completedRuns += 1;
  stats.lastTitle = titleName;
  stats.lastDeaths = totalDeaths;
  if (stats.bestDeaths === null || totalDeaths < stats.bestDeaths) {
    stats.bestDeaths = totalDeaths;
  }
  safeWrite(STATS_KEY, stats);
  return stats;
}

export function createNewRunState(totalLevels, settings = loadSettings()) {
  return {
    version: 1,
    totalLevels,
    currentIndex: 0,
    totalDeaths: 0,
    pulledCount: 0,
    rollCount: 0,
    causalHits: 0,
    flags: [],
    traits: createEmptyTraits(),
    history: [],
    finished: false,
    settings: { ...settings },
  };
}

export function hasSavedProgress(totalLevels = 100) {
  const data = safeRead(SAVE_KEY, null);
  return Boolean(
    data &&
    !data.finished &&
    Array.isArray(data.history) &&
    data.history.length > 0 &&
    data.currentIndex < (data.totalLevels || totalLevels)
  );
}

export function loadSavedRun(totalLevels) {
  const data = safeRead(SAVE_KEY, null);
  if (!data || typeof data !== 'object' || data.finished) return null;
  const settings = loadSettings();
  return {
    version: 1,
    totalLevels,
    currentIndex: Math.min(Math.max(0, Number(data.currentIndex) || 0), totalLevels - 1),
    totalDeaths: Number(data.totalDeaths) || 0,
    pulledCount: Number(data.pulledCount) || 0,
    rollCount: Number(data.rollCount) || 0,
    causalHits: Number(data.causalHits) || 0,
    flags: Array.isArray(data.flags) ? [...new Set(data.flags)] : [],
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
