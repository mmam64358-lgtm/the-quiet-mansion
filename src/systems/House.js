// The CraftPix house furniture and its lighting, drawn over the same footprints (collisions unchanged).
import Phaser from 'phaser';
import { TILE } from '../config.js';

// regions of interior.png: [x, y, w, h]
const PARTS = { roundTable: [137, 146, 63, 54], potions: [100, 53, 26, 36], bed: [68, 16, 21, 37], shelf: [22, 101, 52, 54] };

// [kind, tileX, tileY, tilesW, tilesH] per floor, sitting on furniture that is already solid
const LAYOUT = [
  [['roundTable', 12, 11, 4, 2], ['potions', 25, 12, 3, 2], ['bed', 2, 4, 2, 2], ['shelf', 23, 9, 2, 1]],
  [['roundTable', 14, 12, 3, 2], ['potions', 15, 4, 2, 1], ['bed', 1, 10, 2, 3], ['bed', 28, 11, 2, 3], ['shelf', 25, 15, 3, 1]],
];

export function buildHouse(scene, floor, track) {
  const tex = scene.textures.get('interior');
  for (const [name, r] of Object.entries(PARTS)) if (!tex.has(name)) tex.add(name, 0, ...r);
  const lights = [];
  const glow = (x, y, color, size, alpha) => track(scene.add.image(x, y, 'glow').setTint(color)
    .setBlendMode(Phaser.BlendModes.ADD).setDepth(11).setScale(size / 256).setAlpha(alpha));
  const light = (x, y, r, color, alpha = 0.3) => { lights.push({ x, y, r, strength: 0.5 }); return glow(x, y, color, r * 1.6, alpha); };
  const lamp = (x, y) => { track(scene.add.image(x, y, 'lamp_on').setDepth(3)); light(x, y, 90, 0xffb55a); };

  for (const [kind, tx, ty, w, h] of LAYOUT[floor]) {
    const x = (tx + w / 2) * TILE, y = (ty + h / 2) * TILE;
    const img = track(scene.add.image(x, y, 'interior', kind).setDepth(2));
    if (kind === 'roundTable') {
      img.setDisplaySize(w * TILE, w * TILE * 0.82);
      const c = track(scene.add.graphics().setDepth(3));
      c.fillStyle(0xf0e1be, 1).fillRect(x - 18, y - 22, 6, 14);
      c.fillStyle(0xffa028, 1).fillCircle(x - 15, y - 26, 4);
      const flame = light(x - 15, y - 26, 110, 0xffa850, 0.4);
      scene.tweens.add({ targets: flame, alpha: 0.25, duration: 260, yoyo: true, repeat: -1 });
    } else if (kind === 'potions') {
      img.setDisplaySize(52, 72);
      light(x - 8, y - 14, 60, 0xff3344, 0.45);
      light(x + 12, y + 2, 60, 0x33ff77, 0.45);
    } else if (kind === 'bed') {
      img.setDisplaySize(w * TILE, h * TILE);
      lamp(x + (tx > 16 ? -1 : 1) * (w * TILE / 2 + 16), y - h * TILE / 4);
    } else {
      img.setDisplaySize(w * TILE, 58).setPosition(x, ty * TILE + 29);
      lamp((tx + w) * TILE + 16, ty * TILE + 20);
    }
  }
  // two moonlit windows on the north wall
  for (const x of [11.5 * TILE, 19.5 * TILE]) {
    track(scene.add.image(x, TILE / 2, 'window').setDisplaySize(34, 39).setDepth(2));
    light(x, TILE * 1.2, 75, 0x6ea0ff, 0.45);
    const beam = track(scene.add.graphics().setDepth(11).setBlendMode(Phaser.BlendModes.ADD));
    beam.fillStyle(0x5a86e0, 0.12).fillPoints([{ x: x - 15, y: TILE }, { x: x + 15, y: TILE }, { x: x + 62, y: TILE * 4 }, { x: x - 2, y: TILE * 4 }], true);
  }
  return lights;
}
