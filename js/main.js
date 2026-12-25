/**
 * main.js — 遊戲進入點、資料載入、事件綁定與畫面切換
 */

import {
  createNewRunState,
  loadSettings,
  saveSettings,
  loadLifetimeStats,
  recordCompletedRun,
  hasSavedProgress,
  loadSavedRun,
  saveRun,
  clearSavedRun,
} from './state.js';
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
    if (!isLocked && !showingOutcome && state?.currentIndex < levels.length) {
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

function refreshTitleScreen() {
  const settings = loadSettings();
  const noTimerToggle = document.getElementById('start-notimer-toggle');
  const soundToggle = document.getElementById('start-sound-toggle');
  const continueBtn = document.getElementById('btn-continue');
  const resetBtn = document.getElementById('btn-reset-save');
  const historyEl = document.getElementById('title-history');

  if (noTimerToggle) noTimerToggle.checked = settings.noTimer;
  if (soundToggle) soundToggle.checked = settings.sound;
  audio.setEnabled(settings.sound);

  const canContinue = hasSavedProgress(levels.length);
  if (continueBtn) continueBtn.hidden = !canContinue;
  if (resetBtn) resetBtn.hidden = !canContinue;

  const stats = loadLifetimeStats();
  if (historyEl) {
    if (stats.completedRuns > 0) {
      historyEl.hidden = false;
      historyEl.textContent = `累計通關 ${stats.completedRuns} 次｜上次稱號：${stats.lastTitle}（犧牲 ${stats.lastDeaths}）｜最佳紀錄：${stats.bestDeaths}`;
    } else {
      historyEl.hidden = true;
    }
  }
}

function startNewGame() {
  audio.unlock();
  audio.click();
  clearSavedRun();
  const settings = loadSettings();
  state = createNewRunState(levels.length, settings);
  saveRun(state);
  showScreen('game');
  loadCurrentLevel();
}

function continueGame() {
  audio.unlock();
  audio.click();
  const loaded = loadSavedRun(levels.length);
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

  const raw = levels[state.currentIndex];
  if (!raw) {
    finishGame();
    return;
  }

  activeLevel = resolveLevel(raw, state.flags);
  sceneCanvas?.setLevel(activeLevel);
  updateHud({ state, totalLevels: levels.length, level: activeLevel, displayIndex: activeLevel ? activeLevel.id - 1 : state.currentIndex });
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
    causalEl.textContent = activeLevel.isCausalHit ? '⚡ 前情因果已改寫本題' : '';
  }
  if (titleEl) titleEl.textContent = activeLevel.title;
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

  const result = resolveChoice(state, activeLevel, choiceKey, { timedOut });
  if (result.rollResult) {
    audio.roll();
  }

  sceneCanvas?.playDecision(choiceKey, result.effect, () => {
    if (result.deaths === 0) {
      audio.safe();
    } else {
      audio.crash();
    }

    updateHud({ state, totalLevels: levels.length, level: activeLevel, displayIndex: activeLevel ? activeLevel.id - 1 : state.currentIndex });
    showingOutcome = true;
    isLocked = false;
    const isLastLevel = state.currentIndex >= levels.length - 1;
    showOutcomePanel(result, { isLastLevel });

    // 推進進度並存檔（重新整理會停在下一關）
    state.currentIndex += 1;
    if (state.currentIndex >= levels.length) {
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
  if (state.currentIndex >= levels.length) {
    finishGame();
  } else {
    loadCurrentLevel();
  }
}

function finishGame() {
  timer.stop();
  state.finished = true;
  clearSavedRun();
  currentTitleInfo = evaluateTitle(state, titles);
  recordCompletedRun(currentTitleInfo.name, state.totalDeaths);
  audio.endFanfare();
  showScreen('end');

  // 確保字型就緒後重繪 PNG 圖卡
  renderEndScreen({ state, titleInfo: currentTitleInfo, totalLevels: levels.length });
  if (document.fonts?.ready) {
    document.fonts.ready.then(() => {
      renderEndScreen({ state, titleInfo: currentTitleInfo, totalLevels: levels.length });
    });
  }
}

function bindEvents() {
  document.getElementById('start-notimer-toggle')?.addEventListener('change', (e) => {
    const s = loadSettings();
    s.noTimer = e.target.checked;
    saveSettings(s);
    audio.click();
  });

  document.getElementById('start-sound-toggle')?.addEventListener('change', (e) => {
    const s = loadSettings();
    s.sound = e.target.checked;
    saveSettings(s);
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
    saveSettings(state.settings);
    updateHud({ state, totalLevels: levels.length, level: activeLevel, displayIndex: activeLevel ? activeLevel.id - 1 : state.currentIndex });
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
    saveSettings(state.settings);
    audio.setEnabled(state.settings.sound);
    updateHud({ state, totalLevels: levels.length, level: activeLevel, displayIndex: activeLevel ? activeLevel.id - 1 : state.currentIndex });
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
    const text = buildTextReport(state, currentTitleInfo, levels.length);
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
