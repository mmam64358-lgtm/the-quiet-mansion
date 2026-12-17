// Level data. Coordinates are in tiles (40px). Rooms/doors are inclusive rectangles [x1,y1,x2,y2].
// Both floors share the same footprint: 3 rooms on top, 3 rooms below, joined in a ring.

const SHARED_DOORS = [
  [9, 13, 9, 14], // bottom-left <-> bottom-middle
  [22, 12, 22, 13], // bottom-middle <-> bottom-right
  [26, 8, 27, 8], // bottom-right <-> top-right
  [4, 8, 5, 8], // bottom-left <-> top-left
  [9, 4, 9, 5], // top-left <-> top-middle
  [22, 4, 22, 5], // top-middle <-> top-right
  [15, 8, 16, 8], // bottom-middle <-> top-middle
];

export const FLOORS = [
  // ───────────────────────── GROUND FLOOR ─────────────────────────
  {
    id: 0,
    name: 'Ground Floor',
    rooms: [
      { r: [1, 1, 8, 7], style: 'carpet', name: 'Parlor' },
      { r: [10, 1, 21, 7], style: 'wood', name: 'Gallery' },
      { r: [23, 1, 30, 7], style: 'stone', name: 'Stair Hall' },
      { r: [1, 9, 8, 16], style: 'tile', name: 'Entrance Hall' },
      { r: [10, 9, 21, 16], style: 'wood', name: 'Great Hall' },
      { r: [23, 9, 30, 16], style: 'kitchen', name: 'Kitchen' },
    ],
    doors: SHARED_DOORS,
    exit: [0, 15, 0, 16],
    start: [2, 15],
    arrive: [29, 3],
    objects: [
      // Entrance hall (tutorial)
      { t: 'rug', x: 3, y: 12, w: 4, h: 4, color: 0x24406b },
      { t: 'vase', x: 4, y: 10 },
      { t: 'lamp', x: 7, y: 10 },
      { t: 'wardrobe', x: 1, y: 9 },
      { t: 'bookcase', x: 8, y: 9, w: 1, h: 2 },
      // Parlor
      { t: 'rug', x: 3, y: 2, w: 4, h: 4, color: 0x7a2236 },
      { t: 'wardrobe', x: 1, y: 1 },
      { t: 'bookcase', x: 7, y: 1, w: 2, h: 1 },
      { t: 'table', x: 2, y: 4, w: 2, h: 2 },
      { t: 'lamp', x: 7, y: 4 },
      // Gallery
      { t: 'fireplace', x: 15, y: 1, w: 2, h: 1 },
      { t: 'bookcase', x: 10, y: 1, w: 1, h: 3 },
      { t: 'bookcase', x: 20, y: 1, w: 2, h: 1 },
      { t: 'bookcase', x: 12, y: 4, w: 1, h: 2 },
      { t: 'bookcase', x: 19, y: 4, w: 1, h: 2 },
      { t: 'table', x: 15, y: 4, w: 2, h: 1 },
      { t: 'lamp', x: 11, y: 7, on: false },
      { t: 'lamp', x: 20, y: 7 },
      { t: 'wardrobe', x: 21, y: 2 },
      // Stair hall
      { t: 'stairs', x: 29, y: 1, w: 2, h: 2, dir: 'up', to: 1 },
      { t: 'bookcase', x: 23, y: 1, w: 2, h: 1 },
      { t: 'pillar', x: 26, y: 4 },
      { t: 'pillar', x: 28, y: 4 },
      { t: 'lamp', x: 24, y: 6 },
      { t: 'wardrobe', x: 23, y: 7 },
      // Great hall (the first ghost's territory)
      { t: 'rug', x: 11, y: 13, w: 9, h: 3, color: 0x7a2236 },
      { t: 'bookcase', x: 10, y: 9, w: 1, h: 2 },
      { t: 'bookcase', x: 21, y: 9, w: 1, h: 2 },
      { t: 'bookcase', x: 21, y: 15, w: 1, h: 2 },
      { t: 'table', x: 12, y: 11, w: 4, h: 2 },
      { t: 'table', x: 17, y: 14, w: 3, h: 2 },
      { t: 'pillar', x: 18, y: 11 },
      { t: 'pillar', x: 14, y: 15 },
      { t: 'lamp', x: 11, y: 12 },
      { t: 'lamp', x: 20, y: 11 },
      { t: 'lamp', x: 15, y: 16, on: false },
      { t: 'wardrobe', x: 10, y: 16 },
      // Kitchen
      { t: 'cupboard', x: 23, y: 9, w: 2, h: 1 },
      { t: 'cupboard', x: 29, y: 9, w: 2, h: 1 },
      { t: 'table', x: 25, y: 12, w: 3, h: 2 },
      { t: 'lamp', x: 24, y: 15, on: false },
      { t: 'wardrobe', x: 30, y: 16 },
    ],
    ghosts: [
      {
        start: [20, 10],
        facing: Math.PI,
        waypoints: [
          [20, 10], [20, 13], [17, 16], [12, 16], [11, 14], [11, 10],
          [16, 10], [16, 6], [12, 6], [19, 6], [16, 10],
        ],
      },
      {
        start: [24, 11],
        facing: Math.PI / 2,
        waypoints: [[24, 11], [29, 11], [29, 15], [25, 14]],
      },
      {
        start: [4, 2],
        facing: Math.PI / 2,
        waypoints: [[4, 2], [6, 2], [6, 6], [4, 6]],
      },
    ],
    hints: [
      { id: 'start', rect: [1, 13, 8, 16], text: 'The ghost SEES but cannot HEAR. Noise is safe. Light and sight are not.', ms: 6000 },
      { id: 'hall', rect: [10, 13, 11, 14], text: 'Stay out of the yellow cone. Furniture blocks its sight: hide behind it.', ms: 5000 },
      { id: 'stairs', rect: [26, 3, 28, 6], text: 'The stairs are in the north-east corner. Go up and find the crystal.', ms: 4500 },
    ],
  },

  // ───────────────────────── UPPER FLOOR ─────────────────────────
  {
    id: 1,
    name: 'Upper Floor',
    rooms: [
      { r: [1, 1, 8, 7], style: 'rune', name: 'Relic Chamber' },
      { r: [10, 1, 21, 7], style: 'wood', name: 'Library' },
      { r: [23, 1, 30, 7], style: 'stone', name: 'Stair Hall' },
      { r: [1, 9, 8, 16], style: 'carpet', name: 'Bedroom' },
      { r: [10, 9, 21, 16], style: 'wood', name: 'Study' },
      { r: [23, 9, 30, 16], style: 'carpet', name: 'Master Bedroom' },
    ],
    doors: SHARED_DOORS,
    arrive: [29, 3],
    objects: [
      // Relic chamber
      { t: 'relic', x: 4, y: 3 },
      { t: 'bookcase', x: 1, y: 1, w: 2, h: 1 },
      { t: 'bookcase', x: 6, y: 1, w: 2, h: 1 },
      { t: 'wardrobe', x: 8, y: 1 },
      { t: 'wardrobe', x: 1, y: 7 },
      { t: 'pillar', x: 3, y: 5 },
      { t: 'pillar', x: 6, y: 5 },
      { t: 'lamp', x: 2, y: 3, on: false },
      { t: 'lamp', x: 7, y: 3 },
      // Library
      { t: 'fireplace', x: 15, y: 1, w: 2, h: 1 },
      { t: 'bookcase', x: 10, y: 1, w: 1, h: 3 },
      { t: 'bookcase', x: 20, y: 1, w: 2, h: 1 },
      { t: 'bookcase', x: 12, y: 3, w: 1, h: 3 },
      { t: 'bookcase', x: 18, y: 3, w: 1, h: 3 },
      { t: 'table', x: 15, y: 4, w: 2, h: 1 },
      { t: 'pillar', x: 14, y: 6 },
      { t: 'pillar', x: 17, y: 6 },
      { t: 'lamp', x: 11, y: 7 },
      { t: 'lamp', x: 20, y: 7, on: false },
      { t: 'wardrobe', x: 21, y: 2 },
      // Stair hall
      { t: 'stairs', x: 29, y: 1, w: 2, h: 2, dir: 'down', to: 0 },
      { t: 'bookcase', x: 23, y: 1, w: 2, h: 1 },
      { t: 'pillar', x: 26, y: 4 },
      { t: 'pillar', x: 28, y: 4 },
      { t: 'lamp', x: 24, y: 6 },
      { t: 'wardrobe', x: 23, y: 7 },
      // Bedroom
      { t: 'rug', x: 3, y: 13, w: 4, h: 3, color: 0x23563f },
      { t: 'bed', x: 1, y: 10, w: 2, h: 3 },
      { t: 'bookcase', x: 5, y: 12, w: 2, h: 1 },
      { t: 'lamp', x: 7, y: 15, on: false },
      { t: 'wardrobe', x: 1, y: 16 },
      { t: 'wardrobe', x: 8, y: 9 },
      // Study
      { t: 'bookcase', x: 10, y: 9, w: 3, h: 1 },
      { t: 'bookcase', x: 19, y: 9, w: 3, h: 1 },
      { t: 'table', x: 14, y: 12, w: 3, h: 2 },
      { t: 'pillar', x: 12, y: 14 },
      { t: 'pillar', x: 19, y: 12 },
      { t: 'lamp', x: 11, y: 15, on: false },
      { t: 'lamp', x: 20, y: 14 },
      { t: 'wardrobe', x: 21, y: 16 },
      { t: 'wardrobe', x: 10, y: 16 },
      // Master bedroom
      { t: 'rug', x: 24, y: 11, w: 4, h: 4, color: 0x7a2236 },
      { t: 'bed', x: 28, y: 11, w: 2, h: 3 },
      { t: 'wardrobe', x: 23, y: 9 },
      { t: 'wardrobe', x: 30, y: 16 },
      { t: 'cupboard', x: 25, y: 15, w: 3, h: 1 },
      { t: 'lamp', x: 24, y: 14 },
      { t: 'lamp', x: 27, y: 10, on: false },
    ],
    ghosts: [
      {
        // Library + study patrol
        start: [19, 2],
        facing: Math.PI / 2,
        waypoints: [
          [19, 2], [19, 6], [16, 6], [16, 10], [20, 10], [20, 15], [12, 15],
          [12, 10], [16, 10], [16, 6], [11, 6], [11, 2], [14, 2],
        ],
      },
      {
        // Guards the relic chamber
        start: [7, 6],
        facing: -Math.PI / 2,
        waypoints: [[7, 6], [7, 2], [2, 2], [2, 6]],
      },
      {
        start: [4, 10],
        facing: Math.PI / 2,
        waypoints: [[4, 10], [4, 14], [7, 13], [7, 10]],
      },
      {
        start: [25, 12],
        facing: Math.PI / 2,
        waypoints: [[25, 12], [25, 14], [29, 15], [29, 14], [25, 14]],
      },
      {
        start: [13, 15],
        facing: Math.PI / 2,
        waypoints: [[13, 15], [18, 15], [18, 10], [13, 10]],
      },
    ],
    hints: [
      { id: 'upper', rect: [28, 3, 30, 5], text: 'Upper floor. The Moonheart Crystal rests in the north-west Relic Chamber.', ms: 5500 },
      { id: 'relicroom', rect: [1, 1, 8, 7], text: 'A guardian circles the crystal. Watch where it looks, then move.', ms: 4500 },
    ],
  },
];
