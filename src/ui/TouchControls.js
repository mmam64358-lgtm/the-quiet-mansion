// Mobile touch controls (virtual joystick, action buttons, and pause menu overlay).
const STORAGE_KEY = 'qm_touch_mode';

const NEARBY_SHORT = {
  lamp: 'LAMP',
  wardrobe: 'HIDE',
  leave: 'LEAVE',
  vase: 'SMASH',
  relic: 'CRYSTAL',
};

const state = {
  dx: 0,
  dy: 0,
  sprint: false,
  visible: false,
  inGame: false,
  muted: false,
  paused: false,
  mode: loadMode(),
  touchDetected: false,
};

let root = null;
let pauseRoot = null;
let handlers = {};
let joyZone = null;
let joyBase = null;
let joyKnob = null;
let sprintBtn = null;
let interactBtn = null;
let interactTag = null;
let muteBtn = null;
let muteIcon = null;

let joyPointerId = null;
let sprintPointerId = null;

function loadMode() {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (v === 'auto' || v === 'on' || v === 'off') return v;
  } catch (e) { /* ignore storage errors */ }
  return 'auto';
}

function saveMode(mode) {
  state.mode = mode;
  try { localStorage.setItem(STORAGE_KEY, mode); } catch (e) { /* ignore */ }
}

function isCoarsePointer() {
  return Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
}

export function isTouchVisible() {
  if (state.mode === 'on') return true;
  if (state.mode === 'off') return false;
  return state.touchDetected || isCoarsePointer();
}

export function getTouchMode() {
  return state.mode;
}

export function cycleTouchMode() {
  const order = ['auto', 'on', 'off'];
  const next = order[(order.indexOf(state.mode) + 1) % order.length];
  saveMode(next);
  syncVisibility();
  return next;
}

export function getTouchInput() {
  return { dx: state.dx, dy: state.dy, sprint: state.sprint, active: isTouchVisible() };
}

function resetControls() {
  state.dx = 0;
  state.dy = 0;
  state.sprint = false;
  joyPointerId = null;
  sprintPointerId = null;
  if (joyKnob) joyKnob.style.transform = 'translate3d(0px, 0px, 0px)';
  if (joyBase) joyBase.classList.remove('is-active');
  if (sprintBtn) sprintBtn.classList.remove('is-active');
}

function syncVisibility() {
  state.visible = state.inGame && !state.paused && isTouchVisible();
  if (root) root.classList.toggle('is-visible', state.visible);
  if (!state.visible) resetControls();
  if (handlers.onVisibilityChange) handlers.onVisibilityChange(isTouchVisible());
}

function buildDOM() {
  if (root) return;

  root = document.createElement('div');
  root.id = 'touch-controls';
  root.setAttribute('aria-label', 'Touch Controls');
  root.innerHTML = `
    <div class="touch-top-bar">
      <button type="button" class="touch-pill-btn" id="touchMuteBtn" aria-label="Toggle Mute">
        <svg id="touchMuteIcon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
          <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
          <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
        </svg>
        <span id="touchMuteLabel">SOUND</span>
      </button>
      <button type="button" class="touch-pill-btn" id="touchPauseBtn" aria-label="Pause Game">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <line x1="9" y1="5" x2="9" y2="19"></line>
          <line x1="15" y1="5" x2="15" y2="19"></line>
        </svg>
        <span>PAUSE</span>
      </button>
    </div>

    <div class="touch-joystick-zone" id="touchJoyZone">
      <div class="touch-joystick-base" id="touchJoyBase">
        <div class="touch-joystick-cross"></div>
        <div class="touch-joystick-knob" id="touchJoyKnob"></div>
      </div>
    </div>

    <div class="touch-actions">
      <button type="button" class="touch-action-btn touch-btn--sprint" id="touchSprintBtn" aria-label="Sprint">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"></path>
        </svg>
        <span>SPRINT</span>
      </button>
      <button type="button" class="touch-action-btn touch-btn--interact" id="touchInteractBtn" aria-label="Interact">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M18 11V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2"></path>
          <path d="M14 10V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v6"></path>
          <path d="M10 10.5V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2v8"></path>
          <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"></path>
        </svg>
        <span id="touchInteractTag">INTERACT</span>
      </button>
    </div>
  `;
  document.body.appendChild(root);

  pauseRoot = document.createElement('div');
  pauseRoot.id = 'touch-pause-overlay';
  pauseRoot.setAttribute('aria-hidden', 'true');
  pauseRoot.innerHTML = `
    <div class="pause-card">
      <div class="panel-eyebrow">BLACKWOOD ESTATE</div>
      <h2 class="panel-title">PAUSED</h2>
      <p class="pause-hint">Take a breath in the shadows.</p>
      <div class="panel-actions">
        <button type="button" class="mansion-btn mansion-btn--primary" id="pauseResumeBtn">
          <span class="btn-label" style="text-align: center;">RESUME</span>
        </button>
        <button type="button" class="mansion-btn" id="pauseRestartBtn">
          <span class="btn-label" style="text-align: center;">RESTART CHECKPOINT</span>
        </button>
        <button type="button" class="mansion-btn" id="pauseMuteBtn">
          <span class="btn-label" style="text-align: center;" id="pauseMuteText">SOUND: ON</span>
        </button>
        <button type="button" class="mansion-btn" id="pauseQuitBtn">
          <span class="btn-label" style="text-align: center;">MAIN MENU</span>
        </button>
      </div>
    </div>
  `;
  document.body.appendChild(pauseRoot);

  joyZone = root.querySelector('#touchJoyZone');
  joyBase = root.querySelector('#touchJoyBase');
  joyKnob = root.querySelector('#touchJoyKnob');
  sprintBtn = root.querySelector('#touchSprintBtn');
  interactBtn = root.querySelector('#touchInteractBtn');
  interactTag = root.querySelector('#touchInteractTag');
  muteBtn = root.querySelector('#touchMuteBtn');
  muteIcon = root.querySelector('#touchMuteIcon');

  bindJoystick();
  bindButtons();
  bindPauseMenu();
  window.addEventListener('blur', resetControls);
}

function updateJoystickFromEvent(e) {
  const rect = joyBase.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const maxR = Math.max(28, rect.width * 0.36);
  let ox = e.clientX - cx;
  let oy = e.clientY - cy;
  const dist = Math.hypot(ox, oy);
  if (dist > maxR) {
    ox = (ox / dist) * maxR;
    oy = (oy / dist) * maxR;
  }
  joyKnob.style.transform = `translate3d(${ox.toFixed(1)}px, ${oy.toFixed(1)}px, 0px)`;
  const norm = dist / maxR;
  if (norm < 0.14) {
    state.dx = 0;
    state.dy = 0;
  } else {
    state.dx = ox / dist;
    state.dy = oy / dist;
  }
}

function bindJoystick() {
  joyZone.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (joyPointerId !== null) return;
    joyPointerId = e.pointerId;
    try { joyZone.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    joyBase.classList.add('is-active');
    updateJoystickFromEvent(e);
  });

  joyZone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joyPointerId) return;
    e.preventDefault();
    updateJoystickFromEvent(e);
  });

  const endJoy = (e) => {
    if (e.pointerId !== joyPointerId) return;
    joyPointerId = null;
    state.dx = 0;
    state.dy = 0;
    joyKnob.style.transform = 'translate3d(0px, 0px, 0px)';
    joyBase.classList.remove('is-active');
  };
  joyZone.addEventListener('pointerup', endJoy);
  joyZone.addEventListener('pointercancel', endJoy);
}

function bindButtons() {
  sprintBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    sprintPointerId = e.pointerId;
    try { sprintBtn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    state.sprint = true;
    sprintBtn.classList.add('is-active');
  });

  const endSprint = (e) => {
    if (e.pointerId !== sprintPointerId) return;
    sprintPointerId = null;
    state.sprint = false;
    sprintBtn.classList.remove('is-active');
  };
  sprintBtn.addEventListener('pointerup', endSprint);
  sprintBtn.addEventListener('pointercancel', endSprint);

  interactBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    interactBtn.classList.add('is-pressed');
    if (handlers.onInteract) handlers.onInteract();
  });
  const endInteract = () => interactBtn.classList.remove('is-pressed');
  interactBtn.addEventListener('pointerup', endInteract);
  interactBtn.addEventListener('pointercancel', endInteract);

  muteBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (handlers.onMute) handlers.onMute();
  });

  root.querySelector('#touchPauseBtn').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (handlers.onPause) handlers.onPause();
  });
}

function bindPauseMenu() {
  pauseRoot.querySelector('#pauseResumeBtn').addEventListener('click', () => {
    if (handlers.onPause) handlers.onPause();
  });
  pauseRoot.querySelector('#pauseRestartBtn').addEventListener('click', () => {
    if (handlers.onRestart) handlers.onRestart();
  });
  pauseRoot.querySelector('#pauseMuteBtn').addEventListener('click', () => {
    if (handlers.onMute) handlers.onMute();
  });
  pauseRoot.querySelector('#pauseQuitBtn').addEventListener('click', () => {
    if (handlers.onQuit) handlers.onQuit();
  });
}

function onFirstTouch(e) {
  if (e.type === 'touchstart' || e.pointerType === 'touch') {
    if (!state.touchDetected) {
      state.touchDetected = true;
      syncVisibility();
    }
  }
}

export function initTouchControls(cb = {}) {
  handlers = cb;
  buildDOM();
  window.addEventListener('pointerdown', onFirstTouch, { passive: true });
  window.addEventListener('touchstart', onFirstTouch, { passive: true });
  if (window.matchMedia) {
    const mq = window.matchMedia('(pointer: coarse)');
    if (mq.addEventListener) mq.addEventListener('change', syncVisibility);
  }
  syncVisibility();
}

export function setTouchGameActive(active) {
  state.inGame = active;
  if (!active) state.paused = false;
  if (pauseRoot) {
    pauseRoot.classList.toggle('is-open', false);
    pauseRoot.setAttribute('aria-hidden', 'true');
  }
  syncVisibility();
}

export function setTouchPaused(paused) {
  state.paused = paused;
  if (pauseRoot) {
    pauseRoot.classList.toggle('is-open', paused);
    pauseRoot.setAttribute('aria-hidden', paused ? 'false' : 'true');
  }
  syncVisibility();
}

export function setTouchMuted(muted) {
  state.muted = muted;
  if (!root) return;
  muteBtn.classList.toggle('is-muted', muted);
  root.querySelector('#touchMuteLabel').textContent = muted ? 'MUTED' : 'SOUND';
  muteIcon.innerHTML = muted
    ? '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line>'
    : '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>';
  if (pauseRoot) {
    pauseRoot.querySelector('#pauseMuteText').textContent = muted ? 'SOUND: OFF' : 'SOUND: ON';
  }
}

export function setTouchNearby(nearby) {
  if (!interactBtn) return;
  const ready = Boolean(nearby);
  interactBtn.classList.toggle('is-ready', ready);
  interactTag.textContent = ready ? (NEARBY_SHORT[nearby.type] || 'INTERACT') : 'INTERACT';
}
