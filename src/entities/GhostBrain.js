import { TILE, GHOST, ALARM } from '../config.js';

const TWO_PI = Math.PI * 2;
const angDiff = (a, b) => {
  let d = (a - b) % TWO_PI;
  if (d > Math.PI) d -= TWO_PI;
  if (d < -Math.PI) d += TWO_PI;
  return d;
};
const rand = (a, b) => a + Math.random() * (b - a);

/**
 * The ghost's mind. It is BLIND TO SOUND on purpose: there is no code path that reacts to noise.
 * It only reacts to what it can see (a cone of vision) and to lights switching on/off in its line of sight.
 * States: patrol -> (stares) -> chase -> search -> patrol, plus investigate (a light drew its eye).
 */
export class GhostBrain {
  constructor(level, def) {
    this.level = level;
    this.waypoints = def.waypoints.map(([x, y]) => ({ x: (x + 0.5) * TILE, y: (y + 0.5) * TILE }));
    this.x = (def.start[0] + 0.5) * TILE;
    this.y = (def.start[1] + 0.5) * TILE;
    this.facing = def.facing ?? 0;
    this.state = 'patrol';
    this.phase = 'move';
    this.wp = this.waypoints.length > 1 ? 1 : 0;
    this.path = [];
    this.pathReady = false;
    this.timer = 0;
    this.scanBase = 0;
    this.scanT = 0;
    this.suspicion = 0;
    this.loseTimer = 0;
    this.repathTimer = 0;
    this.lastSeen = { x: this.x, y: this.y };
    this.target = null;
    this.sees = false;
    this.alarm = false;
    this.justSpotted = false;
  }

  get range() { return GHOST.range * (this.alarm ? ALARM.rangeMul : 1); }
  get halfAngle() { return GHOST.halfAngle; }

  turnToward(target, maxStep) {
    const d = angDiff(target, this.facing);
    this.facing += Math.max(-maxStep, Math.min(maxStep, d));
  }

  /** Vision test: inside the cone, in range, unobstructed, player not hidden, and visible (lit or very close). */
  canSee(world) {
    if (world.hidden) return false;
    const dx = world.px - this.x, dy = world.py - this.y;
    const d = Math.hypot(dx, dy);
    if (d > this.range) return false;
    if (Math.abs(angDiff(Math.atan2(dy, dx), this.facing)) > this.halfAngle) return false;
    if (!this.level.los(this.x, this.y, world.px, world.py)) return false;
    return world.isLit(world.px, world.py) || d <= GHOST.closeDarkRange;
  }

  /** A lamp was toggled at (x,y). If the ghost can see it, it goes to look. */
  noticeLight(x, y) {
    if (this.state === 'chase') return false;
    const d = Math.hypot(x - this.x, y - this.y);
    if (d > GHOST.lightNoticeRange || !this.level.los(this.x, this.y, x, y)) return false;
    this.state = 'investigate';
    this.phase = 'move';
    this.target = { x, y };
    this.pathReady = false;
    this.suspicion = Math.min(this.suspicion, 0.3);
    return true;
  }

  returnToPatrol() {
    this.state = 'patrol';
    this.phase = 'move';
    this.pathReady = false;
    let best = 0, bestD = Infinity;
    this.waypoints.forEach((w, i) => {
      const d = Math.hypot(w.x - this.x, w.y - this.y);
      if (d < bestD) { bestD = d; best = i; }
    });
    this.wp = best;
  }

  enterChase() {
    this.state = 'chase';
    this.path = [];
    this.repathTimer = 0;
    this.loseTimer = 0;
    this.justSpotted = true;
  }

  followPath(dt, speed, turnRate) {
    if (!this.path.length) return true;
    const t = this.path[0];
    const dx = t.x - this.x, dy = t.y - this.y;
    const d = Math.hypot(dx, dy);
    const step = speed * dt;
    if (d <= step) {
      this.x = t.x; this.y = t.y;
      this.path.shift();
      return this.path.length === 0;
    }
    this.x += (dx / d) * step;
    this.y += (dy / d) * step;
    this.turnToward(Math.atan2(dy, dx), turnRate * dt);
    return false;
  }

  scan(dt) {
    this.timer -= dt;
    this.scanT += dt;
    this.facing = this.scanBase + Math.sin(this.scanT * 1.7) * 0.95;
  }

  startScan(seconds) {
    this.phase = 'scan';
    this.timer = seconds;
    this.scanBase = this.facing;
    this.scanT = 0;
  }

  /** world = { px, py, hidden, alarm, isLit(x,y) } */
  update(dt, world) {
    this.alarm = !!world.alarm;
    const alarm = this.alarm;
    this.sees = this.canSee(world);

    if (this.sees) {
      const d = Math.hypot(world.px - this.x, world.py - this.y);
      const rate = (1 / GHOST.suspicionTime) * (1 + (1 - d / this.range) * 1.2);
      this.suspicion = Math.min(1, this.suspicion + rate * dt);
      this.lastSeen = { x: world.px, y: world.py };
      this.loseTimer = 0;
    } else {
      this.suspicion = Math.max(0, this.suspicion - dt * 0.45);
      if (this.state === 'chase') this.loseTimer += dt;
    }

    if (this.sees && this.state !== 'chase') {
      if (this.suspicion >= 1) this.enterChase();
      else {
        // It freezes and stares at what it thinks it saw.
        this.turnToward(Math.atan2(world.py - this.y, world.px - this.x), 6 * dt);
        return;
      }
    }

    if (this.state === 'chase' && this.loseTimer > GHOST.loseSightTime) {
      this.state = 'search';
      this.phase = 'move';
      this.target = { ...this.lastSeen };
      this.pathReady = false;
    }

    switch (this.state) {
      case 'patrol': {
        if (this.phase === 'move') {
          if (!this.pathReady) {
            const w = this.waypoints[this.wp];
            this.path = this.level.findPath(this.x, this.y, w.x, w.y);
            this.pathReady = true;
          }
          const speed = GHOST.patrolSpeed * (alarm ? ALARM.patrolMul : 1);
          if (this.followPath(dt, speed, 3.2)) this.startScan(rand(1.0, 2.2));
        } else {
          this.scan(dt);
          if (this.timer <= 0) {
            this.wp = (this.wp + 1) % this.waypoints.length;
            this.phase = 'move';
            this.pathReady = false;
          }
        }
        break;
      }
      case 'investigate':
      case 'search': {
        if (this.phase === 'move') {
          if (!this.pathReady) {
            this.path = this.level.findPath(this.x, this.y, this.target.x, this.target.y);
            this.pathReady = true;
          }
          const speed = GHOST.investigateSpeed * (alarm ? ALARM.investigateMul : 1);
          if (this.followPath(dt, speed, 4)) this.startScan(this.state === 'search' ? 3.2 : 2.4);
        } else {
          this.scan(dt);
          if (this.timer <= 0) this.returnToPatrol();
        }
        break;
      }
      case 'chase': {
        this.repathTimer -= dt;
        if (this.repathTimer <= 0) {
          const tx = this.sees ? world.px : this.lastSeen.x;
          const ty = this.sees ? world.py : this.lastSeen.y;
          this.path = this.level.findPath(this.x, this.y, tx, ty);
          this.repathTimer = 0.2;
        }
        const speed = GHOST.chaseSpeed * (alarm ? ALARM.chaseMul : 1);
        this.followPath(dt, speed, 8);
        break;
      }
      default: break;
    }
  }
}
