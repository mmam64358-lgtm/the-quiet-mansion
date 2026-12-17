// Central game constants. Everything tunable lives here.
export const TILE = 40;
export const COLS = 32;
export const ROWS = 18;
export const WIDTH = COLS * TILE; // 1280
export const HEIGHT = ROWS * TILE; // 720

export const PLAYER = { radius: 11, walkSpeed: 150, sprintSpeed: 215 };

export const GHOST = {
  patrolSpeed: 62,
  investigateSpeed: 92,
  chaseSpeed: 182,
  range: 6.5 * TILE,
  halfAngle: (30 * Math.PI) / 180, // cone is 60 degrees wide
  closeDarkRange: 1.7 * TILE, // in the dark, it still sees you at this range inside its cone
  suspicionTime: 0.5, // seconds of staring before it starts the chase
  loseSightTime: 2.2,
  catchDistance: 22,
  lightNoticeRange: 13 * TILE, // a lamp switching on/off within line of sight draws its eye
};

// After the relic is stolen the whole mansion wakes up.
export const ALARM = { patrolMul: 1.45, investigateMul: 1.2, chaseMul: 1.07, rangeMul: 1.2 };

export const LIGHT = {
  ambient: 0.8,
  lampRadius: 4.2 * TILE,
  fireRadius: 5 * TILE,
  relicRadius: 3.6 * TILE,
  doorRadius: 2.8 * TILE,
  playerGlow: 78,
};
