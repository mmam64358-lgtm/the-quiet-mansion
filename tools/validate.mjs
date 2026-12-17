// Sanity checks for the level data and the ghost AI. Run: npm run validate
import { FLOORS } from '../src/levels/floors.js';
import { Level } from '../src/systems/Level.js';
import { GhostBrain } from '../src/entities/GhostBrain.js';
import { TILE, COLS, ROWS, GHOST } from '../src/config.js';

let errors = 0;
const fail = (m) => { errors++; console.log('  ✗ ' + m); };
const ok = (m) => console.log('  ✓ ' + m);

const levels = FLOORS.map((d) => new Level(d));

for (const L of levels) {
  console.log(`\n== ${L.name} ==`);
  // ASCII preview
  const rows = [];
  for (let y = 0; y < ROWS; y++) {
    let s = '';
    for (let x = 0; x < COLS; x++) s += L.exitTiles[y][x] ? 'X' : !L.floor[y][x] ? '#' : '.';
    rows.push(s.split(''));
  }
  const sym = { bookcase: 'B', wardrobe: 'W', table: 'T', bed: 'b', fireplace: 'K', pillar: 'o', vase: 'v', relic: 'R', cupboard: 'C', lamp: 'L', stairs: 'S', rug: null };
  const occ = new Map();
  for (const o of L.objects) {
    for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) {
      if (!L.floor[y]?.[x]) fail(`${o.t} at ${x},${y} is inside a wall`);
      if (o.t === 'rug') continue;
      const k = `${x},${y}`;
      if (occ.has(k)) fail(`${o.t} overlaps ${occ.get(k)} at ${k}`);
      occ.set(k, o.t);
      if (sym[o.t]) rows[y][x] = sym[o.t];
    }
  }
  const g = L.def.ghosts.map((gh) => gh.start);
  g.forEach(([x, y]) => (rows[y][x] = 'G'));
  if (L.def.start) rows[L.def.start[1]][L.def.start[0]] = '@';
  console.log(rows.map((r) => r.join('')).join('\n'));

  // arrival / start tiles must be free
  const spots = [['arrive', L.def.arrive], ['start', L.def.start]].filter(([, p]) => p);
  for (const [n, [x, y]] of spots) if (L.isSolidTile(x, y)) fail(`${n} tile ${x},${y} is solid`);
}

// Reachability (tile BFS, player view) across both floors
function reach(L, from) {
  const seen = new Set([from.join(',')]);
  const q = [from];
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
      if (seen.has(k) || L.isSolidTile(nx, ny)) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  return seen;
}
console.log('\n== Reachability ==');
const f0 = reach(levels[0], levels[0].def.start);
const st0 = levels[0].stairs;
f0.has(`${levels[0].def.arrive.join(',')}`) ? ok('floor 0: start -> stair hall') : fail('floor 0: stairs unreachable');
(st0 && f0.has(`${st0.x},${st0.y}`)) ? ok('floor 0: stairs tile reachable') : fail('floor 0: stairs tile not reachable');
const f1 = reach(levels[1], levels[1].def.arrive);
const relic = levels[1].relicObj;
const adj = [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) => f1.has(`${relic.x + dx},${relic.y + dy}`));
adj ? ok('floor 1: relic pedestal reachable') : fail('floor 1: relic unreachable');
levels[0].exitOpen = true;
const back = reach(levels[0], levels[0].def.arrive);
back.has('0,15') ? ok('floor 0: stairs -> front door') : fail('floor 0: exit not reachable');
// every wardrobe/lamp must have a free neighbouring tile
for (const L of levels) for (const o of L.objects.filter((o) => o.t === 'wardrobe' || o.t === 'lamp' || o.t === 'vase')) {
  const reachable = reach(L, L.def.arrive || L.def.start);
  const neigh = [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) => reachable.has(`${o.x + dx},${o.y + dy}`)) || reachable.has(`${o.x},${o.y}`);
  if (!neigh) fail(`${L.name}: ${o.t} at ${o.x},${o.y} unreachable`);
}
if (!errors) ok('all interactables reachable');

// Ghost simulation: patrol alone for 4 minutes, make sure it visits every waypoint and never freezes.
console.log('\n== Ghost patrol simulation ==');
for (const L of levels) {
  L.def.ghosts.forEach((def, gi) => {
    const b = new GhostBrain(L, def);
    const world = { px: -999, py: -999, hidden: true, alarm: false, isLit: () => false };
    const visited = new Set();
    let stuck = 0, lastX = b.x, lastY = b.y, moved = 0;
    for (let t = 0; t < 240; t += 1 / 30) {
      b.update(1 / 30, world);
      b.waypoints.forEach((w, i) => { if (Math.hypot(w.x - b.x, w.y - b.y) < 6) visited.add(i); });
      if (Math.hypot(b.x - lastX, b.y - lastY) < 0.01) stuck += 1 / 30; else { stuck = 0; moved++; }
      lastX = b.x; lastY = b.y;
      if (stuck > 6) { fail(`${L.name} ghost ${gi} stuck at ${(b.x / TILE).toFixed(1)},${(b.y / TILE).toFixed(1)}`); break; }
      if (L.circleHits(b.x, b.y, 8, true)) { fail(`${L.name} ghost ${gi} walked into a wall`); break; }
    }
    visited.size === b.waypoints.length ? ok(`${L.name} ghost ${gi}: visited all ${b.waypoints.length} waypoints`) : fail(`${L.name} ghost ${gi}: only visited ${visited.size}/${b.waypoints.length}`);
  });
}

// Detection rules
console.log('\n== Detection rules ==');
{
  const L = levels[0];
  const mk = () => new GhostBrain(L, { start: [12, 10], facing: 0, waypoints: [[12, 10], [12, 10]] });
  const lit = () => true, dark = () => false;
  const px = 12.5 * TILE + 4 * TILE, py = 10.5 * TILE;
  let b = mk();
  b.canSee({ px, py, hidden: false, isLit: lit }) ? ok('sees player in cone when lit') : fail('should see lit player in cone');
  b = mk();
  !b.canSee({ px, py, hidden: false, isLit: dark }) ? ok('does NOT see player in the dark at range') : fail('saw player in dark at range');
  b = mk();
  b.canSee({ px: 12.5 * TILE + 1.2 * TILE, py, hidden: false, isLit: dark }) ? ok('sees player in the dark when very close') : fail('should see very close player');
  b = mk();
  !b.canSee({ px, py, hidden: true, isLit: lit }) ? ok('does NOT see a hidden player') : fail('saw hidden player');
  b = mk();
  !b.canSee({ px: 12.5 * TILE - 3 * TILE, py, hidden: false, isLit: lit }) ? ok('does NOT see player behind it') : fail('saw player behind');
  // chase trigger
  b = mk();
  const w = { px, py, hidden: false, alarm: false, isLit: lit };
  let t = 0; while (b.state !== 'chase' && t < 5) { b.update(1 / 30, w); t += 1 / 30; }
  b.state === 'chase' ? ok(`stares then chases after ${t.toFixed(2)}s of being seen`) : fail('never started chase');
  // sound immunity: there is simply no API for sound. Light notice:
  b = mk();
  const lamp = levels[0].objects.find((o) => o.t === 'lamp' && o.x === 11 && o.y === 12);
  const c = L.center(lamp);
  b.noticeLight(c.x, c.y) ? ok('notices a lamp toggled in view') : fail('did not notice visible lamp');
}

console.log(errors ? `\n${errors} problem(s) found.` : '\nAll checks passed.');
process.exit(errors ? 1 : 0);
