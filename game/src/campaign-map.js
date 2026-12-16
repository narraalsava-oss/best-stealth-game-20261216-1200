// Campaign map: the six glasshouse wings under a glass roof, stars earned,
// the guard roster you will face, and the relic journal summary. Click a
// wing (or press its number) to begin that heist.

import { MISSIONS } from './levels-glasshouse.js';
import { GUARD_KINDS } from './guard-ai.js';
import { RELICS, RARITIES, drawRelicIcon } from './journal-relics.js';
import { INK, DIM, GOLD, panel, text, drawStar } from './hud-and-panels.js';
import { totalStars } from './save-profile.js';

const NODES = [
  { x: 180, y: 545 }, { x: 325, y: 375 }, { x: 465, y: 535 },
  { x: 555, y: 330 }, { x: 695, y: 515 }, { x: 765, y: 285 },
];

export function missionNodeAt(G, mx, my) {
  for (let i = 0; i < NODES.length; i++) {
    if (Math.hypot(mx - NODES[i].x, my - NODES[i].y) < 52 && i < G.profile.unlocked) return i;
  }
  return -1;
}

function drawRosterGuard(ctx, kind, x, y) {
  const stats = GUARD_KINDS[kind];
  // Mini vision cone.
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.arc(x, y, 44, -stats.halfAngle, stats.halfAngle);
  ctx.closePath();
  ctx.fillStyle = kind === 'camera' ? 'rgba(110,220,255,0.30)' : 'rgba(255,214,110,0.32)';
  ctx.fill();
  if (kind === 'camera') {
    ctx.fillStyle = stats.coat;
    ctx.beginPath(); ctx.roundRect(x - 13, y - 10, 24, 20, 4); ctx.fill();
    ctx.fillStyle = '#0d2233';
    ctx.beginPath(); ctx.arc(x + 6, y, 5, 0, Math.PI * 2); ctx.fill();
    return;
  }
  ctx.beginPath(); ctx.arc(x, y, 15, 0, Math.PI * 2);
  ctx.fillStyle = stats.coat; ctx.fill();
  ctx.strokeStyle = stats.trim; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, 7.5, 0, Math.PI * 2);
  ctx.fillStyle = '#f2c99a'; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, 10, Math.PI * 0.9, Math.PI * 2.1);
  ctx.fillStyle = stats.coat; ctx.fill();
  if (kind === 'lantern') {
    ctx.beginPath(); ctx.arc(x + 20, y + 12, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd75e'; ctx.fill();
  }
  if (kind === 'captain') {
    text(ctx, '★', x, y - 24, 20, GOLD, 'center', 800);
  }
}

const ROSTER = [
  ['patrol', 'Standard cone, learnable route'],
  ['lantern', 'Wide cone, carries light into shadow'],
  ['captain', 'Fast suspicion, radios the alarm'],
  ['camera', 'Sweeping cone — hack it with E'],
];

export function drawCampaignMap(ctx, G) {
  panel(ctx, 56, 116, 780, 566, 18);
  text(ctx, 'THE GLASSHOUSE — CAMPAIGN MAP', 446, 152, 29, GOLD, 'center', 800);
  text(ctx, '6 missions · 18 stars · 18 relics · click a wing or press 1–6', 446, 184, 17, DIM, 'center', 600);

  // Winding path through the wings.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,215,94,0.55)';
  ctx.lineWidth = 4;
  ctx.setLineDash([10, 9]);
  ctx.beginPath();
  NODES.forEach((n, i) => { if (i === 0) ctx.moveTo(n.x, n.y); else ctx.lineTo(n.x, n.y); });
  ctx.stroke();
  ctx.restore();

  NODES.forEach((node, i) => {
    const unlocked = i < G.profile.unlocked;
    const current = i === G.missionIndex;
    ctx.beginPath();
    ctx.arc(node.x, node.y, 46, 0, Math.PI * 2);
    ctx.fillStyle = unlocked ? (current ? '#7a4a12' : '#17425c') : 'rgba(30,42,54,0.9)';
    ctx.fill();
    ctx.strokeStyle = current ? GOLD : unlocked ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.2)';
    ctx.lineWidth = current ? 4 : 2;
    ctx.stroke();
    // Little glass dome.
    ctx.beginPath();
    ctx.arc(node.x, node.y + 8, 26, Math.PI, 0);
    ctx.strokeStyle = 'rgba(170,225,255,0.8)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(node.x, node.y - 18); ctx.lineTo(node.x, node.y + 8);
    ctx.moveTo(node.x - 15, node.y - 12); ctx.lineTo(node.x - 15, node.y + 8);
    ctx.moveTo(node.x + 15, node.y - 12); ctx.lineTo(node.x + 15, node.y + 8);
    ctx.stroke();
    text(ctx, unlocked ? String(i + 1) : '🔒', node.x, node.y + 24, 22, unlocked ? GOLD : DIM, 'center', 800);
    for (let s = 0; s < 3; s++) {
      drawStar(ctx, node.x - 26 + s * 26, node.y + 62, 11, s < G.profile.stars[i]);
    }
    text(ctx, MISSIONS[i].name, node.x, node.y - 62, 17, unlocked ? INK : DIM, 'center', 800);
    const guards = MISSIONS[i].guards.length + MISSIONS[i].cameras.length;
    text(ctx, guards + ' watchers · 3 relics', node.x, node.y - 40, 14, DIM, 'center', 600);
  });

  // Right column: guard roster + journal summary.
  panel(ctx, 856, 116, 368, 566, 18);
  text(ctx, 'THE WATCH', 1040, 150, 25, GOLD, 'center', 800);
  ROSTER.forEach(([kind, desc], i) => {
    const y = 206 + i * 74;
    drawRosterGuard(ctx, kind, 916, y);
    text(ctx, GUARD_KINDS[kind].label, 972, y - 12, 20, INK, 'left', 800);
    // Two-line description.
    const words = desc.split(' ');
    let l1 = '', l2 = '';
    for (const w of words) {
      if ((l1 + ' ' + w).trim().length <= 24 && !l2) l1 = (l1 + ' ' + w).trim();
      else l2 = (l2 + ' ' + w).trim();
    }
    text(ctx, l1, 972, y + 12, 15, DIM, 'left', 600);
    if (l2) text(ctx, l2, 972, y + 32, 15, DIM, 'left', 600);
  });

  ctx.fillStyle = 'rgba(255,215,94,0.4)';
  ctx.fillRect(886, 496, 308, 2);
  text(ctx, 'RELIC JOURNAL', 1040, 524, 22, GOLD, 'center', 800);
  text(ctx, 'Relics ' + G.profile.relics.length + '/18 · Stars ' + totalStars(G.profile) + '/18', 1040, 554, 18, INK, 'center', 700);
  // Rarity counts.
  RARITIES.forEach((rarity, r) => {
    const owned = RELICS.filter((relic) => relic.rarity === r && G.profile.relics.includes(relic.id)).length;
    const total = RELICS.filter((relic) => relic.rarity === r).length;
    const x = 916 + r * 82;
    drawRelicIcon(ctx, x, 596, 30, r, owned > 0);
    text(ctx, owned + '/' + total, x, 626, 16, rarity.colour, 'center', 800);
    text(ctx, rarity.name, x, 650, 13, DIM, 'center', 600);
  });
}
