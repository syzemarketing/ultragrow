/* ================================================================
   ReviewHub VSL – js/vsl.js
   YouTube-style page, canal Mark Tilbury, vídeo 16:9.
   ================================================================ */

'use strict';

// ── CONFIG ──────────────────────────────────────────────────────

/** YouTube video ID para a VSL. Replace with a real ID. */
const VSL_PLAYER_ID = 'VSL_VIDEO_ID';          // ← replace with real YouTube video ID

/** URL do botão CTA */
const CTA_URL = 'https://seu-dominio.com/oferta'; // ← replace with your offer URL

/** Reviewed steps data — mirrored from the funnel for the sidebar */
const REVIEWED_STEPS = [
  {
    title:   'How Burgerville Changed My Morning Routine Forever',
    channel: 'Burgerville',
    views:   '251K views',
    date:    '4 days ago',
    color:   'linear-gradient(135deg, #065FD4 0%, #3B82F6 100%)',
  },
  {
    title:   'The Secret Menu Items Nobody Talks About – Honest Review',
    channel: 'Always',
    views:   '189K views',
    date:    '2 days ago',
    color:   'linear-gradient(135deg, #0E7490 0%, #06B6D4 100%)',
  },
  {
    title:   'I Tried Every Item on the Menu – Here\'s What Happened',
    channel: 'Xumo',
    views:   '322K views',
    date:    '1 day ago',
    color:   'linear-gradient(135deg, #6D28D9 0%, #8B5CF6 100%)',
  },
];

// ── INIT ─────────────────────────────────────────────────────────

function init() {
  // Read balance from the funnel's localStorage
  const savedBalance = parseFloat(localStorage.getItem('rh_balance') ?? '0');

  animateCounter(document.getElementById('headerBalance'), 0, savedBalance, 900, '$', true);
  animateCounter(document.getElementById('rewardSoFar'),  0, savedBalance, 900, '$', true);

  loadPlayer(VSL_PLAYER_ID);
  renderSidebar();
  startUrgencyTimer();
}

// ── LOAD PLAYER ──────────────────────────────────────────────────

function loadPlayer(playerId) {
  const container = document.getElementById('playerContainer');
  const loadingEl = document.getElementById('playerLoading');

  loadingEl.classList.add('visible');
  container.innerHTML = '';

  const iframe = document.createElement('iframe');
  iframe.src   = `https://www.youtube.com/embed/${playerId}?rel=0&modestbranding=1&color=white`;
  iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
  iframe.allowFullscreen = true;
  iframe.title           = 'VSL player';
  iframe.style.opacity   = '0';

  iframe.addEventListener('load', () => {
    loadingEl.classList.remove('visible');
    iframe.style.transition = 'opacity 0.4s';
    iframe.style.opacity    = '1';
  });

  container.appendChild(iframe);
  setTimeout(() => loadingEl.classList.remove('visible'), 5000);
}

// ── RENDER SIDEBAR ────────────────────────────────────────────────

function renderSidebar() {
  const container = document.getElementById('sidebarThumbs');
  if (!container) return;
  container.innerHTML = '';

  REVIEWED_STEPS.forEach((data) => {
    const card = document.createElement('div');
    card.className = 'thumb-card';

    card.innerHTML = `
      <div class="thumb-image" style="background: ${data.color};">
        <span class="thumb-badge">✓</span>
        <svg class="thumb-play-icon" width="28" height="28" viewBox="0 0 24 24" fill="rgba(255,255,255,0.75)">
          <path d="M8 5v14l11-7z"/>
        </svg>
      </div>
      <div class="thumb-info">
        <div class="thumb-title">${data.title}</div>
        <div class="thumb-meta">${data.channel}<br>${data.views} · ${data.date}</div>
        <div class="thumb-status">✓ Reviewed</div>
      </div>
    `;

    container.appendChild(card);
  });
}

// ── CTA HANDLER ──────────────────────────────────────────────────

function handleCta() {
  window.location.href = CTA_URL;
}

// ── URGENCY STRIP ────────────────────────────────────────────────

function startUrgencyTimer() {
  const el = document.getElementById('urgencyText');
  if (!el) return;

  function update() {
    const count = Math.floor(Math.random() * 27) + 38; // 38–64
    el.textContent = `${count} people are watching this right now`;
  }

  update();
  setInterval(update, 7000);
}

// ── ANIMATE COUNTER ──────────────────────────────────────────────

function animateCounter(el, start, end, duration, prefix = '', isDecimal = false) {
  if (!el) return;
  const startTime = performance.now();

  function update(now) {
    const elapsed  = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased    = 1 - Math.pow(1 - progress, 3);
    const value    = start + (end - start) * eased;
    el.textContent = prefix + (isDecimal ? value.toFixed(2) : Math.floor(value).toString());
    if (progress < 1) requestAnimationFrame(update);
  }

  requestAnimationFrame(update);
}

// ── BOOT ─────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', init);
