import Phaser from 'phaser';
import { TILE, WIDTH, HEIGHT, PLAYER, GHOST, LIGHT } from '../config.js';
import { FLOORS } from '../levels/floors.js';
import { Level } from '../systems/Level.js';
import { Lighting } from '../systems/Lighting.js';
import { AudioFX } from '../systems/AudioFX.js';
import { bakeFloor } from '../systems/Art.js';
import { buildHouse } from '../systems/House.js';
import { stop } from '../systems/Samples.js';
import { showUI, hideUI } from '../ui/UI.js';
import { initTouchControls, setTouchGameActive, setTouchPaused, setTouchMuted, setTouchNearby, getTouchInput, isTouchVisible } from '../ui/TouchControls.js';
import { Ghost } from '../entities/Ghost.js';

const FONT = 'Georgia, "Times New Roman", serif';
const JustDown = Phaser.Input.Keyboard.JustDown;

const INTERACT = {
  lamp: { range: 48, label: 'Switch lamp' },
  wardrobe: { range: 54, label: 'Hide in wardrobe' },
  vase: { range: 52, label: 'Smash the vase' },
  relic: { range: 60, label: 'Take the Moonheart Crystal' },
};
const FIRST_HINT = {
  lamp: 'Darkness hides you, but a light switching on draws the ghost\'s eye.',
  wardrobe: 'Wardrobes block sight. Press E to hide inside, E again to come out.',
  vase: 'Noise means nothing to a ghost that cannot hear. Try it.',
};

const STATUS = {
  HIDDEN: ['HIDDEN', 0x7ee8ff],
  SHADOW: ['IN SHADOW', 0x6fe39a],
  LIT: ['IN THE LIGHT', 0xffc25a],
  NOTICED: ['BEING NOTICED', 0xff9a3c],
  HUNTED: ['HUNTED!', 0xff4a3a],
};

export class GameScene extends Phaser.Scene {
  constructor() { super('Game'); }

  create(data) {
    this.levels = FLOORS.map((d) => new Level(d));
    this.audio = new AudioFX(this);
    this.audio.resume();
    this.audio.startAmbient();
    this.keys = this.input.keyboard.addKeys({
      up: 'W', down: 'S', left: 'A', right: 'D', up2: 'UP', down2: 'DOWN', left2: 'LEFT', right2: 'RIGHT',
      sprint: 'SHIFT', act: 'E', mute: 'M', pause: 'ESC', restart: 'R', quit: 'Q',
    });

    this.run = { floor: 0, relic: false, alarm: false, caught: 0, time: 0 };
    this.mode = 'play'; // play | caught | transition | paused | won
    this.seenHints = new Set();
    this.layer = [];
    this.ghosts = [];
    this.lampViews = [];
    this.nearby = null;
    this.stairCooldown = 0;
    this.stepTimer = 0;
    this.toastT = 0;
    this.exitWarnT = 0;

    this.lighting = new Lighting(this);
    this.pl = { x: 0, y: 0, facing: 0, hidden: false, prev: null };
    this.plSprite = this.add.sprite(0, 0, 'thief').setDepth(6).setScale(0.55).setOrigin(0.5, 0.68);

    this.buildHud();
    initTouchControls({
      onInteract: () => { if (this.mode === 'play') this.interact(); },
      onPause: () => { if (this.mode === 'play' || this.mode === 'paused') this.togglePause(); },
      onMute: () => {
        const m = this.audio.toggleMute();
        setTouchMuted(m);
        this.toast(m ? 'Sound off' : 'Sound on', 1200);
      },
      onRestart: () => {
        if (this.mode === 'paused') {
          this.mode = 'play';
          setTouchPaused(false);
        }
        this.respawn(false);
      },
      onQuit: () => {
        setTouchPaused(false);
        setTouchGameActive(false);
        this.saveRun();
        this.scene.start('Menu');
      },
      onVisibilityChange: (touchActive) => {
        if (this.controls) this.controls.setVisible(!touchActive);
      },
    });
    setTouchMuted(this.audio.muted);
    setTouchGameActive(true);
    if (this.controls) this.controls.setVisible(!isTouchVisible());

    const start = this.levels[0].tileCenter(...this.levels[0].def.start);
    this.checkpoint = { floor: 0, x: start.x, y: start.y };
    const save = data && data.resume ? this.registry.get('save') : null;
    if (save) {
      this.levels = save.levels; this.run = save.run; this.checkpoint = save.checkpoint;
      this.loadFloor(save.checkpoint.floor, save.checkpoint.x, save.checkpoint.y);
      if (this.run.alarm) this.audio.startAlarm();
    } else {
      this.registry.remove('save');
      this.loadFloor(0, start.x, start.y);
    }
    this.events.once('shutdown', () => {
      setTouchGameActive(false);
      stop('walk', 'spotted', 'lose');
      this.audio.stopAll();
      this.lighting.destroy();
    });
    this.cameras.main.fadeIn(500, 0, 0, 0);
  }

  // ───────────────────────── building a floor ─────────────────────────
  track(o) { this.layer.push(o); return o; }

  loadFloor(idx, px, py) {
    this.layer.forEach((o) => o.destroy());
    this.layer = [];
    this.ghosts.forEach((g) => g.destroy());
    this.lampViews = [];
    this.exitLabel = null; // destroyed with the layer; only floor 0 has a front door
    this.run.floor = idx;
    const level = (this.level = this.levels[idx]);
    level.exitOpen = this.run.relic;

    const key = `bg_f${idx}`;
    bakeFloor(this, level, key);
    this.track(this.add.image(0, 0, key).setOrigin(0).setDepth(0));

    this.houseLights = buildHouse(this, idx, (o) => this.track(o));

    for (const o of level.objects) {
      const c = level.center(o);
      if (o.t === 'lamp') {
        const glow = this.track(this.add.image(c.x, c.y, 'glow').setTint(0xffb55a).setBlendMode(Phaser.BlendModes.ADD).setDepth(4).setScale((LIGHT.lampRadius * 1.7) / 256));
        const sprite = this.track(this.add.image(c.x, c.y, o.on ? 'lamp_on' : 'lamp_off').setDepth(3));
        this.lampViews.push({ o, sprite, glow });
        this.setLampVisual(this.lampViews[this.lampViews.length - 1]);
      } else if (o.t === 'vase') {
        o.view = this.track(this.add.image(c.x, c.y, o.broken ? 'vase_broken' : 'vase').setDepth(3));
      } else if (o.t === 'fireplace') {
        const gl = this.track(this.add.image(c.x, c.y + 18, 'glow').setTint(0xff7a2a).setBlendMode(Phaser.BlendModes.ADD).setDepth(4).setScale(2.6).setAlpha(0.3));
        this.tweens.add({ targets: gl, alpha: 0.18, duration: 380, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        for (let i = 0; i < 3; i++) {
          const f = this.track(this.add.image(c.x - 18 + i * 18, c.y + 8, 'flame').setBlendMode(Phaser.BlendModes.ADD).setDepth(4).setScale(0.8));
          this.tweens.add({ targets: f, scaleY: 1.1 + i * 0.1, scaleX: 0.7, alpha: 0.75, duration: 220 + i * 70, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        }
      } else if (o.t === 'relic' && !this.run.relic) {
        o.glow = this.track(this.add.image(c.x, c.y, 'glow').setTint(0x7ee8ff).setBlendMode(Phaser.BlendModes.ADD).setDepth(4).setScale(2.4).setAlpha(0.55));
        o.view = this.track(this.add.image(c.x, c.y - 4, 'crystal').setDepth(5).setScale(0.8));
        this.tweens.add({ targets: o.view, y: c.y - 11, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.tweens.add({ targets: o.glow, alpha: 0.3, duration: 900, yoyo: true, repeat: -1 });
      } else if (o.t === 'stairs') {
        this.track(this.add.text(c.x, c.y + (o.dir === 'up' ? 24 : 24), o.dir === 'up' ? 'STAIRS UP' : 'STAIRS DOWN', { fontFamily: FONT, fontSize: '11px', color: '#e6dcff' }).setOrigin(0.5).setDepth(3).setAlpha(0.85));
      }
    }
    if (level.exitRect) {
      const r = level.exitRect;
      this.exitLabel = this.track(this.add.text(r.x + TILE + 6, r.y + r.h / 2, '', { fontFamily: FONT, fontSize: '15px', color: '#bcd2ff', stroke: '#000', strokeThickness: 3 }).setOrigin(0, 0.5).setDepth(3));
      this.updateExitLabel();
    }

    this.ghosts = level.def.ghosts.map((d) => new Ghost(this, level, d));
    this.pl.x = px; this.pl.y = py; this.pl.hidden = false; this.pl.prev = null;
    this.plSprite.setVisible(true).setPosition(px, py);
    this.stairCooldown = 0.9;
    this.updateHud();
  }

  setLampVisual(v) {
    const on = v.o.on;
    v.sprite.setTexture(on ? 'lamp_on' : 'lamp_off');
    v.glow.setAlpha(on ? 0.26 : 0);
  }

  updateExitLabel() {
    if (!this.exitLabel) return;
    this.exitLabel.setText(this.run.relic ? 'FRONT DOOR: RUN!' : 'FRONT DOOR (sealed)').setColor(this.run.relic ? '#9dffb0' : '#bcd2ff');
  }

  // ───────────────────────── HUD ─────────────────────────
  buildHud() {
    const style = (size, color = '#f1ecff') => ({ fontFamily: FONT, fontSize: `${size}px`, color, stroke: '#05030a', strokeThickness: 4 });
    this.hud = this.add.container(0, 0).setDepth(30);
    this.floorText = this.add.text(18, 12, '', style(20, '#ffc25a'));
    this.objText = this.add.text(18, 40, '', style(16, '#d8d0ee'));
    this.statusText = this.add.text(WIDTH - 18, 12, '', style(22)).setOrigin(1, 0);
    this.statusDot = this.add.graphics();
    this.timeText = this.add.text(WIDTH - 18, 44, '', style(15, '#9a90bd')).setOrigin(1, 0);
    this.relicIcon = this.add.image(WIDTH - 30, 90, 'crystal').setScale(0.7).setVisible(false);
    this.controls = this.add.text(18, HEIGHT - 26, 'WASD move · Shift sprint · E interact · R restart from checkpoint · M mute · Esc pause', style(13, '#8a80ad'));
    this.toastText = this.add.text(WIDTH / 2, HEIGHT - 70, '', { ...style(24), align: 'center', wordWrap: { width: 980 } }).setOrigin(0.5).setAlpha(0);
    this.promptText = this.add.text(0, 0, '', style(16, '#fff3c4')).setOrigin(0.5).setAlpha(0).setDepth(20);
    this.hud.add([this.floorText, this.objText, this.statusDot, this.statusText, this.timeText, this.relicIcon, this.controls, this.toastText]);
    this.alarmOverlay = this.add.rectangle(0, 0, WIDTH, HEIGHT, 0xff0000, 0).setOrigin(0).setDepth(14);
    this.centerText = this.add.text(WIDTH / 2, HEIGHT / 2, '', { ...style(60), align: 'center' }).setOrigin(0.5).setDepth(40).setAlpha(0);
    this.subText = this.add.text(WIDTH / 2, HEIGHT / 2 + 56, '', { ...style(22, '#d8d0ee'), align: 'center' }).setOrigin(0.5).setDepth(40).setAlpha(0);
  }

  toast(text, ms = 4200) {
    this.toastText.setText(text).setAlpha(1);
    this.toastT = ms / 1000;
  }

  updateHud() {
    this.floorText.setText(this.level.name);
    this.objText.setText(this.run.relic
      ? 'Escape! Take the stairs down and reach the front door.'
      : 'Find the Moonheart Crystal in the Relic Chamber (upper floor).');
    this.relicIcon.setVisible(this.run.relic);
  }

  // ───────────────────────── light helpers ─────────────────────────
  collectLights() {
    const L = this.level, out = [];
    for (const o of L.objects) {
      const c = L.center(o);
      if (o.t === 'lamp' && (o.on || this.run.alarm)) out.push({ x: c.x, y: c.y, r: LIGHT.lampRadius, fl: 0.025 });
      else if (o.t === 'fireplace') out.push({ x: c.x, y: c.y, ox: c.x, oy: c.y + TILE, r: LIGHT.fireRadius, fl: 0.06 });
      else if (o.t === 'relic' && !this.run.relic) out.push({ x: c.x, y: c.y, r: LIGHT.relicRadius, fl: 0.04 });
      else if (o.t === 'stairs') out.push({ x: c.x, y: c.y + TILE, r: LIGHT.doorRadius * 0.8, strength: 0.75 });
    }
    if (L.exitRect) out.push({ x: TILE * 1.2, y: L.exitRect.y + TILE, r: LIGHT.doorRadius, strength: 0.8 });
    return out;
  }

  isLit(x, y) {
    for (const s of this.lights) {
      const ox = s.ox ?? s.x, oy = s.oy ?? s.y;
      if (Math.hypot(x - ox, y - oy) < s.r * 0.92 && this.level.los(ox, oy, x, y)) return true;
    }
    return false;
  }

  // ───────────────────────── main loop ─────────────────────────
  update(time, delta) {
    const dt = Math.min(delta, 50) / 1000;
    if (JustDown(this.keys.mute)) {
      const m = this.audio.toggleMute();
      setTouchMuted(m);
      this.toast(m ? 'Sound off' : 'Sound on', 1200);
    }
    if (JustDown(this.keys.pause) && (this.mode === 'play' || this.mode === 'paused')) this.togglePause();
    if (this.mode === 'paused' && JustDown(this.keys.quit)) {
      setTouchPaused(false);
      setTouchGameActive(false);
      this.saveRun();
      this.scene.start('Menu');
      return;
    }

    this.lights = this.collectLights();
    if (this.mode === 'play') this.playUpdate(dt);
    this.renderFrame(time, dt);
  }

  playUpdate(dt) {
    const pl = this.pl, level = this.level, k = this.keys;
    this.run.time += dt;
    this.stairCooldown = Math.max(0, this.stairCooldown - dt);
    this.exitWarnT = Math.max(0, this.exitWarnT - dt);

    if (JustDown(k.restart)) { this.respawn(false); return; }

    // movement (sound is free: sprinting does not matter to a ghost that cannot hear)
    const touch = getTouchInput();
    if (!pl.hidden) {
      let dx = (k.right.isDown || k.right2.isDown ? 1 : 0) - (k.left.isDown || k.left2.isDown ? 1 : 0);
      let dy = (k.down.isDown || k.down2.isDown ? 1 : 0) - (k.up.isDown || k.up2.isDown ? 1 : 0);
      if (!dx && !dy && (touch.dx || touch.dy)) {
        dx = touch.dx;
        dy = touch.dy;
      }
      if (dx || dy) {
        const len = Math.hypot(dx, dy); dx /= len; dy /= len;
        const sprint = k.sprint.isDown || touch.sprint;
        const sp = (sprint ? PLAYER.sprintSpeed : PLAYER.walkSpeed) * dt;
        if (!level.circleHits(pl.x + dx * sp, pl.y, PLAYER.radius)) pl.x += dx * sp;
        if (!level.circleHits(pl.x, pl.y + dy * sp, PLAYER.radius)) pl.y += dy * sp;
        const target = Math.atan2(dy, dx);
        let d = target - pl.facing;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        pl.facing += d * Math.min(1, dt * 14);
        this.stepTimer -= dt;
        if (this.stepTimer <= 0) { this.audio.step(sprint); this.stepTimer = sprint ? 0.2 : 0.3; }
      }
    }

    // interaction
    this.findNearby();
    if (JustDown(k.act)) this.interact();

    // hints triggered by position
    const tx = Math.floor(pl.x / TILE), ty = Math.floor(pl.y / TILE);
    for (const h of level.def.hints || []) {
      const id = `${level.index}:${h.id}`;
      if (this.seenHints.has(id)) continue;
      const [x1, y1, x2, y2] = h.rect;
      if (tx >= x1 && tx <= x2 && ty >= y1 && ty <= y2) { this.seenHints.add(id); this.toast(h.text, h.ms || 4500); }
    }

    // ghosts
    const world = { px: pl.x, py: pl.y, hidden: pl.hidden, alarm: this.run.alarm, isLit: (x, y) => this.isLit(x, y) };
    for (const g of this.ghosts) {
      g.brain.update(dt, world);
      if (g.brain.justSpotted) { g.brain.justSpotted = false; this.audio.spotted(); }
    }
    for (const g of this.ghosts) {
      if (!pl.hidden && Math.hypot(g.brain.x - pl.x, g.brain.y - pl.y) < GHOST.catchDistance) { this.onCaught(); return; }
    }

    // stairs
    const st = level.stairs;
    if (st && this.stairCooldown <= 0 && !pl.hidden) {
      if (pl.x > st.x * TILE && pl.x < (st.x + st.w) * TILE && pl.y > st.y * TILE && pl.y < (st.y + st.h) * TILE) { this.goStairs(st.to); return; }
    }
    // front door
    const ex = level.exitRect;
    if (ex && pl.x < TILE * 1.1 && pl.y > ex.y && pl.y < ex.y + ex.h) {
      if (this.run.relic) { this.win(); return; }
    }
    if (ex && !this.run.relic && pl.x < TILE * 2.2 && pl.y > ex.y - TILE && pl.y < ex.y + ex.h + TILE && this.exitWarnT <= 0) {
      this.toast('The door is sealed by magic. You will not leave empty-handed: find the crystal upstairs.', 3600);
      this.exitWarnT = 6;
    }
  }

  // ───────────────────────── interaction ─────────────────────────
  findNearby() {
    const pl = this.pl, L = this.level;
    if (pl.hidden) {
      this.nearby = { type: 'leave' };
      setTouchNearby(this.nearby);
      return;
    }
    let best = null, bestD = Infinity;
    for (const o of L.objects) {
      const cfg = INTERACT[o.t];
      if (!cfg) continue;
      if ((o.t === 'vase' && o.broken) || (o.t === 'relic' && this.run.relic)) continue;
      const c = L.center(o);
      const d = Math.hypot(c.x - pl.x, c.y - pl.y);
      if (d < cfg.range && d < bestD) { best = { type: o.t, o, c }; bestD = d; }
    }
    if (best && !this.seenHints.has(`hint:${best.type}`) && FIRST_HINT[best.type]) {
      this.seenHints.add(`hint:${best.type}`);
      const hint = best.type === 'wardrobe' && isTouchVisible()
        ? 'Wardrobes block sight. Tap Interact to hide inside, and again to come out.'
        : FIRST_HINT[best.type];
      this.toast(hint, 4800);
    }
    this.nearby = best;
    setTouchNearby(best);
  }

  interact() {
    const n = this.nearby;
    if (!n) return;
    if (n.type === 'leave') return this.unhide();
    if (n.type === 'lamp') return this.toggleLamp(n.o, n.c);
    if (n.type === 'wardrobe') return this.hide(n.c);
    if (n.type === 'vase') return this.smashVase(n.o, n.c);
    if (n.type === 'relic') return this.takeRelic(n.o);
  }

  toggleLamp(o, c) {
    o.on = !o.on;
    const v = this.lampViews.find((q) => q.o === o);
    if (v) this.setLampVisual(v);
    this.audio.click();
    for (const g of this.ghosts) g.brain.noticeLight(c.x, c.y); // light is the only thing a ghost reacts to
  }

  hide(c) {
    if (this.ghosts.some((g) => g.brain.state === 'chase' && g.brain.sees)) { this.toast('It is watching you. You cannot hide now!', 1800); return; }
    this.pl.prev = { x: this.pl.x, y: this.pl.y };
    this.pl.x = c.x; this.pl.y = c.y; this.pl.hidden = true;
    this.plSprite.setVisible(false);
    this.audio.click();
  }

  unhide() {
    const p = this.pl.prev || { x: this.pl.x, y: this.pl.y + TILE };
    this.pl.x = p.x; this.pl.y = p.y; this.pl.hidden = false;
    this.plSprite.setVisible(true);
    this.audio.click();
  }

  smashVase(o, c) {
    o.broken = true;
    this.level.rebuild();
    if (o.view) o.view.setTexture('vase_broken');
    this.audio.clatter();
    for (let i = 0; i < 3; i++) {
      const ring = this.add.circle(c.x, c.y, 8).setStrokeStyle(2, 0xffffff, 0.8).setDepth(16);
      this.tweens.add({ targets: ring, scale: 9, alpha: 0, duration: 900, delay: i * 180, onComplete: () => ring.destroy() });
    }
    const label = this.add.text(c.x, c.y - 30, 'CRASH!', { fontFamily: FONT, fontSize: '22px', color: '#fff', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5).setDepth(16);
    this.tweens.add({ targets: label, y: c.y - 56, alpha: 0, duration: 1400, onComplete: () => label.destroy() });
    this.toast('CRASH! ...and the ghost did not even flinch. Noise is safe. Light and sight are not.', 5200);
  }

  takeRelic(o) {
    this.run.relic = true;
    this.run.alarm = true;
    this.levels[0].exitOpen = true;
    if (o.view) o.view.destroy();
    if (o.glow) o.glow.destroy();
    for (const L of this.levels) for (const q of L.objects) if (q.t === 'lamp') q.on = true;
    this.lampViews.forEach((v) => this.setLampVisual(v));
    this.audio.pickup();
    this.audio.startAlarm();
    this.cameras.main.shake(500, 0.006);
    this.toast('THE MANSION AWAKENS! The ghosts are faster and see farther. Run for the front door!', 6000);
    const r = this.level.center(o);
    this.checkpoint = { floor: 1, x: r.x, y: r.y + TILE * 1.3 };
    this.updateHud();
    this.updateExitLabel();
  }

  goStairs(to) {
    this.mode = 'transition';
    this.audio.stairs();
    this.cameras.main.fadeOut(280, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      const a = this.levels[to].tileCenter(...this.levels[to].def.arrive);
      this.checkpoint = { floor: to, x: a.x, y: a.y };
      this.loadFloor(to, a.x, a.y);
      this.updateExitLabel();
      this.cameras.main.fadeIn(280, 0, 0, 0);
      this.mode = 'play';
      if (to === 0 && this.run.relic) this.toast('Down the stairs, across the hall, out the front door. Do not stop!', 4500);
    });
  }

  // ───────────────────────── endings ─────────────────────────
  onCaught() {
    this.mode = 'caught';
    setTouchGameActive(false);
    this.run.caught++;
    this.audio.caught();
    this.cameras.main.shake(300, 0.01);
    const flash = this.add.rectangle(0, 0, WIDTH, HEIGHT, 0xcfeaff, 0.9).setOrigin(0).setDepth(39);
    this.tweens.add({ targets: flash, alpha: 0, duration: 700, onComplete: () => flash.destroy() });
    this.centerText.setText('CAUGHT').setColor('#9fd8ff').setAlpha(1);
    this.subText.setText('A cold hand closes around yours. Back to your last checkpoint.').setAlpha(1);
    this.time.delayedCall(900, () => {
      this.centerText.setAlpha(0); this.subText.setAlpha(0);
      showUI('defeat', {
        retry: () => { hideUI(); stop('lose'); setTouchGameActive(true); this.respawn(true); },
        menu: () => { hideUI(); this.saveRun(); this.scene.start('Menu'); },
      });
    });
  }

  saveRun() {
    this.registry.set('save', { levels: this.levels, run: this.run, checkpoint: this.checkpoint });
  }

  respawn(fromCatch) {
    this.mode = 'transition';
    this.cameras.main.fadeOut(250, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.centerText.setAlpha(0); this.subText.setAlpha(0);
      this.loadFloor(this.checkpoint.floor, this.checkpoint.x, this.checkpoint.y);
      this.updateExitLabel();
      this.cameras.main.fadeIn(300, 0, 0, 0);
      this.mode = 'play';
      if (fromCatch) this.toast('Try again. Watch the cones, use the shadows.', 2600);
    });
  }

  win() {
    this.mode = 'won';
    setTouchGameActive(false);
    this.audio.win();
    this.audio.stopAlarm();
    this.cameras.main.fadeOut(1000, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('End', { time: this.run.time, caught: this.run.caught }));
  }

  togglePause() {
    if (this.mode === 'paused') {
      this.mode = 'play';
      setTouchPaused(false);
      this.centerText.setAlpha(0); this.subText.setAlpha(0);
    } else {
      this.mode = 'paused';
      setTouchPaused(true);
      this.centerText.setAlpha(0); this.subText.setAlpha(0);
    }
  }

  // ───────────────────────── drawing ─────────────────────────
  renderFrame(time, dt) {
    const pl = this.pl;
    const moving = this.mode === 'play' && this.lastPos && Math.hypot(pl.x - this.lastPos.x, pl.y - this.lastPos.y) > 0.3;
    this.lastPos = { x: pl.x, y: pl.y };
    const row = !moving ? 0 : (this.keys.sprint.isDown || getTouchInput().sprint) ? 2 : 1;
    const side = Math.cos(pl.facing);
    if (Math.abs(side) > 0.2) this.plSprite.setFlipX(side < 0);
    this.plSprite.setFrame(row * 5 + (Math.floor(time / (row === 2 ? 80 : 130)) % 5));
    this.plSprite.setPosition(pl.x, pl.y).setVisible(!pl.hidden);

    const sources = this.lights.map((s) => ({ ...s, r: s.r * (1 + (s.fl || 0) * Math.sin(time * 0.009 + s.x)) }));
    if (!pl.hidden) sources.push({ x: pl.x, y: pl.y, r: LIGHT.playerGlow, strength: 0.7 });
    this.lighting.update(sources.concat(this.houseLights), this.level); // decorative only: isLit() is unchanged

    for (const g of this.ghosts) g.sync(time, this.level.los(g.brain.x, g.brain.y, pl.x, pl.y));

    // alarm pulse
    this.alarmOverlay.setAlpha(this.run.alarm ? 0.035 + 0.07 * (0.5 + 0.5 * Math.sin(time * 0.008)) : 0);

    // status
    let st = STATUS.SHADOW;
    if (pl.hidden) st = STATUS.HIDDEN;
    else if (this.ghosts.some((g) => g.brain.state === 'chase')) st = STATUS.HUNTED;
    else if (this.ghosts.some((g) => g.brain.suspicion > 0.05)) st = STATUS.NOTICED;
    else if (this.lights && this.isLit(pl.x, pl.y)) st = STATUS.LIT;
    this.statusText.setText(st[0]).setColor('#' + st[1].toString(16).padStart(6, '0'));
    this.statusDot.clear().fillStyle(st[1], 1).fillCircle(WIDTH - 18 - this.statusText.width - 16, 26, 7);
    const t = this.run.time;
    this.timeText.setText(`${Math.floor(t / 60)}:${Math.floor(t % 60).toString().padStart(2, '0')}   caught ${this.run.caught}`);

    // prompt
    const n = this.nearby;
    if (this.mode === 'play' && n) {
      const label = n.type === 'leave' ? 'Leave wardrobe' : INTERACT[n.type].label;
      const prefix = isTouchVisible() ? '' : '[E] ';
      this.promptText.setText(`${prefix}${label}`).setPosition(pl.x, pl.y - 34).setAlpha(1);
    } else this.promptText.setAlpha(0);

    // toast fade
    if (this.toastT > 0) {
      this.toastT -= dt;
      this.toastText.setAlpha(Math.min(1, this.toastT * 1.5));
    }
  }
}
