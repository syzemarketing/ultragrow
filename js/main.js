/* ================================================================
   ReviewHub – js/main.js
   Quiz funnel: 3-step video review → redirect to VSL
   ================================================================ */

'use strict';

// ── CONFIG ──────────────────────────────────────────────────────

/** Final destination after all 3 reviews are completed */
const FINAL_VSL_URL = './vsl/';

/** USD reward credited per step */
const STEP_REWARDS = [1.50, 2.00, 2.50];

/** Gradient backgrounds for sidebar thumbnail cards */
const THUMB_COLORS = [
  'linear-gradient(135deg, #065FD4 0%, #3B82F6 100%)',
  'linear-gradient(135deg, #0E7490 0%, #06B6D4 100%)',
  'linear-gradient(135deg, #6D28D9 0%, #8B5CF6 100%)',
];

// ── STEPS DATA ──────────────────────────────────────────────────
/**
 * Replace each playerId with a real YouTube video ID.
 * Example: "dQw4w9WgXcQ" → https://www.youtube.com/watch?v=dQw4w9WgXcQ
 */
const steps = [
  {
    step:     1,
    playerId: 'PLAYER_ID_1',          // ← replace with real YouTube video ID
    title:    'How Burgerville Changed My Morning Routine Forever',
    views:    '251K views',
    date:     '4 days ago',
    channel:  'Burgerville',
    question: 'Is this video relevant to you?',
  },
  {
    step:     2,
    playerId: 'PLAYER_ID_2',          // ← replace with real YouTube video ID
    title:    'The Secret Menu Items Nobody Talks About – Honest Review',
    views:    '189K views',
    date:     '2 days ago',
    channel:  'Always',
    question: 'Would you watch more content like this?',
  },
  {
    step:     3,
    playerId: 'PLAYER_ID_3',          // ← replace with real YouTube video ID
    title:    'I Tried Every Item on the Menu – Here\'s What Happened',
    views:    '322K views',
    date:     '1 day ago',
    channel:  'Xumo',
    question: 'Do you want to continue to the full video?',
  },
];

// ── STATE ────────────────────────────────────────────────────────

let currentStep  = 0;      // 0-indexed
let answers      = [];     // { step, answer, timestamp }[]
let balance      = 0;      // accumulated USD
let rewardModal  = null;   // Bootstrap Modal instance

// ── INIT ─────────────────────────────────────────────────────────

function init() {
  // Restore persisted state
  const savedStep    = localStorage.getItem('rh_step');
  const savedAnswers = localStorage.getItem('rh_answers');
  const savedBalance = localStorage.getItem('rh_balance');

  if (savedStep    !== null) currentStep = Math.min(parseInt(savedStep, 10), steps.length - 1);
  if (savedAnswers !== null) answers     = JSON.parse(savedAnswers);
  if (savedBalance !== null) balance     = parseFloat(savedBalance);

  // Bootstrap Modal
  rewardModal = new bootstrap.Modal(document.getElementById('rewardModal'));

  // Animate header balance from 0 → saved value
  animateCounter(document.getElementById('headerBalance'), 0, balance, 900, '$', true);

  // Render current step
  renderStep(currentStep);
}

// ── RENDER STEP ──────────────────────────────────────────────────

/**
 * Renders all UI for the given step index (0-based).
 * @param {number} stepIndex
 */
function renderStep(stepIndex) {
  const data = steps[stepIndex];
  if (!data) return;

  currentStep = stepIndex;

  loadPlayer(data.playerId);

  // Fade out → update → fade in for text content
  const titleEl = document.getElementById('videoTitle');
  const statsEl = document.getElementById('videoStats');
  titleEl.style.opacity = '0';
  statsEl.style.opacity = '0';

  setTimeout(() => {
    titleEl.textContent = data.title;
    statsEl.textContent = `${data.views} · ${data.date}`;
    titleEl.style.transition = 'opacity 0.3s';
    statsEl.style.transition = 'opacity 0.3s';
    titleEl.style.opacity = '1';
    statsEl.style.opacity = '1';
  }, 200);

  document.getElementById('channelName').textContent   = data.channel;
  document.getElementById('channelAvatar').textContent = data.channel.charAt(0).toUpperCase();
  document.getElementById('quizQuestion').textContent  = data.question;

  updateProgress(stepIndex);
  renderSidebar();

  localStorage.setItem('rh_step', stepIndex);
}

// ── UPDATE PROGRESS BAR ──────────────────────────────────────────

/**
 * Updates the step label, percentage, and progress bar fill.
 * @param {number} stepIndex
 */
function updateProgress(stepIndex) {
  const total   = steps.length;
  const current = stepIndex + 1;
  const pct     = Math.round((current / total) * 100);

  document.getElementById('progressLabel').textContent   = `Step ${current} of ${total}`;
  document.getElementById('progressPct').textContent     = `${pct}%`;
  document.getElementById('stepProgressBar').style.width = `${pct}%`;
  document.getElementById('stepProgressBar').setAttribute('aria-valuenow', pct);
}

// ── LOAD PLAYER ──────────────────────────────────────────────────

/**
 * Destroys the current iframe and injects a fresh one for playerId.
 * @param {string} playerId - YouTube video ID
 */
function loadPlayer(playerId) {
  const container   = document.getElementById('playerContainer');
  const loadingEl   = document.getElementById('playerLoading');

  // Show loading overlay
  loadingEl.classList.add('visible');

  // Destroy previous iframe
  container.innerHTML = '';

  const iframe = document.createElement('iframe');
  iframe.src   = `https://www.youtube.com/embed/${playerId}?rel=0&modestbranding=1&color=white`;
  iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
  iframe.allowFullscreen = true;
  iframe.title           = 'Video player';
  iframe.style.opacity   = '0';

  iframe.addEventListener('load', () => {
    loadingEl.classList.remove('visible');
    iframe.style.transition = 'opacity 0.4s';
    iframe.style.opacity    = '1';
  });

  container.appendChild(iframe);

  // Safety fallback: hide spinner after 4 s even if load event misfires
  setTimeout(() => loadingEl.classList.remove('visible'), 4000);
}

// ── HANDLE ANSWER ────────────────────────────────────────────────

/**
 * Called when the user clicks "Not Relevant" or "Relevant".
 * Persists the answer, updates the balance, and opens the reward modal.
 * @param {'not_relevant'|'relevant'} answerValue
 */
function handleAnswer(answerValue) {
  // Persist answer
  answers[currentStep] = {
    step:      currentStep + 1,
    answer:    answerValue,
    timestamp: Date.now(),
  };
  localStorage.setItem('rh_answers', JSON.stringify(answers));

  // Update balance
  const reward  = STEP_REWARDS[currentStep] ?? 1.00;
  const prevBal = balance;
  balance      += reward;
  localStorage.setItem('rh_balance', balance.toFixed(2));

  const isLast = currentStep === steps.length - 1;

  // Populate modal text
  document.getElementById('modalEmoji').textContent      = isLast ? '🏆' : '🎉';
  document.getElementById('rewardModalLabel').textContent = isLast
    ? 'Review Complete!'
    : 'Thanks for your review!';
  document.getElementById('rewardSubtitle').textContent  = isLast
    ? 'Amazing! You\'ve completed all reviews. Claim your full reward now!'
    : `Great! ${steps.length - currentStep - 1} review${steps.length - currentStep - 1 !== 1 ? 's' : ''} left.`;
  document.getElementById('modalContinueBtn').textContent = isLast
    ? '🎁 Claim Full Reward'
    : 'Next Video →';

  // Animate reward counters inside modal
  animateCounter(document.getElementById('rewardAmount'), 0,       reward,  650, '+$', true);
  animateCounter(document.getElementById('rewardTotal'),  prevBal, balance, 900, '$',  true);

  // Also animate header balance
  animateCounter(document.getElementById('headerBalance'), prevBal, balance, 900, '$', true);

  // Render step-progress dots inside modal
  renderModalDots();

  // Open modal
  rewardModal.show();
}

// ── HANDLE MODAL CONTINUE ────────────────────────────────────────

/**
 * Called when the user clicks the "Continue" button inside the reward modal.
 * Advances to the next step or redirects to the final VSL.
 */
function handleModalContinue() {
  const wasLast = currentStep === steps.length - 1;

  rewardModal.hide();

  if (!wasLast) {
    currentStep++;
    renderStep(currentStep);
  } else {
    // Brief pause for modal close animation, then redirect
    setTimeout(() => {
      window.location.href = FINAL_VSL_URL;
    }, 400);
  }
}

// ── RENDER SIDEBAR ────────────────────────────────────────────────

/**
 * Rebuilds the "Review Queue" sidebar thumbnail list.
 * Marks each card as active / done / locked.
 */
function renderSidebar() {
  const container = document.getElementById('sidebarThumbs');
  container.innerHTML = '';

  steps.forEach((data, index) => {
    const isActive    = index === currentStep;
    const isCompleted = index <  currentStep;
    const isLocked    = index >  currentStep;

    const card = document.createElement('div');
    card.className = [
      'thumb-card',
      isActive    ? 'is-active' : '',
      isCompleted ? 'is-done'   : '',
      isLocked    ? 'is-locked' : '',
    ].filter(Boolean).join(' ');

    // Completed thumbnails are clickable (review again)
    if (isCompleted) {
      card.addEventListener('click', () => renderStep(index));
    }

    const bg = THUMB_COLORS[index % THUMB_COLORS.length];

    const badge = isActive
      ? `<span class="thumb-badge badge-watching">● LIVE</span>`
      : isCompleted
        ? `<span class="thumb-badge badge-done">✓</span>`
        : `<span class="thumb-badge badge-locked">🔒</span>`;

    const statusLine = isActive
      ? `<div class="thumb-status txt-watching">▶ Now watching</div>`
      : isCompleted
        ? `<div class="thumb-status txt-done">✓ Reviewed</div>`
        : `<div class="thumb-status txt-locked">🔒 Complete previous step</div>`;

    card.innerHTML = `
      <div class="thumb-image" style="background: ${bg};">
        ${badge}
        <svg class="thumb-play-icon" width="30" height="30" viewBox="0 0 24 24" fill="rgba(255,255,255,0.8)">
          <path d="M8 5v14l11-7z"/>
        </svg>
      </div>
      <div class="thumb-info">
        <div class="thumb-title">${data.title}</div>
        <div class="thumb-meta">${data.channel}<br>${data.views} · ${data.date}</div>
        ${statusLine}
      </div>
    `;

    container.appendChild(card);
  });
}

// ── RENDER MODAL DOTS ────────────────────────────────────────────

/**
 * Renders step indicator dots inside the reward modal.
 */
function renderModalDots() {
  const container = document.getElementById('modalStepsIndicator');
  container.innerHTML = '';

  steps.forEach((_, index) => {
    const dot = document.createElement('div');
    const isDone   = index <  currentStep;
    const isActive = index === currentStep;
    dot.className = `step-dot${isDone ? ' done' : ''}${isActive ? ' active' : ''}`;
    container.appendChild(dot);
  });
}

// ── ANIMATE COUNTER ──────────────────────────────────────────────

/**
 * Smoothly animates a numeric text value using rAF.
 * @param {HTMLElement} el        - Target element
 * @param {number}      start     - Starting value
 * @param {number}      end       - Ending value
 * @param {number}      duration  - Animation duration in ms
 * @param {string}      prefix    - Text prefix (e.g. "$" or "+$")
 * @param {boolean}     isDecimal - Whether to show 2 decimal places
 */
function animateCounter(el, start, end, duration, prefix = '', isDecimal = false) {
  if (!el) return;

  const startTime = performance.now();

  function update(now) {
    const elapsed  = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    // Ease-out cubic
    const eased = 1 - Math.pow(1 - progress, 3);
    const value = start + (end - start) * eased;

    el.textContent = prefix + (isDecimal ? value.toFixed(2) : Math.floor(value).toString());

    if (progress < 1) requestAnimationFrame(update);
  }

  requestAnimationFrame(update);
}

// ── BOOT ─────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', init);
