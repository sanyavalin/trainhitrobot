/**
 * endScreen.js — 結算頁（數據摘要、四維光譜、分享圖卡與整局時間軸）
 */

import { TRAIT_KEYS, TRAIT_META } from '../state.js';
import { renderShareCard } from '../render/shareCard.js';

export function renderEndScreen({ state, titleInfo, totalLevels }) {
  const kickerEl = document.getElementById('end-rank-kicker');
  const titleEl = document.getElementById('end-title');
  const subtitleEl = document.getElementById('end-subtitle');
  const deathsEl = document.getElementById('stat-total-deaths');
  const pulledEl = document.getElementById('stat-pulled-count');
  const rollEl = document.getElementById('stat-roll-count');
  const causalEl = document.getElementById('stat-causal-hits');
  const traitsWrap = document.getElementById('end-traits');
  const timelineWrap = document.getElementById('end-timeline');
  const shareCanvas = document.getElementById('share-canvas');

  if (kickerEl) kickerEl.textContent = titleInfo.kicker || 'END REPORT // FINAL VERDICT';
  if (titleEl) {
    titleEl.textContent = titleInfo.name || '兼職電車長';
    titleEl.style.color = titleInfo.accent || 'var(--accent-yellow)';
  }
  if (subtitleEl) subtitleEl.textContent = titleInfo.subtitle || '';

  if (deathsEl) deathsEl.textContent = String(state.totalDeaths);
  if (pulledEl) pulledEl.textContent = `${state.pulledCount} / ${totalLevels}`;
  if (rollEl) rollEl.textContent = String(state.rollCount);
  if (causalEl) causalEl.textContent = String(state.causalHits);

  // 四維道德光譜條
  if (traitsWrap) {
    traitsWrap.innerHTML = '';
    const maxVal = Math.max(
      6,
      ...TRAIT_KEYS.map((k) => Math.max(0, Number(state.traits[k]) || 0))
    );

    for (const key of TRAIT_KEYS) {
      const val = Number(state.traits[key]) || 0;
      const pct = Math.max(0, Math.min(100, Math.round((Math.max(0, val) / maxVal) * 100)));

      const row = document.createElement('div');
      row.className = 'trait-bar-row';

      const meta = document.createElement('div');
      meta.className = 'trait-bar-meta';
      const labelSpan = document.createElement('span');
      labelSpan.textContent = TRAIT_META[key].label;
      const valSpan = document.createElement('span');
      valSpan.className = 'text-muted';
      valSpan.textContent = `${val} 分`;
      meta.appendChild(labelSpan);
      meta.appendChild(valSpan);

      const track = document.createElement('div');
      track.className = 'trait-bar-track';
      const fill = document.createElement('div');
      fill.className = 'trait-bar-fill';
      fill.dataset.trait = key;
      fill.style.width = '0%';
      track.appendChild(fill);

      row.appendChild(meta);
      row.appendChild(track);
      traitsWrap.appendChild(row);

      window.requestAnimationFrame(() => {
        fill.style.width = `${pct}%`;
      });
    }
  }

  // 整局時間軸（顯示本局實際順序 Q01～Q{total}）
  if (timelineWrap) {
    timelineWrap.innerHTML = '';
    const padW = Math.max(2, String(totalLevels).length);
    state.history.forEach((item, idx) => {
      const li = document.createElement('li');
      li.className = 'timeline-item';

      const top = document.createElement('div');
      top.className = 'timeline-item-top';

      const left = document.createElement('strong');
      const seqNum = item.seqNum || idx + 1;
      const lvStr = String(seqNum).padStart(padW, '0');
      left.textContent = `Q${lvStr}｜${item.title}`;

      const badge = document.createElement('span');
      badge.className = `pixel-badge ${item.deaths === 0 ? 'badge--teal' : 'badge--red'}`;
      badge.textContent = item.deaths === 0 ? '零傷亡' : `犧牲 ${item.deaths}`;

      top.appendChild(left);
      top.appendChild(badge);

      const detail = document.createElement('div');
      detail.className = 'text-muted';
      const extras = [];
      extras.push(item.choice === 'pull' ? '拉桿' : '不拉');
      if (item.timedOut) extras.push('超時自動');
      if (item.causalHit) extras.push('因果觸發');
      if (item.usedRoll && item.rollText) extras.push(`擲骰:${item.rollText}`);
      detail.textContent = `${extras.join('・')} → ${item.verdict}`;

      li.appendChild(top);
      li.appendChild(detail);
      timelineWrap.appendChild(li);
    });
  }

  // 繪製 PNG 分享圖卡
  if (shareCanvas) {
    renderShareCard(shareCanvas, { state, titleInfo, totalLevels });
  }
}
