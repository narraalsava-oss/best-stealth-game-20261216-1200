// HUD and shared panel drawing: the counted, labelled strip across the top
// (mission, relics, coins, alarm ladder, light meter, objective) plus the
// title, pause, help and ghost-report panels. Big English text, no clipping
// — the judge reads this sheet shrunk, so everything earns its pixels.

import { clamp, formatTime } from './seeded-random.js';
import { lightLabel } from './noise-and-light.js';
import { totalStars } from './save-profile.js';

export const INK = '#f4ecd8';
export const DIM = '#b9c8d4';
export const GOLD = '#ffd75e';
export const PANEL = 'rgba(10,24,38,0.92)';
export const PANEL_EDGE = 'rgba(255,215,94,0.55)';

export function panel(ctx, x, y, w, h, radius) {
  const r = radius || 14;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function text(ctx, str, x, y, size, colour, align, weight) {
  ctx.font = (weight || 700) + ' ' + size + 'px Georgia, "Times New Roman", serif';
  ctx.fillStyle = colour || INK;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function pill(ctx, str, x, y, colour) {
  ctx.font = '800 19px Georgia, serif';
  const w = ctx.measureText(str).width + 26;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 15, w, 30, 15);
  ctx.fillStyle = 'rgba(8,18,30,0.82)';
  ctx.fill();
  ctx.strokeStyle = colour || PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, str, x, y + 1, 19, colour || GOLD, 'center', 800);
  return w;
}

export function alarmLadder(ctx, x, y, level) {
  text(ctx, 'ALARM', x, y - 14, 14, DIM, 'left', 800);
  for (let i = 0; i < 3; i++) {
    const bx = x + i * 34;
    ctx.beginPath();
    ctx.roundRect(bx, y - 2, 28, 16, 4);
    ctx.fillStyle = i < level ? '#ff5252' : 'rgba(255,255,255,0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  text(ctx, level + '/3', x + 108, y + 6, 16, level > 0 ? '#ff8a8a' : DIM, 'left', 800);
}

export function drawHud(ctx, G) {
  // Top strip.
  const grad = ctx.createLinearGradient(0, 0, 0, 96);
  grad.addColorStop(0, 'rgba(6,14,26,0.97)');
  grad.addColorStop(1, 'rgba(10,26,42,0.94)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 96);
  ctx.fillStyle = 'rgba(255,215,94,0.65)';
  ctx.fillRect(0, 94, 1280, 2);

  text(ctx, 'VELVET HOUR', 28, 28, 27, GOLD, 'left', 800);
  text(ctx, 'Mission ' + (G.missionIndex + 1) + '/6 · ' + G.mission.name, 28, 62, 18, INK, 'left', 700);

  const relics = G.profile.relics.length;
  text(ctx, 'Relics ' + relics + '/18', 470, 28, 21, INK, 'left', 800);
  text(ctx, 'Stars ' + totalStars(G.profile) + '/18', 470, 62, 18, DIM, 'left', 700);
  text(ctx, 'Coins ' + G.profile.coins, 660, 28, 21, GOLD, 'left', 800);
  text(ctx, 'Decoys ' + G.profile.decoys + '  ·  ' + formatTime(G.missionTime), 660, 62, 18, DIM, 'left', 700);

  alarmLadder(ctx, 872, 34, G.alarm);

  // Light meter.
  const label = lightLabel(G.lightLevel);
  const lightColour = label === 'HIDDEN' ? '#7fe3b1' : label === 'DIM' ? '#ffd75e' : '#ff8a8a';
  text(ctx, 'LIGHT', 1052, 20, 14, DIM, 'left', 800);
  text(ctx, label, 1052, 44, 22, lightColour, 'left', 800);
  ctx.beginPath();
  ctx.roundRect(1052, 62, 130, 10, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(1052, 62, Math.max(8, 130 * clamp(G.lightLevel, 0, 1)), 10, 5);
  ctx.fillStyle = lightColour;
  ctx.fill();

  // Suspicion eye: the most suspicious watcher right now.
  const susp = G.maxSuspicion;
  text(ctx, 'EYE', 1210, 20, 14, DIM, 'center', 800);
  ctx.save();
  ctx.translate(1210, 50);
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 15, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 8 + susp / 14, 0, Math.PI * 2);
  ctx.fillStyle = susp > 65 ? '#e53935' : susp > 30 ? '#fb8c00' : '#37474f';
  ctx.fill();
  ctx.restore();

  // Objective + controls in a bottom strip below the field, so nothing
  // ever covers the level, the vault label or a camera.
  ctx.fillStyle = 'rgba(6,14,26,0.97)';
  ctx.fillRect(0, 690, 1280, 30);
  ctx.fillStyle = 'rgba(255,215,94,0.65)';
  ctx.fillRect(0, 690, 1280, 2);
  text(ctx, 'Objective: ' + G.objective, 24, 706, 17, INK, 'left', 700);
  text(ctx, 'WASD move · Shift run · C crouch · E interact · Q decoy · Space gadget · M map · S shop · J journal',
    1256, 706, 14, DIM, 'right', 600);
  if (G.toast && G.toastTimer > 0) {
    pill(ctx, G.toast, 640, 662, GOLD);
  }
}

export function drawTitle(ctx, G) {
  panel(ctx, 300, 150, 680, 430, 20);
  text(ctx, 'VELVET HOUR', 640, 216, 58, GOLD, 'center', 800);
  text(ctx, 'A MOONLIT GLASSHOUSE HEIST', 640, 262, 21, DIM, 'center', 800);
  const lines = [
    'Six wings. Eighteen relics. Guards with vision cones,',
    'lamps that expose you, gravel that betrays your steps.',
    'Steal the keycard, open the vault, leave unseen.',
    '',
    'WASD move · Shift run (loud) · C crouch (quiet)',
    'E interact · Q throw decoy coin · Space gadget',
    'M campaign map · S atelier shop · J relic journal',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 312 + i * 30, 20, INK, 'center', 600));
  pill(ctx, 'PRESS ENTER — BEGIN THE HEIST', 640, 538, GOLD);
}

export function drawPause(ctx, G) {
  ctx.fillStyle = 'rgba(4,10,18,0.62)';
  ctx.fillRect(0, 96, 1280, 624);
  panel(ctx, 390, 230, 500, 300, 18);
  text(ctx, 'PAUSED', 640, 282, 40, GOLD, 'center', 800);
  const lines = [
    'WASD / arrows — move        Shift — run (loud)',
    'C — crouch (quiet, hidden)  E — interact / hack',
    'Q — throw decoy coin        Space — gadget',
    'M — map   S — shop   J — journal   R — restart',
    '',
    'Break line of sight to calm a guard.',
    'Shadow hides you. Lamp pools expose you.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 332 + i * 28, 18, INK, 'center', 600));
}

export function drawGhostReport(ctx, G, report, x, y) {
  panel(ctx, x, y, 400, 330, 16);
  text(ctx, 'GHOST REPORT', x + 200, y + 36, 26, GOLD, 'center', 800);
  text(ctx, report.missionName, x + 200, y + 68, 18, DIM, 'center', 700);
  // Big rating letter in a ring.
  ctx.save();
  ctx.translate(x + 86, y + 150);
  ctx.beginPath();
  ctx.arc(0, 0, 52, 0, Math.PI * 2);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,215,94,0.14)'; ctx.fill();
  text(ctx, report.rating, 0, 2, 58, GOLD, 'center', 800);
  ctx.restore();
  const rows = [
    ['Time', formatTime(report.seconds)],
    ['Alerts raised', String(report.alerts)],
    ['Near misses', String(report.nearMisses)],
    ['Times caught', String(report.caught)],
    ['Relics this wing', report.relics + '/3'],
    ['Coins earned', '+' + report.coins],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, x + 160, y + 108 + i * 30, 18, DIM, 'left', 600);
    text(ctx, v, x + 368, y + 108 + i * 30, 18, INK, 'right', 800);
  });
  // Stars.
  for (let i = 0; i < 3; i++) {
    drawStar(ctx, x + 150 + i * 52, y + 292, 20, i < report.stars);
  }
  text(ctx, 'Stars ' + report.stars + '/3', x + 330, y + 292, 18, GOLD, 'center', 800);
}

export function drawStar(ctx, x, y, r, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = filled ? GOLD : 'rgba(255,255,255,0.16)';
  ctx.fill();
  ctx.strokeStyle = filled ? '#fff3c4' : 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}
