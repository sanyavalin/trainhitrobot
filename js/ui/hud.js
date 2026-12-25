/**
 * hud.js — 頂部狀態列、伏筆數、倒數條與開關狀態同步
 */

export function updateHud({ state, totalLevels, level, displayIndex = null, pendingHooks = 0 }) {
  const lvEl = document.getElementById('hud-level');
  const sacEl = document.getElementById('hud-sacrifices');
  const flagEl = document.getElementById('hud-flags');
  const pendingEl = document.getElementById('hud-pending');
  const noTimerBtn = document.getElementById('btn-toggle-notimer');
  const soundBtn = document.getElementById('btn-toggle-sound');
  const timerWrap = document.getElementById('hud-timer-wrap');

  const rawIdx = displayIndex !== null ? displayIndex : state.currentIndex;
  const padW = Math.max(2, String(totalLevels).length);
  const displayNum = String(Math.min(rawIdx + 1, totalLevels)).padStart(padW, '0');
  const totalStr = String(totalLevels).padStart(padW, '0');
  if (lvEl) lvEl.textContent = `LV ${displayNum} / ${totalStr}`;
  if (sacEl) sacEl.textContent = `犧牲 ${state.totalDeaths}`;
  if (flagEl) flagEl.textContent = `因果 ${state.causalHits}`;

  if (pendingEl) {
    pendingEl.hidden = pendingHooks <= 0;
    pendingEl.textContent = `伏筆 ${pendingHooks}`;
  }

  if (noTimerBtn) {
    const timerEnabled = !state.settings.noTimer;
    noTimerBtn.textContent = timerEnabled ? '限時: ON' : '限時: OFF';
    noTimerBtn.setAttribute('aria-pressed', String(timerEnabled));
  }

  if (soundBtn) {
    const soundOn = state.settings.sound;
    soundBtn.textContent = soundOn ? '音效: ON' : '音效: OFF';
    soundBtn.setAttribute('aria-pressed', String(soundOn));
  }

  if (timerWrap) {
    const hasTimer = Boolean(level?.timeLimit && Number(level.timeLimit) > 0);
    timerWrap.hidden = !hasTimer;
    if (!hasTimer) {
      timerWrap.classList.remove('is-danger');
    }
  }
}

export function updateHudTimer(remainingSec, totalSec, paused = false) {
  const wrap = document.getElementById('hud-timer-wrap');
  const label = document.getElementById('hud-timer-label');
  const fill = document.getElementById('hud-timer-fill');
  if (!wrap || !label || !fill) return;

  const pct = totalSec > 0 ? Math.max(0, Math.min(100, (remainingSec / totalSec) * 100)) : 0;
  fill.style.width = `${pct}%`;

  if (paused) {
    label.textContent = `閱讀模式（倒數已暫停 ${remainingSec.toFixed(1)}s）`;
    wrap.classList.remove('is-danger');
    return;
  }

  label.textContent = `失速倒數 ${remainingSec.toFixed(1)}s`;
  if (remainingSec <= 3.5) {
    wrap.classList.add('is-danger');
  } else {
    wrap.classList.remove('is-danger');
  }
}

export function renderSceneBadges(level, noTimer) {
  const wrap = document.getElementById('scene-badges');
  if (!wrap || !level) return;
  wrap.innerHTML = '';

  const badges = [];
  if (level.timeLimit) {
    badges.push({
      text: noTimer ? `失速題（無倒數）` : `失速危機 ${level.timeLimit}s`,
      cls: noTimer ? 'badge--yellow' : 'badge--red is-blink',
    });
  }
  if (level.isBlindBox || level.pull?.outcomeRoll || level.stay?.outcomeRoll) {
    badges.push({ text: '盲盒機率', cls: 'badge--purple' });
  }
  if (level.isCausalHit) {
    badges.push({ text: '因果回響', cls: 'badge--teal' });
  }

  for (const b of badges) {
    const span = document.createElement('span');
    span.className = `pixel-badge ${b.cls}`;
    span.textContent = b.text;
    wrap.appendChild(span);
  }
}
