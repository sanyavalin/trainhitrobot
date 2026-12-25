/**
 * main.js — 遊戲進入點、題數選擇、隨機因果牌組排程、事件綁定與畫面切換
 */

import {
  clampQuestionCount,
  createNewRunState,
  loadSettings,
  saveSettings,
  loadLifetimeStats,
  recordCompletedRun,
  getSavedProgressSummary,
  loadSavedRun,
  saveRun,
  clearSavedRun,
} from './state.js';
import {
  buildInitialDeck,
  getNextLevelFromDeck,
  scheduleFollowUps,
  countPendingFollowUps,
} from './engine/deckManager.js';
import { resolveLevel, resolveChoice, evaluateTitle } from './engine/ruleEngine.js';
import { CrisisTimer } from './engine/timer.js';
import { RetroAudio } from './engine/audio.js';
import { TitleScene, SceneCanvas } from './render/sceneCanvas.js';
import { downloadShareCard, buildTextReport } from './render/shareCard.js';
import { updateHud, updateHudTimer, renderSceneBadges } from './ui/hud.js';
import { hideOutcomePanel, showOutcomePanel } from './ui/outcomePanel.js';
import { renderEndScreen } from './ui/endScreen.js';

let levels = [];
let titles = [];
let state = null;
let activeLevel = null;
let activeSeqNum = 1;
let isLocked = false;
let showingOutcome = false;
let currentTitleInfo = null;
let toastTimer = null;

const audio = new RetroAudio(true);
let titleScene = null;
let sceneCanvas = null;

const timer = new CrisisTimer({
  onTick: (remaining, total, crossedSecond) => {
    updateHudTimer(remaining, total, state?.settings?.noTimer);
    if (crossedSecond && !state?.settings?.noTimer) {
      audio.tick(remaining <= 3.5);
    }
  },
  onTimeout: () => {
    if (!isLocked && !showingOutcome && state && state.currentIndex < state.totalLevels) {
      handleChoice('stay', { timedOut: true });
    }
  },
});

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    el.hidden = true;
  }, 2400);
}

function showScreen(name) {
  const map = {
    title: 'screen-title',
    game: 'screen-game',
    end: 'screen-end',
  };
  Object.entries(map).forEach(([key, id]) => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle('is-active', key === name);
  });

  if (name === 'title') {
    timer.stop();
    titleScene?.start();
    refreshTitleScreen();
  } else {
    titleScene?.stop();
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function syncCountPickerUI(selectedCount) {
  const maxN = levels.length || 100;
  const clamped = clampQuestionCount(selectedCount, maxN);
  const customInput = document.getElementById('custom-count-input');
  const noteEl = document.getElementById('count-preview-note');
  const presetBtns = document.querySelectorAll('.count-chip[data-count]');

  presetBtns.forEach((btn) => {
    const val = Number(btn.dataset.count);
    const active = val === clamped;
    btn.classList.toggle('is-selected', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  if (customInput) {
    customInput.max = String(maxN);
    customInput.value = String(clamped);
  }

  if (noteEl) {
    if (clamped >= maxN) {
      noteEl.textContent = `全制霸模式：經典第 1 題開場 + 其餘 ${maxN - 1} 題全隨機收錄（完整串接所有因果線）`;
    } else {
      noteEl.textContent = `本局共 ${clamped} 題：經典第 1 題開場 + 隨機抽選 ${clamped - 1} 題（遇到故事題會自動排入後續因果）`;
    }
  }
}

function refreshTitleScreen() {
  const maxN = levels.length || 100;
  const settings = loadSettings(maxN);
  const noTimerToggle = document.getElementById('start-notimer-toggle');
  const soundToggle = document.getElementById('start-sound-toggle');
  const continueBtn = document.getElementById('btn-continue');
  const resetBtn = document.getElementById('btn-reset-save');
  const historyEl = document.getElementById('title-history');

  syncCountPickerUI(settings.targetCount);

  if (noTimerToggle) noTimerToggle.checked = settings.noTimer;
  if (soundToggle) soundToggle.checked = settings.sound;
  audio.setEnabled(settings.sound);

  const saved = getSavedProgressSummary();
  if (continueBtn) {
    continueBtn.hidden = !saved;
    if (saved) {
      continueBtn.textContent = `繼續上次進度（第 ${saved.currentQuestion} / ${saved.totalLevels} 題）`;
    }
  }
  if (resetBtn) resetBtn.hidden = !saved;

  const stats = loadLifetimeStats();
  if (historyEl) {
    if (stats.completedRuns > 0) {
      historyEl.hidden = false;
      const lastLen = stats.lastTotal ? `${stats.lastTotal} 題・` : '';
      const bestText = stats.bestAvgDeaths !== null ? `｜最佳平均犧牲：${stats.bestAvgDeaths}/題` : '';
      historyEl.textContent = `累計通關 ${stats.completedRuns} 次｜上次稱號：${stats.lastTitle}（${lastLen}犧牲 ${stats.lastDeaths}）${bestText}`;
    } else {
      historyEl.hidden = true;
    }
  }
}

function startNewGame() {
  audio.unlock();
  audio.click();
  clearSavedRun();
  const maxN = levels.length || 100;
  const settings = loadSettings(maxN);
  const customInput = document.getElementById('custom-count-input');
  const targetCount = clampQuestionCount(customInput ? customInput.value : settings.targetCount, maxN);
  settings.targetCount = targetCount;
  saveSettings(settings, maxN);

  const { deck } = buildInitialDeck(levels, targetCount);
  state = createNewRunState(deck, settings);
  saveRun(state);
  showScreen('game');
  loadCurrentLevel();
}

function continueGame() {
  audio.unlock();
  audio.click();
  const loaded = loadSavedRun(levels.length || 100);
  if (!loaded) {
    startNewGame();
    return;
  }
  state = loaded;
  showScreen('game');
  loadCurrentLevel();
}

function loadCurrentLevel() {
  timer.stop();
  hideOutcomePanel();
  showingOutcome = false;
  isLocked = false;

  if (!state || state.currentIndex >= state.totalLevels) {
    finishGame();
    return;
  }

  const raw = getNextLevelFromDeck(state, levels, state.currentIndex);
  if (!raw) {
    finishGame();
    return;
  }

  activeSeqNum = state.currentIndex + 1;
  activeLevel = resolveLevel(raw, state.flags, state.flagOrigins);
  const pendingHooks = countPendingFollowUps(state, levels, state.currentIndex + 1);

  sceneCanvas?.setLevel(activeLevel);
  updateHud({
    state,
    totalLevels: state.totalLevels,
    level: activeLevel,
    displayIndex: state.currentIndex,
    pendingHooks,
  });
  renderSceneBadges(activeLevel, state.settings.noTimer);

  const tagEl = document.getElementById('scenario-tag');
  const causalEl = document.getElementById('scenario-causal-note');
  const titleEl = document.getElementById('scenario-title');
  const descEl = document.getElementById('scenario-desc');
  const pullTitle = document.getElementById('pull-title');
  const pullSub = document.getElementById('pull-sub');
  const stayTitle = document.getElementById('stay-title');
  const staySub = document.getElementById('stay-sub');
  const btnPull = document.getElementById('btn-pull');
  const btnStay = document.getElementById('btn-dont-pull');

  if (tagEl) {
    tagEl.textContent = activeLevel.tag || '倫理考驗';
    tagEl.className = `pixel-badge ${activeLevel.isCausalHit ? 'badge--teal' : activeLevel.timeLimit ? 'badge--red' : activeLevel.isBlindBox ? 'badge--purple' : 'badge--yellow'}`;
  }
  if (causalEl) {
    causalEl.hidden = !activeLevel.isCausalHit;
    causalEl.textContent = activeLevel.isCausalHit
      ? (activeLevel.causalOriginQ ? `⚡ 延續你在第 ${activeLevel.causalOriginQ} 題的選擇` : '⚡ 前情因果已改寫本題')
      : '';
  }
  if (titleEl) titleEl.textContent = `第 ${activeSeqNum} 題：${activeLevel.title}`;
  if (descEl) descEl.textContent = activeLevel.desc;

  if (pullTitle) pullTitle.textContent = activeLevel.pull.label;
  if (pullSub) pullSub.textContent = activeLevel.pull.sub;
  if (stayTitle) stayTitle.textContent = activeLevel.stay.label;
  if (staySub) staySub.textContent = activeLevel.stay.sub;

  if (btnPull) btnPull.disabled = false;
  if (btnStay) btnStay.disabled = false;

  if (activeLevel.timeLimit) {
    timer.start(activeLevel.timeLimit, state.settings.noTimer);
    if (state.settings.noTimer) {
      updateHudTimer(activeLevel.timeLimit, activeLevel.timeLimit, true);
    }
    audio.horn();
  }
}

function handleChoice(choiceKey, { timedOut = false } = {}) {
  if (isLocked || showingOutcome || !activeLevel) return;
  isLocked = true;
  timer.stop();

  const btnPull = document.getElementById('btn-pull');
  const btnStay = document.getElementById('btn-dont-pull');
  if (btnPull) btnPull.disabled = true;
  if (btnStay) btnStay.disabled = true;

  if (choiceKey === 'pull') {
    audio.leverPull();
  } else {
    audio.stay();
  }

  const currentIdx = state.currentIndex;
  const result = resolveChoice(state, activeLevel, choiceKey, { timedOut, seqNum: activeSeqNum });
  const injectedIds = scheduleFollowUps({
    state,
    levels,
    level: activeLevel,
    newlySetFlags: result.newlySetFlags,
    currentIdx,
  });

  if (result.rollResult) {
    audio.roll();
  }

  sceneCanvas?.playDecision(choiceKey, result.effect, () => {
    if (result.deaths === 0) {
      audio.safe();
    } else {
      audio.crash();
    }

    const pendingHooks = countPendingFollowUps(state, levels, currentIdx + 1);
    updateHud({
      state,
      totalLevels: state.totalLevels,
      level: activeLevel,
      displayIndex: currentIdx,
      pendingHooks,
    });

    showingOutcome = true;
    isLocked = false;
    const isLastLevel = currentIdx >= state.totalLevels - 1;
    showOutcomePanel(result, { isLastLevel, scheduledCount: injectedIds.length });

    // 推進進度並存檔（重新整理會停在下一關，且保留完整動態因果牌組）
    state.currentIndex += 1;
    if (state.currentIndex >= state.totalLevels) {
      state.finished = true;
      clearSavedRun();
    } else {
      saveRun(state);
    }

    document.getElementById('outcome-panel')?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
    });
  });
}

function goNext() {
  if (!showingOutcome) return;
  audio.click();
  if (state.currentIndex >= state.totalLevels) {
    finishGame();
  } else {
    loadCurrentLevel();
  }
}

function finishGame() {
  timer.stop();
  state.finished = true;
  clearSavedRun();
  const totalLevels = state.totalLevels || state.history.length;
  currentTitleInfo = evaluateTitle(state, titles);
  recordCompletedRun(currentTitleInfo.name, state.totalDeaths, totalLevels);
  audio.endFanfare();
  showScreen('end');

  renderEndScreen({ state, titleInfo: currentTitleInfo, totalLevels });
  if (document.fonts?.ready) {
    document.fonts.ready.then(() => {
      renderEndScreen({ state, titleInfo: currentTitleInfo, totalLevels });
    });
  }
}

function bindEvents() {
  const maxN = levels.length || 100;

  // 題數快速按鈕
  document.querySelectorAll('.count-chip[data-count]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = clampQuestionCount(btn.dataset.count, maxN);
      const s = loadSettings(maxN);
      s.targetCount = val;
      saveSettings(s, maxN);
      syncCountPickerUI(val);
      audio.click();
    });
  });

  // 自訂題數輸入
  document.getElementById('custom-count-input')?.addEventListener('change', (e) => {
    const val = clampQuestionCount(e.target.value, maxN);
    const s = loadSettings(maxN);
    s.targetCount = val;
    saveSettings(s, maxN);
    syncCountPickerUI(val);
    audio.click();
  });

  document.getElementById('start-notimer-toggle')?.addEventListener('change', (e) => {
    const s = loadSettings(maxN);
    s.noTimer = e.target.checked;
    saveSettings(s, maxN);
    audio.click();
  });

  document.getElementById('start-sound-toggle')?.addEventListener('change', (e) => {
    const s = loadSettings(maxN);
    s.sound = e.target.checked;
    saveSettings(s, maxN);
    audio.setEnabled(s.sound);
    if (s.sound) audio.click();
  });

  document.getElementById('btn-start')?.addEventListener('click', startNewGame);
  document.getElementById('btn-continue')?.addEventListener('click', continueGame);
  document.getElementById('btn-reset-save')?.addEventListener('click', () => {
    clearSavedRun();
    refreshTitleScreen();
    audio.click();
    showToast('已清除上次進度');
  });

  const btnPull = document.getElementById('btn-pull');
  const btnStay = document.getElementById('btn-dont-pull');

  btnPull?.addEventListener('click', () => handleChoice('pull'));
  btnStay?.addEventListener('click', () => handleChoice('stay'));
  btnPull?.addEventListener('mouseenter', () => sceneCanvas?.setHoverChoice('pull'));
  btnPull?.addEventListener('mouseleave', () => sceneCanvas?.setHoverChoice(null));
  btnStay?.addEventListener('mouseenter', () => sceneCanvas?.setHoverChoice('stay'));
  btnStay?.addEventListener('mouseleave', () => sceneCanvas?.setHoverChoice(null));

  document.getElementById('btn-next')?.addEventListener('click', goNext);

  document.getElementById('btn-toggle-notimer')?.addEventListener('click', () => {
    if (!state) return;
    state.settings.noTimer = !state.settings.noTimer;
    saveSettings(state.settings, maxN);
    const pendingHooks = countPendingFollowUps(state, levels, showingOutcome ? state.currentIndex : state.currentIndex + 1);
    updateHud({
      state,
      totalLevels: state.totalLevels,
      level: activeLevel,
      displayIndex: activeSeqNum - 1,
      pendingHooks,
    });
    renderSceneBadges(activeLevel, state.settings.noTimer);

    if (activeLevel?.timeLimit && !showingOutcome && !isLocked) {
      if (state.settings.noTimer) {
        timer.pause();
        updateHudTimer(timer.remainingMs / 1000, activeLevel.timeLimit, true);
      } else {
        timer.resume();
      }
    }
    audio.click();
    showToast(state.settings.noTimer ? '已開啟閱讀無倒數模式' : '已恢復失速倒數');
  });

  document.getElementById('btn-toggle-sound')?.addEventListener('click', () => {
    if (!state) return;
    state.settings.sound = !state.settings.sound;
    saveSettings(state.settings, maxN);
    audio.setEnabled(state.settings.sound);
    const pendingHooks = countPendingFollowUps(state, levels, showingOutcome ? state.currentIndex : state.currentIndex + 1);
    updateHud({
      state,
      totalLevels: state.totalLevels,
      level: activeLevel,
      displayIndex: activeSeqNum - 1,
      pendingHooks,
    });
    if (state.settings.sound) audio.click();
  });

  document.getElementById('btn-home-hud')?.addEventListener('click', () => {
    audio.click();
    showScreen('title');
  });

  document.getElementById('btn-download-card')?.addEventListener('click', () => {
    const canvas = document.getElementById('share-canvas');
    if (!canvas || !currentTitleInfo) return;
    audio.click();
    downloadShareCard(canvas, currentTitleInfo.name);
    showToast('已開始下載 PNG 稱號圖卡');
  });

  document.getElementById('btn-copy-report')?.addEventListener('click', async () => {
    if (!state || !currentTitleInfo) return;
    const text = buildTextReport(state, currentTitleInfo, state.totalLevels || state.history.length);
    try {
      await navigator.clipboard.writeText(text);
      audio.click();
      showToast('已複製文字戰報到剪貼簿');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      audio.click();
      showToast('已複製文字戰報');
    }
  });

  document.getElementById('btn-play-again')?.addEventListener('click', startNewGame);

  // 鍵盤操作
  window.addEventListener('keydown', (e) => {
    const gameActive = document.getElementById('screen-game')?.classList.contains('is-active');
    if (!gameActive) return;

    if (!showingOutcome && !isLocked) {
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
        e.preventDefault();
        handleChoice('pull');
      } else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') {
        e.preventDefault();
        handleChoice('stay');
      }
    } else if (showingOutcome) {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        goNext();
      }
    }
  });
}

async function boot() {
  const bootErr = document.getElementById('boot-error');
  const bootDetail = document.getElementById('boot-error-detail');

  try {
    const [levelsRes, titlesRes] = await Promise.all([
      fetch('./data/levels.json'),
      fetch('./data/titles.json'),
    ]);
    if (!levelsRes.ok || !titlesRes.ok) {
      throw new Error(`HTTP ${levelsRes.status} / ${titlesRes.status}`);
    }
    levels = await levelsRes.json();
    titles = await titlesRes.json();
  } catch (err) {
    if (bootErr) bootErr.hidden = false;
    if (bootDetail) bootDetail.textContent = `錯誤詳情：${err?.message || err}`;
    document.getElementById('screen-title')?.classList.remove('is-active');
    return;
  }

  const titleCanvas = document.getElementById('title-canvas');
  if (titleCanvas) {
    titleScene = new TitleScene(titleCanvas);
  }
  const gameCanvas = document.getElementById('scene-canvas');
  const frameEl = gameCanvas?.closest('.canvas-frame');
  if (gameCanvas) {
    sceneCanvas = new SceneCanvas(gameCanvas, frameEl);
  }

  bindEvents();
  refreshTitleScreen();
  showScreen('title');
}

boot();
