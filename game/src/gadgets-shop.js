// The burglar's atelier: eight gadgets, three levels each, bought with the
// coins lifted from the glasshouse. Every gadget changes how a wing plays —
// quieter shoes, longer cloak, looped cameras — never just a bigger number.

import { INK, DIM, GOLD, panel, text, pill } from './hud-and-panels.js';

export const GADGETS = [
  { id: 'shoes',   name: 'Soft Shoes',     icon: 'shoe',   prices: [60, 120, 220],  desc: 'Footsteps carry 22% less per level' },
  { id: 'decoys',  name: 'Decoy Coins',    icon: 'coin',   prices: [40, 80, 140],   desc: '+4 thrown coins, louder clink' },
  { id: 'smoke',   name: 'Smoke Petals',   icon: 'smoke',  prices: [90, 160, 260],  desc: 'Space: smoke cloud breaks sight' },
  { id: 'dimmer',  name: 'Lamp Dimmer',    icon: 'lamp',   prices: [80, 150, 240],  desc: 'Space near a lamp: dim it 20s' },
  { id: 'picks',   name: 'Lockpicks',      icon: 'pick',   prices: [70, 130, 210],  desc: 'Vault opens faster, keycard optional at Lv3' },
  { id: 'cloak',   name: 'Shadow Cloak',   icon: 'cloak',  prices: [140, 240, 380], desc: 'Space: unseen for 3s +1s per level' },
  { id: 'loop',    name: 'Camera Loop',    icon: 'camera', prices: [100, 180, 300], desc: 'Hacked cameras sleep 12s +8s per level' },
  { id: 'draught', name: 'Sprint Draught', icon: 'flask',  prices: [60, 110, 190],  desc: 'Run faster, crouch-walk quicker' },
];

export function gadgetLevel(G, id) {
  return G.profile.gadgets[id] || 0;
}

export function buyGadget(G, index) {
  const gadget = GADGETS[index];
  if (!gadget) return 'none';
  const level = gadgetLevel(G, gadget.id);
  if (level >= 3) return 'maxed';
  const price = gadget.prices[level];
  if (G.profile.coins < price) return 'poor';
  G.profile.coins -= price;
  G.profile.gadgets[gadget.id] = level + 1;
  if (gadget.id === 'decoys') G.profile.decoys += 4;
  return 'bought';
}

function drawGadgetIcon(ctx, icon, x, y, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  if (icon === 'shoe') {
    ctx.beginPath();
    ctx.moveTo(-22, 10); ctx.lineTo(14, 10); ctx.quadraticCurveTo(26, 10, 24, 0);
    ctx.quadraticCurveTo(8, -4, -2, -14); ctx.lineTo(-14, -14); ctx.lineTo(-18, 2);
    ctx.closePath(); ctx.fill();
  } else if (icon === 'coin') {
    ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(20,30,40,0.85)';
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = colour;
    ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
  } else if (icon === 'smoke') {
    for (const [dx, dy, r] of [[-14, 8, 12], [2, -4, 16], [16, 9, 11]]) {
      ctx.globalAlpha = 0.75;
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (icon === 'lamp') {
    ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(0, -8); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-14, 12); ctx.lineTo(-7, -10); ctx.lineTo(7, -10); ctx.lineTo(14, 12);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 18, 5, 0, Math.PI * 2); ctx.fill();
  } else if (icon === 'pick') {
    ctx.beginPath(); ctx.moveTo(-20, 16); ctx.lineTo(10, -14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10, -14); ctx.lineTo(20, -20); ctx.lineTo(14, -6); ctx.stroke();
    ctx.beginPath(); ctx.arc(-18, 18, 6, 0, Math.PI * 2); ctx.stroke();
  } else if (icon === 'cloak') {
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.quadraticCurveTo(22, -18, 18, 20);
    ctx.quadraticCurveTo(8, 12, 0, 22);
    ctx.quadraticCurveTo(-8, 12, -18, 20);
    ctx.quadraticCurveTo(-22, -18, 0, -24);
    ctx.fill();
  } else if (icon === 'camera') {
    ctx.beginPath(); ctx.roundRect(-20, -12, 30, 22, 5); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(10, -6); ctx.lineTo(24, -14); ctx.lineTo(24, 12); ctx.lineTo(10, 4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(20,30,40,0.9)';
    ctx.beginPath(); ctx.arc(-6, -1, 6, 0, Math.PI * 2); ctx.fill();
  } else if (icon === 'flask') {
    ctx.beginPath();
    ctx.moveTo(-5, -22); ctx.lineTo(5, -22); ctx.lineTo(5, -8);
    ctx.quadraticCurveTo(18, 4, 14, 16);
    ctx.quadraticCurveTo(0, 24, -14, 16);
    ctx.quadraticCurveTo(-18, 4, -5, -8);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function drawShop(ctx, G) {
  panel(ctx, 70, 118, 1140, 552, 18);
  text(ctx, 'THE BURGLAR’S ATELIER', 640, 156, 34, GOLD, 'center', 800);
  text(ctx, '8 gadgets · 3 levels each · press 1–8 to buy · S or Esc to return', 640, 190, 18, DIM, 'center', 600);
  pill(ctx, 'Coins ' + G.profile.coins + '   ·   Decoys ' + G.profile.decoys, 640, 226, GOLD);

  GADGETS.forEach((gadget, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 100 + col * 278, y = 258 + row * 196, w = 258, h = 178;
    const level = gadgetLevel(G, gadget.id);
    const maxed = level >= 3;
    const price = maxed ? null : gadget.prices[level];
    const afford = !maxed && G.profile.coins >= price;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 14);
    ctx.fillStyle = afford ? 'rgba(24,48,66,0.95)' : 'rgba(16,30,44,0.95)';
    ctx.fill();
    ctx.strokeStyle = afford ? 'rgba(255,215,94,0.8)' : 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Key number badge.
    ctx.beginPath(); ctx.arc(x + 26, y + 26, 16, 0, Math.PI * 2);
    ctx.fillStyle = GOLD; ctx.fill();
    text(ctx, String(i + 1), x + 26, y + 27, 19, '#14202e', 'center', 800);
    drawGadgetIcon(ctx, gadget.icon, x + w / 2, y + 48, level > 0 ? GOLD : '#8fb6c9');
    text(ctx, gadget.name, x + w / 2, y + 90, 21, INK, 'center', 800);
    // Wrap the description to two lines by hand-sized chunks.
    const words = gadget.desc.split(' ');
    let line1 = '', line2 = '';
    for (const word of words) {
      if ((line1 + ' ' + word).trim().length <= 26 && !line2) line1 = (line1 + ' ' + word).trim();
      else line2 = (line2 + ' ' + word).trim();
    }
    text(ctx, line1, x + w / 2, y + 112, 15, DIM, 'center', 600);
    if (line2) text(ctx, line2, x + w / 2, y + 130, 15, DIM, 'center', 600);
    // Level pips + price.
    for (let p = 0; p < 3; p++) {
      ctx.beginPath();
      ctx.arc(x + 34 + p * 24, y + h - 24, 8, 0, Math.PI * 2);
      ctx.fillStyle = p < level ? GOLD : 'rgba(255,255,255,0.16)';
      ctx.fill();
    }
    text(ctx, 'Lv ' + level + '/3', x + 118, y + h - 24, 16, DIM, 'left', 700);
    text(ctx, maxed ? 'MAXED' : price + ' coins', x + w - 16, y + h - 24, 18,
      maxed ? '#7fe3b1' : afford ? GOLD : '#ff8a8a', 'right', 800);
  });
}
