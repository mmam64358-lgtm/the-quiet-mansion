/** Game audio routing for the supplied sound effects. */
import { play, walk, settings } from './Samples.js';

export class AudioFX {
  constructor(scene) {
    this.ctx = scene.sound && scene.sound.context ? scene.sound.context : null;
    this.muted = settings.level === 0;
    this.ambientNodes = null;
    this.alarmNodes = null;
    if (this.ctx) {
      this.master = this.ctx.createGain();
      this.master.gain.value = settings.level;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
  }

  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); }
  toggleMute() { this.muted = !this.muted; settings.setMuted(this.muted); if (this.master) this.master.gain.value = settings.level; return this.muted; }

  tone({ freq = 440, type = 'sine', dur = 0.2, vol = 0.1, slide = 0, delay = 0, attack = 0.005 }) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  noise({ dur = 0.2, vol = 0.1, freq = 1000, q = 1, type = 'bandpass', delay = 0 }) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master);
    s.start(t); s.stop(t + dur + 0.05);
  }

  step(sprint) { walk(sprint); }
  click() { this.tone({ freq: 190, type: 'square', dur: 0.06, vol: 0.05 }); this.noise({ dur: 0.04, vol: 0.05, freq: 3000, q: 2 }); }
  stairs() { for (let i = 0; i < 5; i++) this.noise({ dur: 0.07, vol: 0.05, freq: 250, q: 0.8, type: 'lowpass', delay: i * 0.09 }); }
  clatter() {
    this.noise({ dur: 0.5, vol: 0.28, freq: 2400, q: 0.6 });
    this.noise({ dur: 0.25, vol: 0.2, freq: 5200, q: 1.5, delay: 0.04 });
    [1760, 2349, 1397, 2093].forEach((f, i) => this.tone({ freq: f, type: 'triangle', dur: 0.25, vol: 0.06, delay: 0.05 + i * 0.07 }));
  }
  spotted() { play('spotted'); }
  caught() { play('lose'); }
  pickup() { [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone({ freq: f, type: 'triangle', dur: 0.6, vol: 0.09, delay: i * 0.09 })); }
  win() { play('win'); }

  startAmbient() {
    if (!this.ctx || this.ambientNodes) return;
    const c = this.ctx;
    const g = c.createGain(); g.gain.value = 0.05; g.connect(this.master);
    const a = c.createOscillator(); a.type = 'sine'; a.frequency.value = 55;
    const b = c.createOscillator(); b.type = 'sine'; b.frequency.value = 82.6;
    const lfo = c.createOscillator(); lfo.frequency.value = 0.12;
    const lg = c.createGain(); lg.gain.value = 0.025;
    lfo.connect(lg); lg.connect(g.gain);
    a.connect(g); b.connect(g);
    a.start(); b.start(); lfo.start();
    this.ambientNodes = [a, b, lfo, g];
  }

  startAlarm() {
    if (!this.ctx || this.alarmNodes) return;
    const c = this.ctx;
    const g = c.createGain(); g.gain.value = 0.035; g.connect(this.master);
    const o = c.createOscillator(); o.type = 'square'; o.frequency.value = 520;
    const lfo = c.createOscillator(); lfo.frequency.value = 1.5;
    const lg = c.createGain(); lg.gain.value = 150;
    lfo.connect(lg); lg.connect(o.frequency);
    o.connect(g); o.start(); lfo.start();
    this.alarmNodes = [o, lfo, g];
  }

  stopAlarm() {
    if (!this.alarmNodes) return;
    this.alarmNodes.slice(0, 2).forEach((n) => { try { n.stop(); } catch (e) { /* already stopped */ } });
    this.alarmNodes[2].disconnect();
    this.alarmNodes = null;
  }

  stopAll() {
    this.stopAlarm();
    if (this.ambientNodes) {
      this.ambientNodes.slice(0, 3).forEach((n) => { try { n.stop(); } catch (e) { /* already stopped */ } });
      this.ambientNodes[3].disconnect();
      this.ambientNodes = null;
    }
  }
}
