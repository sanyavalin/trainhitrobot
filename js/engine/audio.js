/**
 * audio.js — 免外部音檔的 Web Audio 8-bit 音效合成器
 */

export class RetroAudio {
  constructor(enabled = true) {
    this.enabled = Boolean(enabled);
    this.ctx = null;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
  }

  unlock() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _tone({ type = 'square', freq = 440, endFreq = null, dur = 0.08, vol = 0.08, delay = 0 }) {
    const ctx = this.unlock();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  _noise({ dur = 0.22, vol = 0.09, cutoff = 900, delay = 0 }) {
    const ctx = this.unlock();
    if (!ctx) return;

    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }

    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, now);
    filter.frequency.exponentialRampToValueAtTime(120, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  click() {
    this._tone({ type: 'square', freq: 620, endFreq: 860, dur: 0.05, vol: 0.05 });
  }

  leverPull() {
    this._tone({ type: 'square', freq: 240, endFreq: 130, dur: 0.08, vol: 0.08 });
    this._tone({ type: 'triangle', freq: 380, endFreq: 560, dur: 0.09, vol: 0.07, delay: 0.07 });
  }

  stay() {
    this._tone({ type: 'triangle', freq: 280, endFreq: 210, dur: 0.09, vol: 0.07 });
    this._tone({ type: 'triangle', freq: 210, endFreq: 170, dur: 0.1, vol: 0.06, delay: 0.08 });
  }

  horn() {
    this._tone({ type: 'square', freq: 392, dur: 0.1, vol: 0.045 });
    this._tone({ type: 'square', freq: 330, dur: 0.16, vol: 0.045, delay: 0.11 });
  }

  roll() {
    const notes = [440, 523, 659, 587, 784, 659];
    notes.forEach((f, idx) => {
      this._tone({ type: 'square', freq: f, dur: 0.045, vol: 0.05, delay: idx * 0.045 });
    });
  }

  crash() {
    this._noise({ dur: 0.28, vol: 0.11, cutoff: 1200 });
    this._tone({ type: 'sawtooth', freq: 160, endFreq: 42, dur: 0.26, vol: 0.09 });
  }

  safe() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((f, idx) => {
      this._tone({ type: 'triangle', freq: f, dur: 0.09, vol: 0.065, delay: idx * 0.065 });
    });
  }

  tick(urgent = false) {
    this._tone({
      type: 'square',
      freq: urgent ? 980 : 660,
      dur: 0.035,
      vol: urgent ? 0.05 : 0.028,
    });
  }

  endFanfare() {
    const notes = [392, 523, 659, 784, 659, 1046];
    const delays = [0, 0.09, 0.18, 0.28, 0.42, 0.52];
    notes.forEach((f, i) => {
      this._tone({
        type: 'square',
        freq: f,
        dur: i === notes.length - 1 ? 0.28 : 0.08,
        vol: 0.055,
        delay: delays[i],
      });
    });
  }
}
