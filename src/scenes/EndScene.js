import Phaser from 'phaser';
import { showUI, hideUI } from '../ui/UI.js';
import { stop } from '../systems/Samples.js';

export class EndScene extends Phaser.Scene {
  constructor() { super('End'); }

  init(data) { this.result = { time: data.time ?? 0, caught: data.caught ?? 0 }; }

  create() {
    const { time, caught } = this.result;
    showUI('victory', { menu: () => { stop('win'); hideUI(); this.scene.start('Menu'); } });
    const ss = Math.floor(time % 60).toString().padStart(2, '0');
    document.getElementById('runStats').textContent = `Time ${Math.floor(time / 60)}:${ss}   ·   Times caught ${caught}`;
  }
}
