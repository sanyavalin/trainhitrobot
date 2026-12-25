/**
 * shareCard.js — 在離線 Canvas 繪製可下載的 600x420 像素風稱號分享圖卡
 */

import { drawSprite } from './pixelSprites.js';
import { TRAIT_KEYS, TRAIT_META } from '../state.js';

export function renderShareCard(canvas, { state, titleInfo, totalLevels }) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const accent = titleInfo?.accent || '#f5c542';

  ctx.imageSmoothingEnabled = false;

  // 背景網格
  ctx.fillStyle = '#12101a';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#1b1729';
  for (let x = 0; x < W; x += 24) {
    ctx.fillRect(x, 0, 2, H);
  }
  for (let y = 0; y < H; y += 24) {
    ctx.fillRect(0, y, W, 2);
  }

  // 外框硬邊
  ctx.fillStyle = '#201c2f';
  ctx.fillRect(16, 16, W - 32, H - 32);
  ctx.strokeStyle = '#e9e0cf';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, W - 36, H - 36);

  // 頂部色帶
  ctx.fillStyle = accent;
  ctx.fillRect(20, 20, W - 40, 12);

  // 小標
  ctx.fillStyle = accent;
  ctx.font = '12px "Press Start 2P", monospace';
  ctx.fillText(titleInfo?.kicker || 'END REPORT // VERDICT', 38, 60);

  // 繪製右上角像素電車或代表圖示
  drawSprite(ctx, titleInfo?.icon || 'trolley', W - 134, 48, 3);

  // 稱號主標
  ctx.fillStyle = '#09070d';
  ctx.font = '34px "Cubic 11", "DotGothic16", monospace';
  ctx.fillText(titleInfo?.name || '兼職電車長', 41, 117);
  ctx.fillStyle = '#f4efe6';
  ctx.fillText(titleInfo?.name || '兼職電車長', 38, 114);

  // 副標自動換行
  ctx.fillStyle = '#b5acc7';
  ctx.font = '15px "Cubic 11", "DotGothic16", monospace';
  drawWrappedText(ctx, titleInfo?.subtitle || '', 38, 146, W - 170, 22, 2);

  // 四格數據卡
  const stats = [
    { label: '總犧牲數', value: String(state.totalDeaths), color: '#e84855' },
    { label: '拉桿次數', value: `${state.pulledCount}/${totalLevels}`, color: '#f5c542' },
    { label: '盲盒擲骰', value: String(state.rollCount), color: '#a875f8' },
    { label: '因果回響', value: String(state.causalHits), color: '#38b6a8' },
  ];

  const boxW = 124;
  const gap = 14;
  stats.forEach((s, i) => {
    const bx = 38 + i * (boxW + gap);
    const by = 200;
    ctx.fillStyle = '#151220';
    ctx.fillRect(bx, by, boxW, 64);
    ctx.strokeStyle = '#6b618a';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, boxW, 64);

    ctx.fillStyle = '#b5acc7';
    ctx.font = '13px "Cubic 11", monospace';
    ctx.fillText(s.label, bx + 10, by + 22);

    ctx.fillStyle = s.color;
    const fontSize = s.value.length >= 7 ? 13 : s.value.length >= 5 ? 15 : s.value.length >= 4 ? 17 : 20;
    ctx.font = `${fontSize}px "Press Start 2P", monospace`;
    ctx.fillText(s.value, bx + 10, by + 48);
  });

  // 四維道德條
  ctx.fillStyle = '#f5c542';
  ctx.font = '14px "Cubic 11", monospace';
  ctx.fillText('四維道德光譜', 38, 294);

  const maxAbs = Math.max(
    6,
    ...TRAIT_KEYS.map((k) => Math.max(0, Number(state.traits[k]) || 0))
  );

  TRAIT_KEYS.forEach((key, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const bx = 38 + col * 268;
    const by = 308 + row * 34;
    const meta = TRAIT_META[key];
    const val = Math.max(0, Number(state.traits[key]) || 0);
    const pct = Math.min(1, val / maxAbs);

    ctx.fillStyle = '#f4efe6';
    ctx.font = '13px "Cubic 11", monospace';
    ctx.fillText(`${meta.label}`, bx, by + 13);

    const barX = bx + 76;
    const barW = 148;
    ctx.fillStyle = '#151220';
    ctx.fillRect(barX, by + 2, barW, 14);
    ctx.strokeStyle = '#6b618a';
    ctx.lineWidth = 2;
    ctx.strokeRect(barX, by + 2, barW, 14);

    ctx.fillStyle = meta.color;
    ctx.fillRect(barX + 2, by + 4, Math.round((barW - 4) * pct), 10);

    ctx.fillStyle = '#b5acc7';
    ctx.fillText(String(Number(state.traits[key]) || 0), barX + barW + 8, by + 13);
  });

  // 底部浮水印
  ctx.fillStyle = '#6b618a';
  ctx.fillRect(38, H - 52, W - 76, 2);
  ctx.fillStyle = '#b5acc7';
  ctx.font = '12px "Cubic 11", monospace';
  ctx.fillText('電車難題：荒謬軌跡 // 8-BIT 道德壓力測試', 38, H - 30);
  ctx.fillStyle = accent;
  ctx.font = '10px "Press Start 2P", monospace';
  ctx.fillText('ABSURD TROLLEY', W - 180, H - 30);
}

function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  let line = '';
  let drawn = 0;
  for (let i = 0; i < text.length; i += 1) {
    const testLine = line + text[i];
    if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
      ctx.fillText(line, x, y + drawn * lineHeight);
      drawn += 1;
      line = text[i];
      if (drawn >= maxLines - 1) {
        const rest = line + text.slice(i + 1);
        ctx.fillText(rest.length > 26 ? `${rest.slice(0, 25)}…` : rest, x, y + drawn * lineHeight);
        return;
      }
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, y + drawn * lineHeight);
  }
}

export function downloadShareCard(canvas, titleName = 'trolley-result') {
  const safeName = String(titleName).replace(/[^\u4e00-\u9fff\w-]+/g, '_');
  const link = document.createElement('a');
  link.download = `電車難題_${safeName}.png`;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function buildTextReport(state, titleInfo, totalLevels) {
  const traitLine = TRAIT_KEYS
    .map((k) => `${TRAIT_META[k].short}${Number(state.traits[k]) || 0}`)
    .join(' / ');

  return [
    `【電車難題：荒謬軌跡｜執勤結算】`,
    `稱號：${titleInfo.name}`,
    `總犧牲人數：${state.totalDeaths}`,
    `拉桿次數：${state.pulledCount} / ${totalLevels}`,
    `盲盒擲骰：${state.rollCount} 次｜因果回響：${state.causalHits} 次`,
    `道德光譜：${traitLine}`,
    `評語：${titleInfo.subtitle}`,
  ].join('\n');
}
