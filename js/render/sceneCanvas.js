/**
 * sceneCanvas.js — 320x160 像素軌道舞台與 320x120 標題待機動畫
 */

import { drawSprite, getSpriteSize } from './pixelSprites.js';

/**
 * 標題頁待機電車小動畫
 */
export class TitleScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.rafId = null;
    this.offset = 0;
    this.trolleyX = -60;
    this.stars = Array.from({ length: 18 }, (_, i) => ({
      x: (i * 53 + 11) % 316,
      y: (i * 19 + 5) % 44,
      bright: i % 3 === 0,
    }));
  }

  start() {
    if (this.rafId !== null) return;
    const loop = () => {
      this._render();
      this.rafId = window.requestAnimationFrame(loop);
    };
    this.rafId = window.requestAnimationFrame(loop);
  }

  stop() {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _render() {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    this.offset = (this.offset + 1.2) % 16;
    this.trolleyX += 1.4;
    if (this.trolleyX > 340) this.trolleyX = -70;

    // 夜間像素天空
    ctx.fillStyle = '#141122';
    ctx.fillRect(0, 0, 320, 120);

    // 星星
    const blink = Math.floor(performance.now() / 420) % 2 === 0;
    this.stars.forEach((s, i) => {
      ctx.fillStyle = s.bright && (blink === (i % 2 === 0)) ? '#f5c542' : '#584f77';
      ctx.fillRect(s.x, s.y, 2, 2);
    });

    // 遠景城市剪影
    ctx.fillStyle = '#201b33';
    for (let x = 0; x < 320; x += 24) {
      const h = 18 + ((x * 7) % 22);
      ctx.fillRect(x, 62 - h, 20, h);
    }

    // 地面草地
    ctx.fillStyle = '#1f2d2b';
    ctx.fillRect(0, 62, 320, 58);
    ctx.fillStyle = '#29403c';
    ctx.fillRect(0, 62, 320, 4);

    // 軌道枕木捲動
    ctx.fillStyle = '#5e3f2d';
    for (let x = -16; x < 336; x += 16) {
      ctx.fillRect(Math.round(x - this.offset), 92, 6, 10);
    }
    // 雙鐵軌
    ctx.fillStyle = '#9aa0b8';
    ctx.fillRect(0, 91, 320, 2);
    ctx.fillRect(0, 99, 320, 2);

    // 路燈與小人物
    drawSprite(ctx, 'operator', 252, 60, 2);
    drawSprite(ctx, 'duck', 280, 68, 1);

    // 電車本體（輕微上下彈跳）
    const bob = Math.floor(this.trolleyX / 8) % 2;
    drawSprite(ctx, 'trolley', this.trolleyX, 66 + bob, 2);

    // 車頭光束
    ctx.fillStyle = 'rgba(245, 197, 66, 0.18)';
    ctx.beginPath();
    ctx.moveTo(this.trolleyX + 54, 79 + bob);
    ctx.lineTo(this.trolleyX + 108, 66 + bob);
    ctx.lineTo(this.trolleyX + 108, 98 + bob);
    ctx.lineTo(this.trolleyX + 54, 86 + bob);
    ctx.closePath();
    ctx.fill();
  }
}

/**
 * 遊戲主軌道場景
 */
export class SceneCanvas {
  constructor(canvas, frameEl) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.frameEl = frameEl;
    this.level = null;
    this.hoverChoice = null; // 'pull' | 'stay' | null
    this.selectedChoice = null; // 'pull' | 'stay' | null
    this.phase = 'idle'; // 'idle' | 'driving' | 'resolved'
    this.progress = 0;
    this.effect = 'explosion';
    this.particles = [];
    this.rafId = null;
    this.onAnimDone = null;
    this.lastTs = 0;
    this._startLoop();
  }

  setLevel(level) {
    this.level = level;
    this.hoverChoice = null;
    this.selectedChoice = null;
    this.phase = 'idle';
    this.progress = 0;
    this.particles = [];
    this.onAnimDone = null;
  }

  setHoverChoice(choiceKey) {
    if (this.phase !== 'idle') return;
    this.hoverChoice = choiceKey;
  }

  playDecision(choiceKey, effect = 'explosion', onDone = null) {
    this.selectedChoice = choiceKey;
    this.effect = effect;
    this.phase = 'driving';
    this.progress = 0;
    this.particles = [];
    this.onAnimDone = onDone;
  }

  destroy() {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _startLoop() {
    this.lastTs = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - this.lastTs) / 1000);
      this.lastTs = now;
      this._update(dt);
      this._render(now);
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  _update(dt) {
    if (this.phase === 'driving') {
      this.progress += dt * 1.45;
      if (this.progress >= 1) {
        this.progress = 1;
        this.phase = 'resolved';
        this._spawnImpact();
        if (this.effect === 'explosion' && this.frameEl) {
          this.frameEl.classList.remove('is-shaking');
          void this.frameEl.offsetWidth;
          this.frameEl.classList.add('is-shaking');
        }
        const cb = this.onAnimDone;
        this.onAnimDone = null;
        cb?.();
      }
    }

    // 更新粒子
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
    }
  }

  _spawnImpact() {
    const isPull = this.selectedChoice === 'pull';
    const cx = 232;
    const cy = isPull ? 64 : 122;
    const isHappy = this.effect === 'confetti' || this.effect === 'spark';
    const colors = isHappy
      ? ['#f5c542', '#38b6a8', '#a875f8', '#7be082']
      : ['#e84855', '#f5c542', '#e88b35', '#f4efe6'];

    for (let i = 0; i < 24; i += 1) {
      const angle = (Math.PI * 2 * i) / 24 + Math.random() * 0.3;
      const speed = 24 + Math.random() * 72;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (isHappy ? 25 : 15),
        gravity: isHappy ? 95 : 120,
        size: i % 3 === 0 ? 4 : 3,
        color: colors[i % colors.length],
        life: 0.45 + Math.random() * 0.55,
      });
    }
  }

  /**
   * 依進度計算電車座標（平滑切換上下軌道）
   */
  _getTrolleyPos() {
    const startX = 16;
    const endX = 242;
    const baseY = 98;

    if (this.phase === 'idle') {
      return { x: startX, y: baseY };
    }

    const t = this.progress;
    const x = startX + (endX - startX) * t;
    let y = baseY;

    if (this.selectedChoice === 'pull') {
      // 在 x=78 到 x=165 之間爬升至上方支線
      if (t < 0.25) {
        y = baseY;
      } else if (t < 0.6) {
        const k = (t - 0.25) / 0.35;
        y = baseY + (44 - baseY) * k;
      } else {
        y = 44;
      }
    } else {
      y = baseY;
    }

    return { x, y };
  }

  _render(now) {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    // 背景：夜間控制場
    ctx.fillStyle = '#151222';
    ctx.fillRect(0, 0, 320, 40);

    // 遠景矮山與雲
    ctx.fillStyle = '#201b36';
    for (let x = 0; x < 320; x += 28) {
      const h = 10 + ((x * 13) % 16);
      ctx.fillRect(x, 40 - h, 24, h);
    }

    // 草原地板
    ctx.fillStyle = '#1d2d29';
    ctx.fillRect(0, 40, 320, 120);
    ctx.fillStyle = '#263a35';
    ctx.fillRect(0, 40, 320, 4);

    // 淡色軌道區分提示
    const activeLine = this.selectedChoice || this.hoverChoice;
    if (activeLine === 'pull') {
      ctx.fillStyle = 'rgba(232, 72, 85, 0.14)';
      ctx.fillRect(140, 48, 178, 36);
    } else if (activeLine === 'stay') {
      ctx.fillStyle = 'rgba(56, 182, 168, 0.14)';
      ctx.fillRect(140, 106, 178, 38);
    }

    this._drawTracks(ctx, activeLine);
    this._drawLeverAndOperator(ctx, activeLine === 'pull');

    // 畫兩側軌道物件
    if (this.level) {
      const pullHit = this.phase === 'resolved' && this.selectedChoice === 'pull' && this.effect === 'explosion';
      const stayHit = this.phase === 'resolved' && this.selectedChoice === 'stay' && this.effect === 'explosion';
      this._drawTrackGroup(ctx, this.level.pull?.sprites, 182, 46, pullHit, '拉桿', '#ffb8be');
      this._drawTrackGroup(ctx, this.level.stay?.sprites, 182, 102, stayHit, '不拉', '#9ff2e8');
    }

    // 畫電車
    const { x, y } = this._getTrolleyPos();
    const bob = this.phase === 'driving' ? (Math.floor(now / 60) % 2) : (Math.floor(now / 380) % 2);
    // 車燈光錐
    ctx.fillStyle = 'rgba(245, 197, 66, 0.15)';
    ctx.beginPath();
    ctx.moveTo(x + 54, y + 12 + bob);
    ctx.lineTo(x + 104, y - 4 + bob);
    ctx.lineTo(x + 104, y + 32 + bob);
    ctx.lineTo(x + 54, y + 20 + bob);
    ctx.closePath();
    ctx.fill();

    drawSprite(ctx, 'trolley', x, y + bob, 2);

    // 畫粒子特效
    for (const p of this.particles) {
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
  }

  _drawTracks(ctx, activeLine) {
    // 枕木
    ctx.fillStyle = '#5c3c2a';
    // 幹道
    for (let x = 0; x < 100; x += 14) {
      ctx.fillRect(x, 118, 5, 16);
    }
    // 下方主線
    for (let x = 96; x < 320; x += 14) {
      ctx.fillRect(x, 118, 5, 16);
    }
    // 上方支線
    for (let x = 158; x < 320; x += 14) {
      ctx.fillRect(x, 62, 5, 16);
    }
    // 轉轍斜段
    for (let i = 0; i < 6; i += 1) {
      ctx.fillRect(92 + i * 11, 112 - i * 9, 5, 12);
    }

    // 鐵軌金屬線
    ctx.fillStyle = '#a0a6bd';
    ctx.fillRect(0, 120, 320, 2);
    ctx.fillRect(0, 130, 320, 2);

    // 上方支線鐵軌
    ctx.fillStyle = activeLine === 'pull' ? '#e84855' : '#a0a6bd';
    ctx.fillRect(158, 64, 162, 2);
    ctx.fillRect(158, 74, 162, 2);

    // 連接斜線
    ctx.strokeStyle = activeLine === 'pull' ? '#e84855' : '#a0a6bd';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(86, 121);
    ctx.lineTo(158, 65);
    ctx.moveTo(86, 131);
    ctx.lineTo(158, 75);
    ctx.stroke();

    // 下方高亮
    if (activeLine === 'stay') {
      ctx.fillStyle = '#38b6a8';
      ctx.fillRect(92, 120, 228, 2);
      ctx.fillRect(92, 130, 228, 2);
    }
  }

  _drawLeverAndOperator(ctx, pulled) {
    // 站在轉轍處上方的電車長
    drawSprite(ctx, 'operator', 92, 50, 2);

    // 底座
    ctx.fillStyle = '#4c4e66';
    ctx.fillRect(118, 86, 18, 6);
    ctx.fillStyle = '#0e0b14';
    ctx.fillRect(120, 88, 14, 2);

    // 控制桿本體
    ctx.strokeStyle = '#e9e0cf';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(127, 87);
    if (pulled) {
      ctx.lineTo(137, 70);
    } else {
      ctx.lineTo(118, 70);
    }
    ctx.stroke();

    // 紅色拉柄球頭
    ctx.fillStyle = pulled ? '#e84855' : '#38b6a8';
    ctx.fillRect(pulled ? 135 : 116, 67, 5, 5);
  }

  _drawTrackGroup(ctx, sprites = [], startX, baseY, isHit, label, labelColor) {
    // 軌道標籤
    ctx.font = '10px "Cubic 11", monospace';
    ctx.fillStyle = '#0e0b14';
    ctx.fillText(label, 152 + 1, baseY + 12 + 1);
    ctx.fillStyle = labelColor;
    ctx.fillText(label, 152, baseY + 12);

    if (isHit) {
      drawSprite(ctx, 'skull', startX + 36, baseY + 12, 2);
      return;
    }

    // 展開物件清單（最多顯示 5 個，超過用 xN 標記）
    const list = [];
    let overflowLabel = '';
    for (const item of sprites) {
      const type = item.type || 'person';
      const count = Math.max(1, Number(item.count) || 1);
      if (count > 4) {
        list.push(type);
        overflowLabel = `x${count}`;
      } else {
        for (let i = 0; i < count; i += 1) {
          if (list.length < 5) list.push(type);
        }
      }
    }

    const gap = list.length >= 4 ? 22 : 26;
    list.forEach((type, idx) => {
      const size = getSpriteSize(type, 2);
      const x = startX + idx * gap;
      const y = baseY + (28 - size.h);
      drawSprite(ctx, type, x, y, 2);
    });

    if (overflowLabel) {
      ctx.font = 'bold 11px "Press Start 2P", monospace';
      ctx.fillStyle = '#0e0b14';
      ctx.fillText(overflowLabel, startX + 32 + 1, baseY + 24 + 1);
      ctx.fillStyle = '#f5c542';
      ctx.fillText(overflowLabel, startX + 32, baseY + 24);
    }
  }
}
