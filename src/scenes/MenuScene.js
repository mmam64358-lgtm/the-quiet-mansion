import Phaser from 'phaser';
import { showUI, hideUI } from '../ui/UI.js';
import { playOnce, stop } from '../systems/Samples.js';

export class MenuScene extends Phaser.Scene {
  constructor() { super('Menu'); }

  create() {
    playOnce('start');
    const go = (resume) => () => { stop('start'); hideUI(); this.scene.start('Game', { resume }); };
    showUI('menu', { newGame: go(false), resume: this.registry.get('save') ? go(true) : null });
  }
}
