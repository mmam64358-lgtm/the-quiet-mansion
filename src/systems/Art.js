import { TILE, COLS, ROWS, WIDTH, HEIGHT } from '../config.js';

/*
 * Artwork drawn by code (Phaser Graphics + Canvas gradients). Image assets live in src/assets.
 */

export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Lighten (a>0) or darken (a<0) a 0xRRGGBB colour. */
export function shade(c, a) {
  const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
  const f = (v) => Math.max(0, Math.min(255, Math.round(a >= 0 ? v + (255 - v) * a : v * (1 + a))));
  return (f(r) << 16) | (f(g) << 8) | f(b);
}

function makeTexture(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return;
  const g = scene.make.graphics({ x: 0, y: 0, add: false });
  draw(g);
  g.generateTexture(key, w, h);
  g.destroy();
}

/** Small reusable sprites: thief, ghost, lamp, vase, crystal, flame, soft glow. */
export function generateTextures(scene) {
  // Thief (faces right)
  makeTexture(scene, 'player', 32, 32, (g) => {
    g.fillStyle(0x1a1330, 1); g.fillTriangle(2, 16, 15, 5, 15, 27);
    g.fillStyle(0x3a2d6b, 1); g.fillEllipse(15, 16, 22, 18);
    g.fillStyle(0x4f3f94, 1); g.fillEllipse(13, 13, 14, 7);
    g.fillStyle(0xc0392b, 1); g.fillEllipse(20, 16, 6, 13);
    g.fillStyle(0x15102a, 1); g.fillCircle(22, 16, 7);
    g.fillStyle(0xe2b894, 1); g.fillCircle(25.5, 16, 3.2);
    g.fillStyle(0xffffff, 1); g.fillCircle(26.3, 14.9, 0.9); g.fillCircle(26.3, 17.1, 0.9);
  });

  // Ghost (faces right)
  makeTexture(scene, 'ghost', 64, 64, (g) => {
    g.fillStyle(0xbfe6ff, 0.5);
    g.fillPoints([{ x: 34, y: 14 }, { x: 14, y: 17 }, { x: 4, y: 24 }, { x: 14, y: 28 }, { x: 3, y: 34 }, { x: 14, y: 38 }, { x: 6, y: 46 }, { x: 34, y: 50 }], true);
    g.fillStyle(0xe8f6ff, 0.88); g.fillCircle(36, 32, 17);
    g.fillStyle(0xffffff, 0.55); g.fillCircle(31, 25, 8);
    g.fillStyle(0x0a1530, 1); g.fillEllipse(45, 25.5, 5, 8); g.fillEllipse(45, 38.5, 5, 8);
    g.fillStyle(0x0a1530, 0.8); g.fillEllipse(50, 32, 3, 6);
  });

  // Soft radial glow (canvas gradient)
  if (!scene.textures.exists('glow')) {
    const t = scene.textures.createCanvas('glow', 256, 256);
    const c = t.getContext();
    const gr = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.4, 'rgba(255,255,255,0.45)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gr; c.fillRect(0, 0, 256, 256);
    t.refresh();
  }

  const lamp = (on) => (g) => {
    g.fillStyle(0x000000, 0.35); g.fillCircle(21, 22, 10);
    g.fillStyle(0x2c2118, 1); g.fillCircle(20, 20, 10);
    g.fillStyle(on ? 0x5c4524 : 0x3a3028, 1); g.fillCircle(20, 20, 8);
    g.fillStyle(on ? 0xffd36b : 0x4a4038, 1); g.fillCircle(20, 20, 5.5);
    if (on) { g.fillStyle(0xfff3c4, 1); g.fillCircle(19, 19, 2.6); }
  };
  makeTexture(scene, 'lamp_on', 40, 40, lamp(true));
  makeTexture(scene, 'lamp_off', 40, 40, lamp(false));

  makeTexture(scene, 'vase', 40, 40, (g) => {
    g.fillStyle(0x000000, 0.35); g.fillCircle(21, 22, 11);
    g.fillStyle(0x1f4f5c, 1); g.fillCircle(20, 20, 11);
    g.fillStyle(0x3d8a9c, 1); g.fillCircle(20, 20, 9);
    g.fillStyle(0x15363f, 1); g.fillCircle(20, 20, 5);
    g.fillStyle(0xd9b25a, 1); g.fillCircle(20, 20, 9); g.fillStyle(0x3d8a9c, 1); g.fillCircle(20, 20, 7.6);
    g.fillStyle(0x15363f, 1); g.fillCircle(20, 20, 4.5);
    g.fillStyle(0xa8e4f0, 0.7); g.fillCircle(16, 16, 2);
  });
  makeTexture(scene, 'vase_broken', 40, 40, (g) => {
    const shards = [[10, 14, 16, 10, 18, 17], [22, 9, 29, 13, 24, 18], [12, 24, 19, 22, 17, 30], [23, 24, 30, 25, 26, 31], [18, 18, 23, 20, 19, 24]];
    shards.forEach(([a, b, c, d, e, f], i) => {
      g.fillStyle(i % 2 ? 0x3d8a9c : 0x2a6574, 1); g.fillTriangle(a, b, c, d, e, f);
      g.lineStyle(1, 0xd9b25a, 0.8); g.strokeTriangle(a, b, c, d, e, f);
    });
  });

  // Moonheart crystal
  makeTexture(scene, 'crystal', 40, 52, (g) => {
    g.fillStyle(0x2f9ed6, 1); g.fillPoints([{ x: 20, y: 2 }, { x: 34, y: 20 }, { x: 20, y: 50 }, { x: 6, y: 20 }], true);
    g.fillStyle(0x7ee8ff, 1); g.fillPoints([{ x: 20, y: 2 }, { x: 20, y: 50 }, { x: 6, y: 20 }], true);
    g.fillStyle(0xc9f6ff, 0.9); g.fillPoints([{ x: 20, y: 2 }, { x: 20, y: 20 }, { x: 6, y: 20 }], true);
    g.lineStyle(1.5, 0xffffff, 0.8); g.strokePoints([{ x: 20, y: 2 }, { x: 34, y: 20 }, { x: 20, y: 50 }, { x: 6, y: 20 }], true);
    g.lineBetween(6, 20, 34, 20);
  });

  makeTexture(scene, 'flame', 24, 32, (g) => {
    g.fillStyle(0xe8481c, 0.95); g.fillPoints([{ x: 12, y: 1 }, { x: 20, y: 16 }, { x: 18, y: 28 }, { x: 6, y: 28 }, { x: 4, y: 16 }], true);
    g.fillStyle(0xffa22e, 1); g.fillPoints([{ x: 12, y: 8 }, { x: 17, y: 18 }, { x: 15, y: 28 }, { x: 9, y: 28 }, { x: 7, y: 18 }], true);
    g.fillStyle(0xfff0a0, 1); g.fillEllipse(12, 23, 6, 9);
  });
}

// ───────────────────────── floor baking ─────────────────────────

function floorTile(g, style, x, y, rnd) {
  const px = x * TILE, py = y * TILE;
  const v = (rnd() - 0.5) * 0.07;
  switch (style) {
    case 'wood': {
      for (let i = 0; i < 4; i++) {
        g.fillStyle(shade(i % 2 ? 0x4b3424 : 0x45301f, v), 1);
        g.fillRect(px, py + i * 10, TILE, 10);
        g.fillStyle(0x1f130a, 0.55); g.fillRect(px, py + i * 10 + 9, TILE, 1);
        g.fillRect(px + ((x * 37 + y * 17 + i * 13) % 30) + 4, py + i * 10, 1, 9);
      }
      if (rnd() < 0.18) { g.fillStyle(0x2c1b0e, 0.6); g.fillEllipse(px + 8 + rnd() * 24, py + 6 + rnd() * 28, 5, 3); }
      break;
    }
    case 'tile': {
      g.fillStyle(shade((x + y) % 2 ? 0x434959 : 0x353a47, v), 1); g.fillRect(px, py, TILE, TILE);
      g.fillStyle(0x1b1e28, 0.7); g.fillRect(px, py, TILE, 1); g.fillRect(px, py, 1, TILE);
      g.fillStyle(0xffffff, 0.04); g.fillRect(px + 2, py + 2, 16, 2);
      break;
    }
    case 'stone': {
      g.fillStyle(shade(0x3a3d4a, v), 1); g.fillRect(px, py, TILE, TILE);
      g.fillStyle(0x1d1f29, 0.8); g.fillRect(px, py + 19, TILE, 2); g.fillRect(px + ((y % 2) ? 12 : 26), py, 2, 20); g.fillRect(px + ((y % 2) ? 28 : 8), py + 21, 2, 19);
      break;
    }
    case 'carpet': {
      g.fillStyle(shade(0x5b2036, v), 1); g.fillRect(px, py, TILE, TILE);
      g.fillStyle(0x45172a, 0.8); g.fillPoints([{ x: px + 20, y: py + 6 }, { x: px + 34, y: py + 20 }, { x: px + 20, y: py + 34 }, { x: px + 6, y: py + 20 }], true);
      g.fillStyle(0x8a3b55, 0.4); g.fillCircle(px + 20, py + 20, 3);
      break;
    }
    case 'kitchen': {
      g.fillStyle(shade((x + y) % 2 ? 0x4b5a58 : 0x3c4a49, v), 1); g.fillRect(px, py, TILE, TILE);
      g.fillStyle(0x1a2423, 0.5); g.fillRect(px, py, TILE, 1); g.fillRect(px, py, 1, TILE);
      break;
    }
    case 'rune': {
      g.fillStyle(shade(0x2b2145, v), 1); g.fillRect(px, py, TILE, TILE);
      g.fillStyle(0x120c22, 0.7); g.fillRect(px, py, TILE, 1); g.fillRect(px, py, 1, TILE);
      break;
    }
    default: g.fillStyle(0x222222, 1); g.fillRect(px, py, TILE, TILE);
  }
}

function wallTile(g, level, x, y, rnd) {
  const px = x * TILE, py = y * TILE;
  const f = (tx, ty) => tx >= 0 && ty >= 0 && tx < COLS && ty < ROWS && level.floor[ty][tx];
  const near = f(x - 1, y) || f(x + 1, y) || f(x, y - 1) || f(x, y + 1) || f(x - 1, y - 1) || f(x + 1, y - 1) || f(x - 1, y + 1) || f(x + 1, y + 1);
  const base = near ? 0x2a2038 : 0x120d1b;
  g.fillStyle(shade(base, (rnd() - 0.5) * 0.08), 1); g.fillRect(px, py, TILE, TILE);
  if (near) {
    g.fillStyle(0x120d1b, 0.7);
    for (let r = 0; r < 4; r++) {
      g.fillRect(px, py + r * 10 + 9, TILE, 1);
      for (let k = (r % 2) * 10; k < TILE; k += 20) g.fillRect(px + k, py + r * 10, 1, 10);
    }
    g.fillStyle(0x5a4a78, 0.9);
    if (f(x, y + 1)) g.fillRect(px, py + TILE - 3, TILE, 3);
    if (f(x, y - 1)) g.fillRect(px, py, TILE, 3);
    if (f(x + 1, y)) g.fillRect(px + TILE - 3, py, 3, TILE);
    if (f(x - 1, y)) g.fillRect(px, py, 3, TILE);
  }
}

function edgeShadows(g, level) {
  g.fillStyle(0x000000, 0.3);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    if (!level.floor[y][x]) continue;
    const w = (tx, ty) => tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS || !level.floor[ty][tx];
    const px = x * TILE, py = y * TILE;
    if (w(x, y - 1)) g.fillRect(px, py, TILE, 7);
    if (w(x, y + 1)) g.fillRect(px, py + TILE - 5, TILE, 5);
    if (w(x - 1, y)) g.fillRect(px, py, 6, TILE);
    if (w(x + 1, y)) g.fillRect(px + TILE - 6, py, 6, TILE);
  }
}

function windows(g, level) {
  for (const room of level.def.rooms) {
    const [x1, y1, x2] = room.r;
    if (y1 !== 1) continue;
    for (let x = x1 + 1; x <= x2 - 1; x += 4) {
      const px = x * TILE;
      g.fillStyle(0x2a1d12, 1); g.fillRect(px + 4, 4, 32, 32);
      g.fillStyle(0x1b2f52, 1); g.fillRect(px + 7, 7, 26, 26);
      g.fillStyle(0x6c8cc7, 0.55); g.fillRect(px + 7, 7, 26, 11);
      g.fillStyle(0x2a1d12, 1); g.fillRect(px + 19, 7, 2, 26); g.fillRect(px + 7, 19, 26, 2);
      g.fillStyle(0x9bb7ff, 0.07);
      g.fillPoints([{ x: px + 7, y: TILE }, { x: px + 33, y: TILE }, { x: px + 58, y: TILE * 4 }, { x: px - 18, y: TILE * 4 }], true);
    }
  }
}

function rune(g, room) {
  const [x1, y1, x2, y2] = room.r;
  const cx = ((x1 + x2 + 1) / 2) * TILE, cy = ((y1 + y2 + 1) / 2) * TILE;
  g.lineStyle(2, 0x7a5cff, 0.5);
  g.strokeCircle(cx, cy, 120); g.strokeCircle(cx, cy, 104);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2, b = ((i + 2) / 6) * Math.PI * 2;
    g.lineBetween(cx + Math.cos(a) * 104, cy + Math.sin(a) * 104, cx + Math.cos(b) * 104, cy + Math.sin(b) * 104);
    g.fillStyle(0x7a5cff, 0.45); g.fillCircle(cx + Math.cos(a) * 112, cy + Math.sin(a) * 112, 3);
  }
}

// ── furniture ──
const BOOK_COLORS = [0x7a2236, 0x24406b, 0x23563f, 0x8a6a2c, 0x4a2a6b, 0x6b3a1c, 0x2f5f6b];

function shadow(g, px, py, w, h) { g.fillStyle(0x000000, 0.35); g.fillRect(px + 4, py + 5, w, h); }

function bookcase(g, o, rnd) {
  const px = o.x * TILE, py = o.y * TILE, w = o.w * TILE, h = o.h * TILE;
  shadow(g, px, py, w, h);
  g.fillStyle(0x24150a, 1); g.fillRect(px + 1, py + 1, w - 2, h - 2);
  g.fillStyle(0x4a2e18, 1); g.fillRect(px + 3, py + 3, w - 6, h - 6);
  const rows = Math.max(2, Math.floor(h / 14));
  const rh = (h - 8) / rows;
  for (let r = 0; r < rows; r++) {
    const ry = py + 4 + r * rh;
    for (let bx = px + 4; bx < px + w - 6;) {
      const bw = 3 + Math.floor(rnd() * 4);
      g.fillStyle(BOOK_COLORS[Math.floor(rnd() * BOOK_COLORS.length)], 1);
      g.fillRect(bx, ry + 1 + rnd() * 2, bw, rh - 4);
      bx += bw + 1;
    }
    g.fillStyle(0x24150a, 1); g.fillRect(px + 3, ry + rh - 3, w - 6, 3);
  }
  g.fillStyle(0xffffff, 0.08); g.fillRect(px + 1, py + 1, w - 2, 2);
}

function cupboard(g, o) {
  const px = o.x * TILE, py = o.y * TILE, w = o.w * TILE, h = o.h * TILE;
  shadow(g, px, py, w, h);
  g.fillStyle(0x2c2419, 1); g.fillRect(px + 1, py + 1, w - 2, h - 2);
  g.fillStyle(0x6a5a45, 1); g.fillRect(px + 3, py + 3, w - 6, h - 6);
  for (let i = 0; i < o.w; i++) {
    g.lineStyle(1, 0x2c2419, 1); g.strokeRect(px + i * TILE + 6, py + 6, TILE - 12, h - 12);
    g.fillStyle(0xd9b25a, 1); g.fillCircle(px + i * TILE + TILE - 11, py + h / 2, 2);
  }
  g.fillStyle(0xffffff, 0.1); g.fillRect(px + 1, py + 1, w - 2, 2);
}

function wardrobe(g, o) {
  const px = o.x * TILE, py = o.y * TILE;
  shadow(g, px, py, TILE, TILE);
  g.fillStyle(0x2a170b, 1); g.fillRect(px + 1, py + 1, TILE - 2, TILE - 2);
  g.fillStyle(0x6b4527, 1); g.fillRect(px + 3, py + 3, TILE - 6, TILE - 6);
  g.fillStyle(0x7e5530, 1); g.fillRect(px + 3, py + 3, TILE - 6, 6);
  g.lineStyle(1, 0x2a170b, 1); g.strokeRect(px + 6, py + 12, 12, 22); g.strokeRect(px + 22, py + 12, 12, 22);
  g.lineBetween(px + 20, py + 9, px + 20, py + 36);
  g.fillStyle(0xd9b25a, 1); g.fillCircle(px + 17, py + 24, 1.7); g.fillCircle(px + 23, py + 24, 1.7);
}

function table(g, o) {
  const px = o.x * TILE, py = o.y * TILE, w = o.w * TILE, h = o.h * TILE;
  shadow(g, px + 2, py + 2, w - 4, h - 4);
  g.fillStyle(0x2c1a0d, 1); g.fillRoundedRect(px + 2, py + 2, w - 4, h - 4, 6);
  g.fillStyle(0x7a5535, 1); g.fillRoundedRect(px + 4, py + 4, w - 8, h - 8, 5);
  g.fillStyle(0x8c6644, 1); g.fillRoundedRect(px + 7, py + 7, w - 14, h - 14, 4);
  g.fillStyle(0xf0e6d0, 0.9);
  if (o.w >= 2) for (let i = 0; i < o.w; i++) g.fillCircle(px + i * TILE + 20, py + 11, 3.3);
  g.fillStyle(0xd9b25a, 1); g.fillCircle(px + w / 2, py + h / 2, 2.8);
  g.fillStyle(0xfff3c4, 1); g.fillCircle(px + w / 2, py + h / 2 - 1, 1.3);
}

function bed(g, o) {
  const px = o.x * TILE, py = o.y * TILE, w = o.w * TILE, h = o.h * TILE;
  shadow(g, px, py, w, h);
  g.fillStyle(0x2a1a12, 1); g.fillRoundedRect(px + 1, py + 1, w - 2, h - 2, 4);
  g.fillStyle(0xe8e0d0, 1); g.fillRoundedRect(px + 5, py + 5, w - 10, h - 10, 4);
  const horizontal = w > h;
  if (horizontal) {
    g.fillStyle(0x6b2a46, 1); g.fillRoundedRect(px + 32, py + 5, w - 37, h - 10, 4);
    g.fillStyle(0xffffff, 1); g.fillRoundedRect(px + 8, py + 9, 20, h / 2 - 11, 4); g.fillRoundedRect(px + 8, py + h / 2 + 2, 20, h / 2 - 11, 4);
  } else {
    g.fillStyle(0x6b2a46, 1); g.fillRoundedRect(px + 5, py + 34, w - 10, h - 39, 4);
    g.fillStyle(0xffffff, 1); g.fillRoundedRect(px + 9, py + 8, w / 2 - 11, 20, 4); g.fillRoundedRect(px + w / 2 + 2, py + 8, w / 2 - 11, 20, 4);
  }
  g.lineStyle(1.5, 0xd9b25a, 0.6); g.strokeRoundedRect(px + 5, py + 5, w - 10, h - 10, 4);
}

function fireplace(g, o, rnd) {
  const px = o.x * TILE, py = o.y * TILE, w = o.w * TILE, h = o.h * TILE;
  g.fillStyle(0x2a2a33, 1); g.fillRect(px, py, w, h);
  g.fillStyle(0x4b4a57, 1); g.fillRect(px + 2, py + 2, w - 4, h - 4);
  g.fillStyle(0x34333f, 1);
  for (let x = px + 2; x < px + w - 2; x += 12) { g.fillRect(x, py + 2, 1, h - 4); }
  g.fillRect(px + 2, py + 18, w - 4, 1);
  g.fillStyle(0x0e0606, 1); g.fillRect(px + 12, py + 12, w - 24, h - 14);
  g.fillStyle(0x6a6878, 1); g.fillRect(px, py + h - 4, w, 4);
}

function pillar(g, o) {
  const cx = (o.x + 0.5) * TILE, cy = (o.y + 0.5) * TILE;
  g.fillStyle(0x000000, 0.35); g.fillCircle(cx + 4, cy + 5, 17);
  g.fillStyle(0x3e3e4e, 1); g.fillCircle(cx, cy, 17);
  g.fillStyle(0x66667c, 1); g.fillCircle(cx, cy, 14);
  g.fillStyle(0x7b7b92, 1); g.fillCircle(cx - 2, cy - 2, 9);
  g.fillStyle(0xffffff, 0.12); g.fillCircle(cx - 4, cy - 4, 4);
}

function pedestal(g, o) {
  const cx = (o.x + 0.5) * TILE, cy = (o.y + 0.5) * TILE;
  g.fillStyle(0x000000, 0.35); g.fillCircle(cx + 3, cy + 4, 17);
  g.fillStyle(0x3a3552, 1); g.fillCircle(cx, cy, 17);
  g.fillStyle(0x56507a, 1); g.fillCircle(cx, cy, 14);
  g.lineStyle(1.5, 0x9a86ff, 0.8); g.strokeCircle(cx, cy, 10);
  g.fillStyle(0x2a2540, 1); g.fillCircle(cx, cy, 7);
}

function rug(g, o) {
  const px = o.x * TILE, py = o.y * TILE, w = o.w * TILE, h = o.h * TILE;
  g.fillStyle(o.color, 0.9); g.fillRoundedRect(px + 4, py + 4, w - 8, h - 8, 8);
  g.lineStyle(2, 0xd9b25a, 0.45); g.strokeRoundedRect(px + 9, py + 9, w - 18, h - 18, 6);
  g.lineStyle(1, 0xd9b25a, 0.3); g.strokeRoundedRect(px + 14, py + 14, w - 28, h - 28, 4);
  g.fillStyle(shade(o.color, 0.25), 0.5);
  g.fillPoints([{ x: px + w / 2, y: py + h / 2 - 12 }, { x: px + w / 2 + 12, y: py + h / 2 }, { x: px + w / 2, y: py + h / 2 + 12 }, { x: px + w / 2 - 12, y: py + h / 2 }], true);
}

function stairs(g, o) {
  const px = o.x * TILE, py = o.y * TILE, w = o.w * TILE, h = o.h * TILE;
  g.fillStyle(0x15111e, 1); g.fillRect(px, py, w, h);
  const n = 8;
  for (let i = 0; i < n; i++) {
    const t = o.dir === 'up' ? i / n : 1 - i / n;
    g.fillStyle(shade(0x5a4f73, -0.5 + t * 0.55), 1);
    g.fillRect(px + 2, py + 2 + i * ((h - 4) / n), w - 4, (h - 4) / n - 1);
  }
  g.lineStyle(2, 0xb9a7ff, 0.7); g.strokeRect(px + 2, py + 2, w - 4, h - 4);
  g.fillStyle(0xe6dcff, 0.9);
  const cx = px + w / 2, cy = py + h / 2;
  if (o.dir === 'up') g.fillTriangle(cx, cy - 10, cx - 10, cy + 8, cx + 10, cy + 8);
  else g.fillTriangle(cx, cy + 10, cx - 10, cy - 8, cx + 10, cy - 8);
}

function exitDoor(g, level) {
  const r = level.exitRect;
  g.fillStyle(0x1a110a, 1); g.fillRect(r.x, r.y - 4, TILE, r.h + 8);
  g.fillStyle(0x9bb7ff, 0.28); g.fillRect(r.x, r.y, TILE, r.h);
  g.fillStyle(0x2a1d12, 1); g.fillRect(r.x, r.y - 4, TILE, 5); g.fillRect(r.x, r.y + r.h - 1, TILE, 5);
  // moonlight spilling in
  g.fillStyle(0x9bb7ff, 0.1);
  g.fillPoints([{ x: TILE, y: r.y }, { x: TILE, y: r.y + r.h }, { x: TILE * 4, y: r.y + r.h + 26 }, { x: TILE * 4, y: r.y - 26 }], true);
}

/** Draws a whole floor into a single texture `key` (cached). */
export function bakeFloor(scene, level, key) {
  if (scene.textures.exists(key)) return;
  const g = scene.make.graphics({ x: 0, y: 0, add: false });
  const rnd = mulberry32(9100 + level.index * 77);

  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    if (level.floor[y][x]) floorTile(g, level.style[y][x], x, y, rnd);
    else wallTile(g, level, x, y, rnd);
  }
  edgeShadows(g, level);
  windows(g, level);
  for (const room of level.def.rooms) if (room.style === 'rune') rune(g, room);
  if (level.def.exit) exitDoor(g, level);

  const order = ['rug', 'stairs', 'fireplace', 'table', 'bed', 'bookcase', 'cupboard', 'wardrobe', 'pillar', 'relic'];
  for (const t of order) {
    for (const o of level.objects.filter((q) => q.t === t)) {
      if (t === 'rug') rug(g, o);
      else if (t === 'stairs') stairs(g, o);
      else if (t === 'fireplace') fireplace(g, o, rnd);
      else if (t === 'table') table(g, o);
      else if (t === 'bed') bed(g, o);
      else if (t === 'bookcase') bookcase(g, o, rnd);
      else if (t === 'cupboard') cupboard(g, o);
      else if (t === 'wardrobe') wardrobe(g, o);
      else if (t === 'pillar') pillar(g, o);
      else if (t === 'relic') pedestal(g, o);
    }
  }
  g.generateTexture(key, WIDTH, HEIGHT);
  g.destroy();
}
