/**
 * timer.js — 僅在失速危機題觸發的倒數計時器（支援無倒數開關即時暫停/恢復）
 */

export class CrisisTimer {
  constructor({ onTick, onTimeout }) {
    this.onTick = onTick;
    this.onTimeout = onTimeout;
    this.intervalId = null;
    this.durationMs = 0;
    this.remainingMs = 0;
    this.lastTickTs = 0;
    this.lastWholeSec = null;
    this.running = false;
    this.active = false;
  }

  start(seconds, paused = false) {
    this.stop();
    const total = Number(seconds);
    if (!Number.isFinite(total) || total <= 0) {
      this.active = false;
      return;
    }
    this.active = true;
    this.durationMs = total * 1000;
    this.remainingMs = this.durationMs;
    this.lastWholeSec = Math.ceil(total);
    this.onTick?.(total, total, false);

    if (!paused) {
      this.resume();
    }
  }

  resume() {
    if (!this.active || this.running || this.remainingMs <= 0) return;
    this.running = true;
    this.lastTickTs = performance.now();
    this.intervalId = window.setInterval(() => this._step(), 50);
  }

  pause() {
    if (!this.running) return;
    this._step();
    this.running = false;
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  stop() {
    this.running = false;
    this.active = false;
    this.durationMs = 0;
    this.remainingMs = 0;
    this.lastWholeSec = null;
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  _step() {
    if (!this.running) return;
    const now = performance.now();
    const elapsed = Math.max(0, now - this.lastTickTs);
    this.lastTickTs = now;
    this.remainingMs = Math.max(0, this.remainingMs - elapsed);

    const remainingSec = this.remainingMs / 1000;
    const totalSec = this.durationMs / 1000;
    const wholeSec = Math.ceil(remainingSec);
    const crossedSecond = wholeSec !== this.lastWholeSec && remainingSec > 0;
    this.lastWholeSec = wholeSec;

    this.onTick?.(remainingSec, totalSec, crossedSecond);

    if (this.remainingMs <= 0) {
      this.stop();
      this.onTimeout?.();
    }
  }
}
