import { TILE, COLS, ROWS } from '../config.js';

// Object types that block walking / block sight.
const SOLID = new Set(['bookcase', 'wardrobe', 'table', 'bed', 'fireplace', 'pillar', 'vase', 'relic', 'cupboard']);
const BLOCKS_VISION = new Set(['bookcase', 'wardrobe', 'fireplace', 'pillar', 'cupboard']);

const grid = (v) => Array.from({ length: ROWS }, () => Array(COLS).fill(v));

/**
 * Pure-logic representation of one floor: walls, furniture, line of sight, path finding.
 * No Phaser dependency, so it can be unit-tested in Node (see tools/validate.mjs).
 */
export class Level {
  constructor(def) {
    this.def = def;
    this.index = def.id;
    this.name = def.name;
    this.floor = grid(false);
    this.style = grid(null);
    this.exitTiles = grid(false);
    this.exitOpen = false;

    for (const room of def.rooms) {
      const [x1, y1, x2, y2] = room.r;
      for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) {
        this.floor[y][x] = true;
        this.style[y][x] = room.style;
      }
    }
    for (const [x1, y1, x2, y2] of def.doors) {
      for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) {
        this.floor[y][x] = true;
        this.style[y][x] = 'wood';
      }
    }
    if (def.exit) {
      const [x1, y1, x2, y2] = def.exit;
      for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) {
        this.floor[y][x] = true;
        this.style[y][x] = 'stone';
        this.exitTiles[y][x] = true;
      }
      this.exitRect = { x: x1 * TILE, y: y1 * TILE, w: (x2 - x1 + 1) * TILE, h: (y2 - y1 + 1) * TILE };
    }

    this.objects = def.objects.map((o) => ({ w: 1, h: 1, ...o }));
    for (const o of this.objects) if (o.t === 'lamp') o.on = o.on ?? true;
    this.stairs = this.objects.find((o) => o.t === 'stairs') || null;
    this.relicObj = this.objects.find((o) => o.t === 'relic') || null;
    this.rebuild();
  }

  /** Recompute the solid / vision grids (call again when something breaks). */
  rebuild() {
    this.solid = grid(false);
    this.vision = grid(false);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (!this.floor[y][x]) { this.solid[y][x] = true; this.vision[y][x] = true; }
    }
    for (const o of this.objects) {
      if (o.t === 'vase' && o.broken) continue;
      const solid = SOLID.has(o.t);
      const blocks = BLOCKS_VISION.has(o.t);
      if (!solid && !blocks) continue;
      for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) {
        if (solid) this.solid[y][x] = true;
        if (blocks) this.vision[y][x] = true;
      }
    }
  }

  center(o) { return { x: (o.x + o.w / 2) * TILE, y: (o.y + o.h / 2) * TILE }; }
  tileOf(x, y) { return { x: Math.floor(x / TILE), y: Math.floor(y / TILE) }; }
  tileCenter(tx, ty) { return { x: (tx + 0.5) * TILE, y: (ty + 0.5) * TILE }; }

  isSolidTile(tx, ty, forGhost = false) {
    if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return true;
    if (this.solid[ty][tx]) return true;
    if (this.exitTiles[ty][tx]) return forGhost || !this.exitOpen;
    return false;
  }

  blocksVisionTile(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return true;
    return this.vision[ty][tx];
  }

  /** Circle (x,y,r) against solid tiles. */
  circleHits(x, y, r, forGhost = false) {
    const x0 = Math.floor((x - r) / TILE), x1 = Math.floor((x + r) / TILE);
    const y0 = Math.floor((y - r) / TILE), y1 = Math.floor((y + r) / TILE);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      if (!this.isSolidTile(tx, ty, forGhost)) continue;
      const cx = Math.max(tx * TILE, Math.min(x, (tx + 1) * TILE));
      const cy = Math.max(ty * TILE, Math.min(y, (ty + 1) * TILE));
      const dx = x - cx, dy = y - cy;
      if (dx * dx + dy * dy < r * r) return true;
    }
    return false;
  }

  /** True when nothing that blocks sight lies between the two points. */
  los(x0, y0, x1, y1) {
    const dx = x1 - x0, dy = y1 - y0;
    const steps = Math.ceil(Math.hypot(dx, dy) / 6);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (this.blocksVisionTile(Math.floor((x0 + dx * t) / TILE), Math.floor((y0 + dy * t) / TILE))) return false;
    }
    return true;
  }

  /** Distance a ray travels from (x,y) in direction `ang` before hitting something that blocks sight. */
  rayDist(x, y, ang, max) {
    const cx = Math.cos(ang), cy = Math.sin(ang);
    for (let d = 5; d <= max; d += 5) {
      if (this.blocksVisionTile(Math.floor((x + cx * d) / TILE), Math.floor((y + cy * d) / TILE))) return d - 5;
    }
    return max;
  }

  /** Can a body of radius r walk straight from a to b? */
  canWalk(a, b, r = 12) {
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.max(1, Math.ceil(dist / 6));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      if (this.circleHits(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, r, true)) return false;
    }
    return true;
  }

  /** BFS over tiles (8-way), then string-pulled into a few straight segments. Returns [{x,y}...]. */
  findPath(sx, sy, ex, ey) {
    const s = this.tileOf(sx, sy), g = this.tileOf(ex, ey);
    const key = (x, y) => y * COLS + x;
    const prev = new Int16Array(COLS * ROWS).fill(-2);
    const queue = [key(s.x, s.y)];
    prev[key(s.x, s.y)] = -1;
    const free = (x, y) => (x === g.x && y === g.y) || !this.isSolidTile(x, y, true);
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    let found = false;
    for (let qi = 0; qi < queue.length && !found; qi++) {
      const cur = queue[qi];
      const cx = cur % COLS, cy = (cur / COLS) | 0;
      for (const [dx, dy] of dirs) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
        if (prev[key(nx, ny)] !== -2 || !free(nx, ny)) continue;
        if (dx !== 0 && dy !== 0 && (!free(cx + dx, cy) || !free(cx, cy + dy))) continue;
        prev[key(nx, ny)] = cur;
        if (nx === g.x && ny === g.y) { found = true; break; }
        queue.push(key(nx, ny));
      }
    }
    if (!found && !(s.x === g.x && s.y === g.y)) return [];
    const tiles = [];
    for (let cur = key(g.x, g.y); cur !== -1; cur = prev[cur]) tiles.push(cur);
    tiles.reverse();
    const nodes = [{ x: sx, y: sy }];
    for (const t of tiles.slice(1)) nodes.push(this.tileCenter(t % COLS, (t / COLS) | 0));
    if (nodes.length === 1) nodes.push(this.tileCenter(g.x, g.y));
    const out = [];
    let i = 0;
    while (i < nodes.length - 1) {
      let j = nodes.length - 1;
      while (j > i + 1 && !this.canWalk(nodes[i], nodes[j])) j--;
      out.push(nodes[j]);
      i = j;
    }
    return out;
  }
}
