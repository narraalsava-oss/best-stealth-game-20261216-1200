// The relic journal: 18 moonlit treasures, three hidden in every wing,
// each with a rarity tier. The ghost rating grades how unseen you were —
// S for a true ghost, C for a burglar the whole house saw.

import { INK, DIM, GOLD, panel, text } from './hud-and-panels.js';
import { MISSIONS } from './levels-glasshouse.js';

export const RARITIES = [
  { name: 'Common', colour: '#9fd8c9', value: 25 },
  { name: 'Rare', colour: '#6ec3ff', value: 60 },
  { name: 'Epic', colour: '#c792ff', value: 130 },
  { name: 'Legendary', colour: '#ffd75e', value: 300 },
];

// [name, rarity index] — three per mission, in mission order.
export const RELICS = [
  ['Fern Silver Brooch', 0], ['Dewdrop Pearl', 1], ['Verdigris Key Charm', 0],
  ['Orchid Opal', 1], ['Lantern Glass Heart', 2], ['Mothwing Fan', 0],
  ['Moon Conservatory Seal', 2], ['Starlight Seed Vial', 1], ['Velvet Petal Crown', 2],
  ['Captain’s Rose Ruby', 2], ['Gilded Watering Can', 0], ['Nightingale Whistle', 1],
  ['Flooded Palm Idol', 2], ['River Jade Frog', 1], ['Mist Pearl Strand', 2],
  ['The Moon Orchid', 3], ['Velvet Hour Tiara', 3], ['First Gardener’s Ring', 2],
].map(([name, rarity], i) => ({ id: i, name, rarity, mission: Math.floor(i / 3) }));

export function relicsOfMission(missionIndex) {
  return RELICS.filter((r) => r.mission === missionIndex);
}

export function ghostRating(stats) {
  // stats: { alerts, nearMisses, caught, seconds }
  if (stats.caught > 0 || stats.alerts >= 3) return 'C';
  if (stats.alerts === 0 && stats.nearMisses <= 1) return 'S';
  if (stats.alerts === 0) return 'A';
  if (stats.alerts <= 2) return 'B';
  return 'C';
}

export function starsFor(stats, relicsFound) {
  let stars = 1;                              // finished the heist
  if (stats.alerts === 0 && stats.caught === 0) stars += 1; // unseen
  if (relicsFound >= 3) stars += 1;           // every relic in the wing
  return stars;
}

export function drawRelicIcon(ctx, x, y, size, rarity, owned) {
  const colour = owned ? RARITIES[rarity].colour : 'rgba(160,175,190,0.35)';
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = colour;
  ctx.strokeStyle = owned ? 'rgba(255,255,255,0.85)' : 'rgba(160,175,190,0.4)';
  ctx.lineWidth = 1.6;
  // A cut gem: crown, table and point.
  ctx.beginPath();
  ctx.moveTo(-size * 0.5, -size * 0.18);
  ctx.lineTo(-size * 0.26, -size * 0.48);
  ctx.lineTo(size * 0.26, -size * 0.48);
  ctx.lineTo(size * 0.5, -size * 0.18);
  ctx.lineTo(0, size * 0.55);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-size * 0.5, -size * 0.18);
  ctx.lineTo(size * 0.5, -size * 0.18);
  ctx.moveTo(-size * 0.26, -size * 0.48);
  ctx.lineTo(0, size * 0.55);
  ctx.moveTo(size * 0.26, -size * 0.48);
  ctx.lineTo(0, size * 0.55);
  ctx.stroke();
  if (owned && rarity >= 2) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(-size * 0.16, -size * 0.28, size * 0.07, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawJournal(ctx, G) {
  panel(ctx, 90, 116, 1100, 566, 18);
  text(ctx, 'RELIC JOURNAL', 640, 152, 32, GOLD, 'center', 800);
  text(ctx, '18 relics · 3 hidden in every wing · J or Esc to return', 640, 186, 17, DIM, 'center', 600);
  for (let m = 0; m < 6; m++) {
    const col = m % 3, row = Math.floor(m / 3);
    const x = 130 + col * 362, y = 216 + row * 226;
    ctx.beginPath();
    ctx.roundRect(x, y, 342, 206, 14);
    ctx.fillStyle = 'rgba(18,38,56,0.95)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, 'Mission ' + (m + 1) + ' — ' + MISSIONS[m].name, x + 18, y + 28, 18, INK, 'left', 800);
    const ghost = G.profile.bestGhost[m];
    if (ghost) text(ctx, 'Ghost ' + ghost, x + 324, y + 28, 17, GOLD, 'right', 800);
    relicsOfMission(m).forEach((relic, i) => {
      const owned = G.profile.relics.includes(relic.id);
      const ry = y + 76 + i * 46;
      drawRelicIcon(ctx, x + 36, ry, 34, relic.rarity, owned);
      text(ctx, owned ? relic.name : '??? — still in the glasshouse', x + 68, ry - 9, 17,
        owned ? INK : DIM, 'left', 700);
      text(ctx, RARITIES[relic.rarity].name + ' · ' + RARITIES[relic.rarity].value + ' coins',
        x + 68, ry + 14, 14, RARITIES[relic.rarity].colour, 'left', 600);
    });
  }
}
