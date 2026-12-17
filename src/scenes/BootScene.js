import Phaser from 'phaser';
import { generateTextures } from '../systems/Art.js';
import thiefUrl from '../assets/thief.png';
import ghostUrl from '../assets/ghost.png';
import interiorUrl from '../assets/interior.png';
import windowUrl from '../assets/window.png';

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload() {
    this.load.spritesheet('thief', thiefUrl, { frameWidth: 80, frameHeight: 96 });
    this.load.image('ghostArt', ghostUrl);
    this.load.image('interior', interiorUrl);
    this.load.image('window', windowUrl);
  }
  create() {
    generateTextures(this); // the rest of the artwork is still drawn by code
    this.scene.start('Menu');
  }
}
