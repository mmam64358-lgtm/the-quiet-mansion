import { WIDTH, HEIGHT, LIGHT } from '../config.js';

const RAYS = 120;

/**
 * Darkness layer. A half-resolution canvas is filled with night, then each light source "cuts" a
 * visibility polygon out of it (so light does not leak through walls). Drawn entirely in code.
 */
export class Lighting {
  constructor(scene) {
    this.scene = scene;
    this.k = 0.5; // canvas is half-size, stretched back up (soft edges for free)
    if (scene.textures.exists('darkness')) scene.textures.remove('darkness');
    this.tex = scene.textures.createCanvas('darkness', WIDTH * this.k, HEIGHT * this.k);
    this.ctx = this.tex.getContext();
    this.image = scene.add.image(0, 0, 'darkness').setOrigin(0).setScale(1 / this.k).setDepth(10);
  }

  /** sources: [{x,y,r,strength?}] ; level is used for wall occlusion. */
  update(sources, level, ambient = LIGHT.ambient) {
    const { ctx, k } = this;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = `rgba(6,12,40,${ambient})`;
    ctx.fillRect(0, 0, WIDTH * k, HEIGHT * k);
    ctx.globalCompositeOperation = 'destination-out';
    for (const s of sources) {
      const strength = s.strength ?? 1;
      const cx = (s.ox ?? s.x) * k, cy = (s.oy ?? s.y) * k, r = s.r * k;
      const gr = ctx.createRadialGradient(cx, cy, r * 0.04, cx, cy, r);
      gr.addColorStop(0, `rgba(0,0,0,${strength})`);
      gr.addColorStop(0.5, `rgba(0,0,0,${strength * 0.62})`);
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gr;
      ctx.beginPath();
      for (let i = 0; i < RAYS; i++) {
        const a = (i / RAYS) * Math.PI * 2;
        const d = Math.min(s.r, level.rayDist(s.ox ?? s.x, s.oy ?? s.y, a, s.r) + 14); // +14: let light touch the face of walls/furniture
        const px = cx + Math.cos(a) * d * k, py = cy + Math.sin(a) * d * k;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    this.tex.refresh();
  }

  destroy() {
    this.image.destroy();
    if (this.scene.textures.exists('darkness')) this.scene.textures.remove('darkness');
  }
}
