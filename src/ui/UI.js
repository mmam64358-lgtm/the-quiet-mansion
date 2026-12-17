import './ui.css';
import './vfx.js';
import markup from './markup.js';
import { settings } from '../systems/Samples.js';
import { getTouchMode, cycleTouchMode } from './TouchControls.js';

const ids = { menu: 'screen-main-menu', victory: 'screen-victory', defeat: 'screen-defeat' };
let root = null;
let actions = {};

function particles(layer, cls, n) {
  const el = root.querySelector('#' + layer);
  for (let i = 0; i < n; i++) {
    const d = document.createElement('div');
    d.className = cls;
    d.style.left = `${Math.random() * 100}%`;
    if (cls !== 'rain-drop') d.style.top = `${15 + Math.random() * 75}%`;
    d.style.animationDuration = `${cls === 'rain-drop' ? 0.8 + Math.random() * 0.7 : 4 + Math.random() * 5}s`;
    d.style.animationDelay = `${Math.random() * 3}s`;
    el.appendChild(d);
  }
}

function build() {
  root = document.createElement('div');
  root.id = 'mansion-ui';
  root.innerHTML = markup;
  document.body.appendChild(root);
  particles('rainLayer', 'rain-drop', 42);
  particles('motesLayer', 'dust-mote', 28);
  particles('crimsonMotesLayer', 'crimson-ember', 20);
  const modal = root.querySelector('#settingsModal');
  const [volume, rain] = modal.querySelectorAll('input');
  volume.addEventListener('input', () => settings.setVolume(volume.value / 100));
  rain.addEventListener('input', () => { root.querySelector('#rainLayer').style.opacity = rain.value / 100; });
  const run = (name) => () => { const f = actions[name]; if (f) f(); };
  const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => b.addEventListener('click', f));
  on('#btnNewGame', run('newGame'));
  on('#btnContinue', run('resume'));
  on('#btnRetry', run('retry'));
  on('[data-goto="screen-main-menu"]', run('menu'));
  on('#btnSettings', () => modal.classList.add('is-open'));
  on('#btnCloseSettings', () => modal.classList.remove('is-open'));
  const touchBtn = root.querySelector('#btnTouchMode');
  if (touchBtn) {
    touchBtn.textContent = getTouchMode().toUpperCase();
    touchBtn.addEventListener('click', () => {
      touchBtn.textContent = cycleTouchMode().toUpperCase();
    });
  }
  on('#btnExit', () => {
    window.close();
    root.querySelector('.version-tag').textContent = 'Close this tab to exit the game.';
  });
}

export function showUI(name, handlers = {}) {
  if (!root) build();
  actions = handlers;
  root.classList.add('is-open');
  root.querySelectorAll('.screen').forEach((s) => s.classList.toggle('is-active', s.id === ids[name]));
  if (name === 'victory') window.MansionVFX.startVictory();
  if (name === 'defeat') window.MansionVFX.startDefeat();
  if (name === 'menu') root.querySelector('#btnContinue').disabled = !handlers.resume;
  const focus = { menu: '#btnNewGame', victory: '#screen-victory button', defeat: '#btnRetry' }[name];
  setTimeout(() => root.querySelector(focus).focus(), 60);
}

export function hideUI() {
  if (!root) return;
  root.classList.remove('is-open');
  root.querySelectorAll('.screen').forEach((s) => s.classList.remove('is-active'));
  if (document.activeElement) document.activeElement.blur();
}
