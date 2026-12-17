import Phaser from 'phaser';
import { GhostBrain } from './GhostBrain.js';

const CONE_COLORS = { patrol: 0xffe27a, investigate: 0xffb347, search: 0xffb347, chase: 0xff4a3a };

/** Visual wrapper around GhostBrain: sprite, glow, vision cone and the suspicion meter. */
export class Ghost {
  constructor(scene, level, def) {
    this.scene = scene;
    this.level = level;
    this.brain = new GhostBrain(level, def);
    const b = this.brain;
    this.glow = scene.add.image(b.x, b.y, 'glow').setTint(0x66ccff).setBlendMode(Phaser.BlendModes.ADD).setDepth(11).setScale(0.9).setAlpha(0.4);
    this.sprite = scene.add.image(b.x, b.y, 'ghostArt').setDepth(12).setScale(0.45);
    this.cone = scene.add.graphics().setDepth(13).setBlendMode(Phaser.BlendModes.ADD);
    this.meter = scene.add.graphics().setDepth(14);
    this.bang = scene.add.text(b.x, b.y - 36, '!', { fontFamily: 'Georgia, serif', fontSize: '26px', color: '#ff5a4a', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5).setDepth(15).setVisible(false);
  }

  /** Called every frame. `plainSight` = true when the player could draw a straight line to the ghost. */
  sync(time, plainSight) {
    const b = this.brain;
    const bob = Math.sin(time * 0.004 + b.x * 0.01) * 2.5;
    const chase = b.state === 'chase';
    this.sprite.setPosition(b.x, b.y + bob).setFlipX(Math.cos(b.facing) < 0).setAlpha(plainSight ? 0.95 : 0.55);
    this.sprite.setTint(chase ? 0xff9a9a : 0xffffff);
    this.glow.setPosition(b.x, b.y + bob).setTint(chase ? 0xff5544 : 0x66ccff).setAlpha(plainSight ? 0.4 : 0.22);
    this.drawCone(chase ? 0xff4a3a : CONE_COLORS[b.state] ?? 0xffe27a);
    this.drawMeter();
  }

  drawCone(color) {
    const b = this.brain, g = this.cone;
    g.clear();
    const n = 40, half = b.halfAngle, range = b.range;
    const hits = [];
    for (let i = 0; i <= n; i++) {
      const a = b.facing - half + (2 * half * i) / n;
      hits.push({ a, d: this.level.rayDist(b.x, b.y, a, range) });
    }
    const layers = [[1, 0.1], [0.66, 0.09], [0.33, 0.11]];
    for (const [f, alpha] of layers) {
      g.fillStyle(color, alpha);
      g.fillPoints([{ x: b.x, y: b.y }, ...hits.map((h) => ({ x: b.x + Math.cos(h.a) * h.d * f, y: b.y + Math.sin(h.a) * h.d * f }))], true);
    }
    g.lineStyle(2, color, 0.3);
    g.lineBetween(b.x, b.y, b.x + Math.cos(hits[0].a) * hits[0].d, b.y + Math.sin(hits[0].a) * hits[0].d);
    g.lineBetween(b.x, b.y, b.x + Math.cos(hits[n].a) * hits[n].d, b.y + Math.sin(hits[n].a) * hits[n].d);
  }

  drawMeter() {
    const b = this.brain, g = this.meter;
    g.clear();
    const chase = b.state === 'chase';
    this.bang.setVisible(chase).setPosition(b.x, b.y - 34);
    if (!chase && b.suspicion > 0.03) {
      const w = 34;
      g.fillStyle(0x000000, 0.65); g.fillRect(b.x - w / 2 - 1, b.y - 34, w + 2, 8);
      g.fillStyle(b.suspicion > 0.6 ? 0xff5a4a : 0xffc25a, 1); g.fillRect(b.x - w / 2, b.y - 33, w * b.suspicion, 6);
    }
  }

  destroy() {
    [this.glow, this.sprite, this.cone, this.meter, this.bang].forEach((o) => o.destroy());
  }
}
