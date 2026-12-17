// The recorded sounds, each used where its file name said.
import startUrl from '../assets/start.mp3';
import walkUrl from '../assets/walk.mp3';
import spottedUrl from '../assets/spotted.mp3';
import winUrl from '../assets/win.mp3';
import loseUrl from '../assets/lose.mp3';

const urls = { start: startUrl, walk: walkUrl, spotted: spottedUrl, win: winUrl, lose: loseUrl };
const players = {};
let muted = false;
let volume = 0.8;
let walkTimer = null;

const get = (name) => players[name] || (players[name] = new Audio(urls[name]));

export const settings = {
  get level() { return muted ? 0 : volume; },
  setVolume(v) { volume = v; Object.values(players).forEach((a) => { a.volume = this.level; }); },
  setMuted(m) { muted = m; Object.values(players).forEach((a) => { a.volume = this.level; }); },
};

export function play(name) {
  const a = get(name);
  a.volume = settings.level;
  a.currentTime = 0;
  a.play().catch(() => {});
}

/** Starts a sound unless it is already playing; if the browser blocks autoplay, starts on the first click or key. */
export function playOnce(name) {
  const a = get(name);
  a.volume = settings.level;
  if (!a.paused) return;
  a.play().catch(() => {
    const go = () => { if (a.paused) a.play().catch(() => {}); };
    window.addEventListener('pointerdown', go, { once: true });
    window.addEventListener('keydown', go, { once: true });
  });
}

export function stop(...names) { names.forEach((n) => { if (players[n]) players[n].pause(); }); }

/** Called on every footstep tick: keeps the walking loop alive while the thief moves. */
export function walk(sprint) {
  const a = get('walk');
  a.loop = true;
  // The supplied footstep recording is quieter than the other effects.
  // Normalize the source file and give it a modest extra boost while respecting mute.
  a.volume = Math.min(1, settings.level * 1.25);
  a.playbackRate = sprint ? 1.35 : 1;
  if (a.paused) a.play().catch(() => {});
  clearTimeout(walkTimer);
  walkTimer = setTimeout(() => a.pause(), 380);
}
