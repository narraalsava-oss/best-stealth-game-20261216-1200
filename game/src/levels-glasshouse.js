// The six glasshouse wings of the Velvet Hour heist. Every mission is one
// readable top-down room: slip in at the entrance, lift the keycard, open
// the relic vault, and leave through the exit unseen. Cover (planters,
// hedges, fountains, statues) blocks both movement and sight; lamp pools
// expose you; gravel is loud, moss is silent, water masks your steps.

export const FIELD = { x: 48, y: 104, w: 1184, h: 584 };

const planter = (x, y, w, h) => ({ x, y, w, h, kind: 'planter' });
const hedge = (x, y, w, h) => ({ x, y, w, h, kind: 'hedge' });
const wall = (x, y, w, h) => ({ x, y, w, h, kind: 'wall' });
const statue = (x, y) => ({ x: x - 26, y: y - 26, w: 52, h: 52, kind: 'statue' });
const fountain = (x, y, r) => ({ x: x - r, y: y - r, w: r * 2, h: r * 2, kind: 'fountain', cx: x, cy: y, r });
const lamp = (x, y, r) => ({ x, y, r: r || 120 });
const gravel = (x, y, w, h) => ({ x, y, w, h, kind: 'gravel' });
const moss = (x, y, w, h) => ({ x, y, w, h, kind: 'moss' });
const water = (x, y, w, h) => ({ x, y, w, h, kind: 'water' });
const guard = (kind, route) => ({ kind, route });
const camera = (x, y, base) => ({ x, y, base, sweep: 0.85 });
const relic = (x, y) => ({ x, y });
const coins = (x, y) => ({ x, y });

export const MISSIONS = [
  {
    name: 'The Fern Gallery', wing: 'Wing I — Ferns & First Lamps',
    brief: 'Two patrols, one keycard. Learn the cones.',
    entrance: { x: 110, y: 620 }, exit: { x: 1170, y: 620 },
    keycard: { x: 640, y: 170 }, vault: { x: 1130, y: 170 },
    cover: [
      planter(240, 300, 220, 54), planter(820, 300, 220, 54),
      hedge(520, 430, 240, 48), planter(180, 470, 54, 140),
      planter(1046, 470, 54, 140), statue(640, 300),
      hedge(300, 150, 180, 44), hedge(800, 150, 180, 44),
    ],
    lamps: [lamp(360, 250), lamp(920, 250), lamp(640, 560)],
    surfaces: [gravel(80, 380, 1120, 44), moss(80, 560, 1120, 110), water(560, 120, 160, 40)],
    guards: [
      guard('patrol', [[300, 250, 1.2], [980, 250, 1.2]]),
      guard('patrol', [[980, 520, 1.0], [300, 520, 1.0]]),
    ],
    cameras: [],
    relics: [relic(150, 160), relic(640, 640), relic(1130, 420)],
    coinPiles: [coins(420, 640), coins(860, 640), coins(640, 250)],
  },
  {
    name: 'Orchid Arcade', wing: 'Wing II — The Lantern Watch',
    brief: 'A lantern guard lights the shadows. Stay behind the hedges.',
    entrance: { x: 110, y: 170 }, exit: { x: 110, y: 620 },
    keycard: { x: 1130, y: 620 }, vault: { x: 1130, y: 170 },
    cover: [
      hedge(300, 240, 54, 300), hedge(926, 240, 54, 300),
      planter(470, 360, 340, 54), planter(470, 150, 150, 48),
      planter(660, 150, 150, 48), fountain(640, 540, 62),
      statue(190, 400), statue(1090, 400),
      hedge(470, 600, 130, 44), hedge(680, 600, 130, 44),
    ],
    lamps: [lamp(640, 300, 130), lamp(200, 560), lamp(1080, 560), lamp(640, 160, 100)],
    surfaces: [gravel(560, 110, 160, 570), moss(90, 110, 180, 570), moss(1010, 110, 180, 570), water(380, 500, 520, 44)],
    guards: [
      guard('lantern', [[640, 250, 1.4], [640, 470, 1.4]]),
      guard('patrol', [[190, 250, 1.0], [190, 540, 1.0]]),
      guard('patrol', [[1090, 540, 1.0], [1090, 250, 1.0]]),
    ],
    cameras: [camera(640, 118, Math.PI / 2)],
    relics: [relic(640, 640), relic(150, 400), relic(1130, 400)],
    coinPiles: [coins(450, 250), coins(830, 250), coins(640, 440)],
  },
  {
    name: 'The Moon Conservatory', wing: 'Wing III — Three Cones Overlap',
    brief: 'Patrol, lantern and camera cross at the fountain. Patience wins.',
    entrance: { x: 110, y: 620 }, exit: { x: 1170, y: 620 },
    keycard: { x: 150, y: 170 }, vault: { x: 1130, y: 170 },
    cover: [
      fountain(640, 396, 78),
      planter(300, 300, 200, 54), planter(780, 300, 200, 54),
      planter(300, 470, 200, 54), planter(780, 470, 200, 54),
      hedge(540, 150, 200, 46), statue(400, 396), statue(880, 396),
      hedge(150, 360, 48, 150), hedge(1082, 360, 48, 150),
    ],
    lamps: [lamp(640, 230, 125), lamp(300, 580), lamp(980, 580), lamp(1130, 300, 105)],
    surfaces: [gravel(80, 380, 1120, 36), gravel(622, 110, 36, 570), moss(90, 560, 1100, 115), water(430, 250, 420, 34)],
    guards: [
      guard('patrol', [[330, 240, 1.1], [950, 240, 1.1]]),
      guard('lantern', [[950, 560, 1.3], [330, 560, 1.3]]),
      guard('patrol', [[640, 600, 0.8], [640, 220, 0.8]]),
    ],
    cameras: [camera(640, 118, Math.PI / 2), camera(1220, 396, Math.PI)],
    relics: [relic(640, 160), relic(150, 640), relic(1130, 640)],
    coinPiles: [coins(400, 640), coins(880, 640), coins(640, 300)],
  },
  {
    name: 'The Captain’s Rose Court', wing: 'Wing IV — Radio & Roses',
    brief: 'The Captain radios every alarm. Break line of sight, fast.',
    entrance: { x: 640, y: 640 }, exit: { x: 640, y: 150 },
    keycard: { x: 1130, y: 620 }, vault: { x: 150, y: 170 },
    cover: [
      hedge(240, 260, 300, 48), hedge(740, 260, 300, 48),
      hedge(240, 480, 300, 48), hedge(740, 480, 300, 48),
      planter(560, 330, 160, 130), statue(300, 396), statue(980, 396),
      planter(120, 340, 48, 120), planter(1112, 340, 48, 120),
    ],
    lamps: [lamp(640, 396, 140), lamp(300, 170), lamp(980, 620), lamp(980, 170)],
    surfaces: [gravel(560, 110, 160, 570), moss(90, 540, 1100, 130), water(90, 380, 1100, 34)],
    guards: [
      guard('captain', [[640, 240, 1.0], [980, 396, 1.0], [640, 560, 1.0], [300, 396, 1.0]]),
      guard('patrol', [[200, 200, 1.0], [1080, 200, 1.0]]),
      guard('lantern', [[1080, 580, 1.2], [200, 580, 1.2]]),
    ],
    cameras: [camera(60, 396, 0), camera(1220, 396, Math.PI)],
    relics: [relic(640, 396), relic(150, 620), relic(1130, 170)],
    coinPiles: [coins(400, 170), coins(880, 170), coins(640, 580)],
  },
  {
    name: 'The Flooded Palm House', wing: 'Wing V — Water Masks Steps',
    brief: 'Channels hide your footsteps. Gravel betrays them.',
    entrance: { x: 110, y: 396 }, exit: { x: 1170, y: 396 },
    keycard: { x: 640, y: 620 }, vault: { x: 640, y: 165 },
    cover: [
      planter(260, 200, 54, 170), planter(966, 200, 54, 170),
      planter(260, 430, 54, 170), planter(966, 430, 54, 170),
      hedge(470, 300, 340, 48), fountain(640, 470, 66),
      statue(430, 170), statue(850, 170), hedge(470, 600, 120, 42), hedge(690, 600, 120, 42),
    ],
    lamps: [lamp(640, 250, 130), lamp(200, 620), lamp(1080, 620), lamp(200, 170), lamp(1080, 170)],
    surfaces: [water(80, 360, 1120, 70), water(600, 110, 80, 570), gravel(80, 540, 1120, 40), moss(90, 120, 1100, 60)],
    guards: [
      guard('patrol', [[200, 260, 1.0], [1080, 260, 1.0]]),
      guard('patrol', [[1080, 520, 1.0], [200, 520, 1.0]]),
      guard('lantern', [[640, 560, 1.2], [640, 300, 1.2]]),
      guard('captain', [[400, 396, 0.9], [880, 396, 0.9]]),
    ],
    cameras: [camera(640, 118, Math.PI / 2), camera(60, 620, -0.6), camera(1220, 170, Math.PI + 0.6)],
    relics: [relic(150, 150), relic(1130, 150), relic(640, 396)],
    coinPiles: [coins(430, 620), coins(850, 620), coins(640, 560)],
  },
  {
    name: 'The Velvet Vault', wing: 'Wing VI — The Final Heist',
    brief: 'Every watch at once. Take the Moon Orchid and vanish.',
    entrance: { x: 110, y: 620 }, exit: { x: 1170, y: 620 },
    keycard: { x: 640, y: 620 }, vault: { x: 640, y: 165 },
    cover: [
      wall(430, 130, 18, 190), wall(832, 130, 18, 190),
      planter(240, 300, 220, 54), planter(820, 300, 220, 54),
      hedge(300, 470, 54, 150), hedge(926, 470, 54, 150),
      fountain(640, 430, 72), statue(350, 170), statue(930, 170),
      planter(520, 560, 240, 46), hedge(140, 360, 140, 44), hedge(1000, 360, 140, 44),
    ],
    lamps: [lamp(640, 240, 145), lamp(300, 580), lamp(980, 580), lamp(150, 220, 105), lamp(1130, 220, 105)],
    surfaces: [gravel(560, 110, 160, 570), gravel(80, 380, 1120, 36), moss(90, 560, 380, 115), moss(810, 560, 380, 115), water(430, 500, 420, 36)],
    guards: [
      guard('captain', [[640, 300, 0.9], [900, 430, 0.9], [640, 540, 0.9], [380, 430, 0.9]]),
      guard('lantern', [[300, 240, 1.1], [980, 240, 1.1]]),
      guard('patrol', [[980, 560, 1.0], [300, 560, 1.0]]),
      guard('patrol', [[180, 500, 0.9], [180, 220, 0.9]]),
      guard('patrol', [[1100, 220, 0.9], [1100, 500, 0.9]]),
    ],
    cameras: [camera(640, 118, Math.PI / 2), camera(60, 396, 0), camera(1220, 396, Math.PI)],
    relics: [relic(150, 150), relic(1130, 150), relic(640, 640)],
    coinPiles: [coins(400, 640), coins(880, 640), coins(640, 340)],
  },
];

export function blockersOf(mission) {
  // Everything that stops sight and movement: cover plus the glass walls.
  return mission.cover;
}
