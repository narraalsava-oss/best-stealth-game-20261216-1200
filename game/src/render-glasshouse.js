// Rendering the moonlit glasshouse: layered illustrated night scene — glass
// roof arcs, moon and stars, foliage silhouettes, tiled paths, lamp pools
// that show safe ground, cover you can read at a glance, bright-uniformed
// guards against the dark floor, and the burglar's violet cloak and scarf.
// Everything procedural canvas; decoration is seeded per mission.

import { FIELD } from './levels-glasshouse.js';
import { conePolygon, coneColour } from './vision-cones.js';
import { GUARD_KINDS, stateMark } from './guard-ai.js';
import { drawRelicIcon, RELICS } from './journal-relics.js';
import { pill, text, GOLD } from './hud-and-panels.js';
import { makeRng, hashString, clamp } from './seeded-random.js';

export function buildDecor(missionIndex) {
  const rng = makeRng(hashString('velvet-hour-wing-' + missionIndex));
  const stars = [], leaves = [], petals = [];
  for (let i = 0; i < 130; i++) stars.push({ x: rng() * 1280, y: 96 + rng() * 624, r: 0.8 + rng() * 1.8, tw: rng() * 6.28 });
  for (let i = 0; i < 90; i++) leaves.push({ x: FIELD.x + rng() * FIELD.w, y: FIELD.y + rng() * FIELD.h, r: 5 + rng() * 13, a: rng() * 6.28 });
  for (let i = 0; i < 70; i++) petals.push({ x: FIELD.x + rng() * FIELD.w, y: FIELD.y + rng() * FIELD.h, r: 2 + rng() * 3 });
  return { stars, leaves, petals };
}

// Small deterministic hash-noise for texture inside one rectangle.
function speck(seed, i) {
  const v = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

function drawBackdrop(ctx, G) {
  const grad = ctx.createLinearGradient(0, 96, 0, 720);
  grad.addColorStop(0, '#0a1c30');
  grad.addColorStop(0.55, '#0d2738');
  grad.addColorStop(1, '#081826');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 96, 1280, 624);
  // Moon, top right, behind the glass.
  const moon = ctx.createRadialGradient(1186, 150, 8, 1186, 150, 90);
  moon.addColorStop(0, 'rgba(255,246,214,0.95)');
  moon.addColorStop(0.32, 'rgba(255,240,200,0.55)');
  moon.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = moon;
  ctx.beginPath(); ctx.arc(1186, 150, 90, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fdf3d0';
  ctx.beginPath(); ctx.arc(1186, 150, 27, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(214,196,150,0.7)';
  ctx.beginPath(); ctx.arc(1176, 142, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(1196, 160, 4.5, 0, Math.PI * 2); ctx.fill();
  // Stars twinkling through the roof.
  for (const s of G.decor.stars) {
    const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(G.time * 1.7 + s.tw));
    ctx.fillStyle = 'rgba(220,238,255,' + a.toFixed(3) + ')';
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }
}

function drawFloor(ctx, G) {
  // Checkerboard stone tiles in deep teal.
  const tile = 64;
  for (let ty = 0; ty < FIELD.h / tile; ty++) {
    for (let tx = 0; tx < FIELD.w / tile; tx++) {
      const x = FIELD.x + tx * tile, y = FIELD.y + ty * tile;
      ctx.fillStyle = (tx + ty) % 2 === 0 ? '#14344a' : '#11304a';
      ctx.fillRect(x, y, Math.min(tile, FIELD.x + FIELD.w - x), Math.min(tile, FIELD.y + FIELD.h - y));
    }
  }
  ctx.strokeStyle = 'rgba(140,200,220,0.10)';
  ctx.lineWidth = 1;
  for (let x = FIELD.x; x <= FIELD.x + FIELD.w; x += tile) {
    ctx.beginPath(); ctx.moveTo(x, FIELD.y); ctx.lineTo(x, FIELD.y + FIELD.h); ctx.stroke();
  }
  for (let y = FIELD.y; y <= FIELD.y + FIELD.h; y += tile) {
    ctx.beginPath(); ctx.moveTo(FIELD.x, y); ctx.lineTo(FIELD.x + FIELD.w, y); ctx.stroke();
  }
  // Fallen petals and leaf shadows scattered on the stone.
  for (const p of G.decor.petals) {
    ctx.fillStyle = 'rgba(244,164,200,0.35)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r + 2, p.r, p.x, 0, Math.PI * 2); ctx.fill();
  }
  for (const leaf of G.decor.leaves) {
    ctx.fillStyle = 'rgba(10,40,34,0.35)';
    ctx.beginPath(); ctx.ellipse(leaf.x, leaf.y, leaf.r, leaf.r * 0.55, leaf.a, 0, Math.PI * 2); ctx.fill();
  }
  // Surfaces: gravel loud, moss silent, water masking.
  for (const s of G.mission.surfaces) {
    if (s.kind === 'gravel') {
      ctx.fillStyle = 'rgba(196,164,110,0.55)';
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.fillStyle = 'rgba(240,220,180,0.8)';
      for (let i = 0; i < s.w * s.h / 900; i++) {
        ctx.beginPath();
        ctx.arc(s.x + speck(s.x + s.y, i) * s.w, s.y + speck(s.y, i + 40) * s.h, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (s.kind === 'moss') {
      ctx.fillStyle = 'rgba(34,96,58,0.55)';
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.fillStyle = 'rgba(90,180,110,0.5)';
      for (let i = 0; i < s.w * s.h / 1400; i++) {
        ctx.beginPath();
        ctx.arc(s.x + speck(s.x, i + 9) * s.w, s.y + speck(s.y + 3, i) * s.h, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (s.kind === 'water') {
      const grad = ctx.createLinearGradient(s.x, s.y, s.x, s.y + s.h);
      grad.addColorStop(0, 'rgba(46,130,180,0.75)');
      grad.addColorStop(1, 'rgba(24,84,140,0.85)');
      ctx.fillStyle = grad;
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.strokeStyle = 'rgba(190,235,255,0.55)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 7; i++) {
        const wy = s.y + 6 + speck(s.x + 7, i) * (s.h - 12);
        const wx = s.x + speck(s.y + 1, i + 20) * (s.w - 70);
        const drift = Math.sin(G.time * 1.6 + i * 2.2) * 7;
        ctx.beginPath();
        ctx.moveTo(wx + drift, wy);
        ctx.quadraticCurveTo(wx + 18 + drift, wy - 4, wx + 38 + drift, wy);
        ctx.stroke();
      }
    }
  }
  // Brass frame of the wing.
  ctx.strokeStyle = '#8a6a2f';
  ctx.lineWidth = 6;
  ctx.strokeRect(FIELD.x - 3, FIELD.y - 3, FIELD.w + 6, FIELD.h + 6);
  ctx.strokeStyle = 'rgba(255,215,94,0.7)';
  ctx.lineWidth = 2;
  ctx.strokeRect(FIELD.x + 2, FIELD.y + 2, FIELD.w - 4, FIELD.h - 4);
}

function drawLampPools(ctx, G) {
  for (const lamp of G.mission.lamps) {
    const strength = lamp.dimmed > 0 ? 0.28 : 1;
    const grad = ctx.createRadialGradient(lamp.x, lamp.y, 6, lamp.x, lamp.y, lamp.r);
    grad.addColorStop(0, 'rgba(255,196,92,' + (0.42 * strength).toFixed(3) + ')');
    grad.addColorStop(0.65, 'rgba(255,170,70,' + (0.18 * strength).toFixed(3) + ')');
    grad.addColorStop(1, 'rgba(255,170,70,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(lamp.x, lamp.y, lamp.r, 0, Math.PI * 2); ctx.fill();
  }
}

function drawLampPosts(ctx, G) {
  for (const lamp of G.mission.lamps) {
    ctx.save();
    ctx.translate(lamp.x, lamp.y);
    ctx.fillStyle = '#2c2118';
    ctx.fillRect(-3, -4, 6, 20);
    const glow = lamp.dimmed > 0 ? 0.35 : 1;
    const grad = ctx.createRadialGradient(0, -12, 2, 0, -12, 26);
    grad.addColorStop(0, 'rgba(255,230,160,' + (0.95 * glow) + ')');
    grad.addColorStop(1, 'rgba(255,190,80,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(0, -12, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = lamp.dimmed > 0 ? '#8a7a55' : '#ffe9a8';
    ctx.beginPath(); ctx.arc(0, -12, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5a4322';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-11, -20); ctx.lineTo(0, -30); ctx.lineTo(11, -20);
    ctx.stroke();
    ctx.restore();
  }
}

function drawPatrolRoutes(ctx, G) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.38)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([7, 8]);
  for (const g of G.guards) {
    ctx.beginPath();
    g.route.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    if (g.route.length > 2) ctx.closePath();
    ctx.stroke();
    for (const [x, y] of g.route) {
      ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill();
    }
  }
  ctx.restore();
}

function drawCones(ctx, G) {
  const watchers = G.cameras.concat(G.guards);
  for (const w of watchers) {
    if (w.kind === 'camera' && w.disabled > 0) continue;
    const pts = conePolygon(w.x, w.y, w.facing, w.range, w.halfAngle, G.blockers);
    ctx.beginPath();
    pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
    ctx.closePath();
    ctx.fillStyle = w.kind === 'camera'
      ? (w.suspicion > 30 ? 'rgba(255,120,90,0.30)' : 'rgba(110,220,255,0.22)')
      : coneColour(w.state, w.suspicion);
    ctx.fill();
    ctx.strokeStyle = w.kind === 'camera' ? 'rgba(160,235,255,0.5)' : 'rgba(255,220,140,0.45)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
}

function drawCover(ctx, G) {
  for (const b of G.mission.cover) {
    ctx.save();
    // Soft shadow under every piece of cover.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(b.x + b.w / 2 + 5, b.y + b.h + 4, b.w / 2, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    if (b.kind === 'planter') {
      ctx.fillStyle = '#5d3d22';
      ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 8); ctx.fill();
      ctx.fillStyle = '#7a5230';
      ctx.beginPath(); ctx.roundRect(b.x + 4, b.y + 4, b.w - 8, b.h - 8, 6); ctx.fill();
      ctx.fillStyle = '#2e1d12';
      ctx.beginPath(); ctx.roundRect(b.x + 10, b.y + 10, b.w - 20, b.h - 20, 5); ctx.fill();
      const n = Math.floor((b.w * b.h) / 620);
      for (let i = 0; i < n; i++) {
        const lx = b.x + 14 + speck(b.x, i) * (b.w - 28);
        const ly = b.y + 12 + speck(b.y, i + 30) * (b.h - 24);
        ctx.fillStyle = i % 3 === 0 ? '#2f7d4f' : '#256b42';
        ctx.beginPath(); ctx.arc(lx, ly, 10 + speck(i, b.x) * 7, 0, Math.PI * 2); ctx.fill();
        if (i % 4 === 0) {
          ctx.fillStyle = i % 8 === 0 ? '#ffd7ec' : '#f28bbd';
          for (let p = 0; p < 5; p++) {
            const a = (p / 5) * Math.PI * 2;
            ctx.beginPath();
            ctx.arc(lx + Math.cos(a) * 5, ly + Math.sin(a) * 5, 4.2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#ffe9a8';
          ctx.beginPath(); ctx.arc(lx, ly, 3, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else if (b.kind === 'hedge') {
      ctx.fillStyle = '#17452e';
      ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 16); ctx.fill();
      const n = Math.floor((b.w * b.h) / 380);
      for (let i = 0; i < n; i++) {
        const lx = b.x + 10 + speck(b.x + 5, i) * (b.w - 20);
        const ly = b.y + 10 + speck(b.y + 5, i + 17) * (b.h - 20);
        ctx.fillStyle = ['#1f5c3a', '#2a7048', '#1a4f32'][i % 3];
        ctx.beginPath(); ctx.arc(lx, ly, 9 + speck(i, b.y) * 8, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,183,213,0.85)';
      for (let i = 0; i < n / 5; i++) {
        ctx.beginPath();
        ctx.arc(b.x + 12 + speck(b.x, i + 60) * (b.w - 24), b.y + 12 + speck(b.y, i + 60) * (b.h - 24), 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (b.kind === 'fountain') {
      const { cx, cy, r } = b;
      ctx.fillStyle = '#7d8b96';
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#9fb2bd';
      ctx.beginPath(); ctx.arc(cx, cy, r - 7, 0, Math.PI * 2); ctx.fill();
      const grad = ctx.createRadialGradient(cx - r / 3, cy - r / 3, 6, cx, cy, r - 12);
      grad.addColorStop(0, '#5fb6d9');
      grad.addColorStop(1, '#1d6f9e');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(cx, cy, r - 13, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(220,245,255,0.65)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const rr = ((G.time * 22 + i * (r / 3)) % (r - 16)) + 8;
        ctx.globalAlpha = 0.55 * (1 - rr / r);
        ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // Central spout and falling arcs.
      ctx.fillStyle = '#c8d6de';
      ctx.beginPath(); ctx.arc(cx, cy, 11, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(210,240,255,0.8)';
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + G.time * 0.25;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 4);
        ctx.quadraticCurveTo(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55 - 16,
          cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.arc(cx, cy - 8, 5, 0, Math.PI * 2); ctx.fill();
    } else if (b.kind === 'statue') {
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      ctx.fillStyle = '#6d7a85';
      ctx.beginPath(); ctx.roundRect(b.x + 4, b.y + b.h - 16, b.w - 8, 14, 4); ctx.fill();
      ctx.fillStyle = '#aebfca';
      ctx.beginPath();
      ctx.moveTo(cx - 15, cy + 16);
      ctx.quadraticCurveTo(cx - 12, cy - 12, cx, cy - 16);
      ctx.quadraticCurveTo(cx + 12, cy - 12, cx + 15, cy + 16);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(cx, cy - 20, 9, 0, Math.PI * 2); ctx.fill();
      // Raised arm holding a small lantern of stone.
      ctx.strokeStyle = '#aebfca';
      ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx + 8, cy - 6); ctx.lineTo(cx + 22, cy - 20); ctx.stroke();
      ctx.fillStyle = '#d7e5ec';
      ctx.beginPath(); ctx.arc(cx + 24, cy - 22, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(90,160,110,0.7)';
      ctx.beginPath(); ctx.arc(cx - 12, cy + 12, 7, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 13, cy + 14, 6, 0, Math.PI * 2); ctx.fill();
    } else if (b.kind === 'wall') {
      ctx.fillStyle = 'rgba(120,190,225,0.30)';
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = '#c9a24d';
      ctx.lineWidth = 3;
      ctx.strokeRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = 'rgba(255,230,170,0.55)';
      ctx.lineWidth = 1.6;
      const step = b.w > b.h ? 44 : 44;
      for (let d = step; d < Math.max(b.w, b.h); d += step) {
        ctx.beginPath();
        if (b.w > b.h) { ctx.moveTo(b.x + d, b.y); ctx.lineTo(b.x + d, b.y + b.h); }
        else { ctx.moveTo(b.x, b.y + d); ctx.lineTo(b.x + b.w, b.y + d); }
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

function drawObjectives(ctx, G) {
  const m = G.mission;
  // Entrance: a moonlit arch where you slipped in.
  ctx.save();
  ctx.translate(m.entrance.x, m.entrance.y);
  ctx.fillStyle = 'rgba(150,210,255,0.20)';
  ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(170,225,255,0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 6, 24, Math.PI, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-24, 6); ctx.lineTo(-24, 24); ctx.moveTo(24, 6); ctx.lineTo(24, 24); ctx.stroke();
  ctx.restore();
  pill(ctx, 'ENTRANCE', m.entrance.x, m.entrance.y - 44, '#a8dcff');

  // Exit door: red-locked until the vault is open, then green and pulsing.
  const open = G.vaultOpen;
  ctx.save();
  ctx.translate(m.exit.x, m.exit.y);
  const pulse = open ? 0.65 + 0.35 * Math.sin(G.time * 4) : 0.4;
  ctx.fillStyle = open ? 'rgba(80,230,150,' + (0.28 * pulse + 0.12) + ')' : 'rgba(255,90,90,0.16)';
  ctx.beginPath(); ctx.arc(0, 0, 38, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath(); ctx.roundRect(-24, -34, 48, 68, 10); ctx.fill();
  ctx.fillStyle = open ? '#1f7a4d' : '#7a2e35';
  ctx.beginPath(); ctx.roundRect(-19, -29, 38, 58, 8); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(-19, -29, 38, 58, 8); ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(11, 0, 4.5, 0, Math.PI * 2); ctx.fill();
  if (!open) {
    ctx.strokeStyle = '#ffd7d7'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, -6, 9, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#ffd7d7';
    ctx.beginPath(); ctx.roundRect(-11, -6, 22, 18, 4); ctx.fill();
    ctx.fillStyle = '#7a2e35';
    ctx.beginPath(); ctx.arc(0, 3, 4, 0, Math.PI * 2); ctx.fill();
  } else {
    text(ctx, '➜', 0, 0, 30, '#d9ffe8', 'center', 800);
  }
  ctx.restore();
  pill(ctx, open ? 'EXIT — GO!' : 'EXIT', m.exit.x, m.exit.y - 52, open ? '#7fe3b1' : '#ffb3b3');

  // Keycard on its pedestal.
  if (!G.hasKeycard && !G.vaultOpen) {
    const k = m.keycard;
    ctx.save();
    ctx.translate(k.x, k.y);
    ctx.fillStyle = '#5a4a6d';
    ctx.beginPath(); ctx.roundRect(-20, 8, 40, 22, 5); ctx.fill();
    ctx.fillStyle = '#7a6694';
    ctx.beginPath(); ctx.roundRect(-24, 2, 48, 10, 4); ctx.fill();
    const bob = Math.sin(G.time * 3) * 4;
    ctx.rotate(-0.28);
    ctx.fillStyle = '#ffd75e';
    ctx.beginPath(); ctx.roundRect(-21, -26 + bob, 42, 27, 5); ctx.fill();
    ctx.fillStyle = '#8a6a1d';
    ctx.fillRect(-21, -18 + bob, 42, 6);
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(11, -6 + bob, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    pill(ctx, 'KEYCARD', k.x, k.y < 210 ? k.y + 56 : k.y - 52, GOLD);
  }

  // The relic vault: a brass-ringed safe with the wing's treasure inside.
  const v = m.vault;
  ctx.save();
  ctx.translate(v.x, v.y);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(4, 44, 52, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#24384a';
  ctx.beginPath(); ctx.roundRect(-48, -46, 96, 92, 12); ctx.fill();
  ctx.strokeStyle = '#c9a24d'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(-48, -46, 96, 92, 12); ctx.stroke();
  if (G.vaultOpen) {
    const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
    grad.addColorStop(0, 'rgba(255,240,190,0.95)');
    grad.addColorStop(1, 'rgba(255,200,90,0.15)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2); ctx.fill();
    // The moon-orchid inside.
    ctx.fillStyle = '#f28bbd';
    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 13, Math.sin(a) * 13, 11, 6, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fillStyle = '#31495e'; ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 4; ctx.stroke();
    ctx.save();
    ctx.rotate(G.time * 0.15);
    ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
      ctx.lineTo(Math.cos(a) * 28, Math.sin(a) * 28);
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = GOLD;
    ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 42, Math.sin(a) * 42, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  // Label below the safe when it sits near the top of the wing.
  pill(ctx, G.vaultOpen ? 'VAULT OPEN' : 'VAULT', v.x, v.y < 230 ? v.y + 72 : v.y - 68, GOLD);

  // Hidden relics and coin piles.
  G.relicPickups.forEach((pickup, i) => {
    if (pickup.taken) return;
    const relic = RELICS[G.missionIndex * 3 + i];
    const bob = Math.sin(G.time * 2.6 + i * 2.1) * 4;
    ctx.fillStyle = 'rgba(255,240,200,0.20)';
    ctx.beginPath(); ctx.arc(pickup.x, pickup.y + bob, 24, 0, Math.PI * 2); ctx.fill();
    drawRelicIcon(ctx, pickup.x, pickup.y + bob, 36, relic.rarity, true);
  });
  for (const pile of G.coinPickups) {
    if (pile.taken) continue;
    ctx.save();
    ctx.translate(pile.x, pile.y);
    for (const [dx, dy] of [[-10, 4], [0, -4], [11, 4], [-4, 9], [6, 9]]) {
      ctx.fillStyle = '#e8b93c';
      ctx.beginPath(); ctx.arc(dx, dy, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd75e';
      ctx.beginPath(); ctx.arc(dx, dy - 1.5, 6.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

function drawGuard(ctx, G, g) {
  const stats = GUARD_KINDS[g.kind];
  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(3, 16, 18, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(g.facing);
  // Shoulders and bright coat, readable against the dark floor.
  ctx.fillStyle = stats.coat;
  ctx.beginPath(); ctx.ellipse(0, 0, 17, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = stats.trim;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 0, 17, 15, 0, 0, Math.PI * 2); ctx.stroke();
  // Coat tails behind, belt stripe, epaulettes.
  ctx.fillStyle = stats.coat;
  ctx.beginPath();
  ctx.moveTo(-12, -10); ctx.lineTo(-24, -6); ctx.lineTo(-24, 6); ctx.lineTo(-12, 10);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = stats.trim;
  ctx.fillRect(-4, -14, 5, 28);
  ctx.beginPath(); ctx.arc(2, -14, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(2, 14, 5.5, 0, Math.PI * 2); ctx.fill();
  // Head and cap peak toward facing.
  ctx.fillStyle = '#f2c99a';
  ctx.beginPath(); ctx.arc(3, 0, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = stats.coat;
  ctx.beginPath(); ctx.arc(1, 0, 10.5, Math.PI * 0.55, Math.PI * 1.45); ctx.fill();
  ctx.fillStyle = '#20242c';
  ctx.beginPath(); ctx.ellipse(12, 0, 6, 8, 0, 0, Math.PI * 2); ctx.fill();
  if (g.kind === 'lantern') {
    // The carried lantern: a warm pool that lights shadow.
    const grad = ctx.createRadialGradient(24, 14, 2, 24, 14, 34);
    grad.addColorStop(0, 'rgba(255,226,150,0.9)');
    grad.addColorStop(1, 'rgba(255,190,80,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(24, 14, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(24, 14, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5a4322'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(24, 14, 9, 0, Math.PI * 2); ctx.stroke();
  }
  if (g.kind === 'captain') {
    ctx.strokeStyle = '#20242c';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-8, -12); ctx.lineTo(-20, -26); ctx.stroke();
    ctx.fillStyle = '#ff5252';
    ctx.beginPath(); ctx.arc(-20, -26, 3.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  if (g.kind === 'captain') text(ctx, '★', g.x, g.y - 40, 22, GOLD, 'center', 800);
  drawSuspicion(ctx, g.x, g.y - 34, g);
}

function drawSuspicion(ctx, x, y, watcher) {
  const mark = stateMark(watcher);
  if (watcher.suspicion > 2 || mark) {
    ctx.beginPath();
    ctx.roundRect(x - 24, y, 48, 9, 4.5);
    ctx.fillStyle = 'rgba(8,16,26,0.85)';
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(x - 22, y + 2, Math.max(4, 44 * clamp(watcher.suspicion, 0, 100) / 100), 5, 2.5);
    ctx.fillStyle = watcher.suspicion > 65 ? '#ff5252' : watcher.suspicion > 30 ? '#fb8c00' : '#ffd75e';
    ctx.fill();
  }
  if (mark) {
    const colour = mark === '!' ? '#ff5252' : '#ffd75e';
    ctx.beginPath();
    ctx.arc(x + 30, y - 8, 13, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(8,16,26,0.9)';
    ctx.fill();
    ctx.strokeStyle = colour; ctx.lineWidth = 2.4; ctx.stroke();
    text(ctx, mark, x + 30, y - 7, 20, colour, 'center', 800);
  }
}

function drawCamera(ctx, G, cam) {
  ctx.save();
  ctx.translate(cam.x, cam.y);
  ctx.fillStyle = '#26313c';
  ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#6ec3ff'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.stroke();
  ctx.rotate(cam.facing);
  ctx.fillStyle = cam.disabled > 0 ? '#546e7a' : '#2a9db8';
  ctx.beginPath(); ctx.roundRect(-6, -10, 28, 20, 6); ctx.fill();
  ctx.fillStyle = cam.disabled > 0 ? '#37474f' : (cam.suspicion > 30 ? '#ff5252' : '#b3e5fc');
  ctx.beginPath(); ctx.arc(19, 0, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (cam.disabled > 0) {
    text(ctx, 'LOOPED ' + Math.ceil(cam.disabled) + 's', cam.x, cam.y - 30, 16, '#8fd8ff', 'center', 800);
  } else {
    drawSuspicion(ctx, cam.x, cam.y - 34, cam);
  }
}

function drawPlayer(ctx, G) {
  const p = G.player;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.ellipse(3, 15, 17, 7, 0, 0, Math.PI * 2); ctx.fill();
  if (G.cloakTimer > 0) ctx.globalAlpha = 0.38;
  // Aim line toward the mouse, for decoy throws.
  ctx.strokeStyle = 'rgba(255,215,94,0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 7]);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(p.aim) * 52, Math.sin(p.aim) * 52);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.rotate(p.facing);
  const squash = p.crouching ? 0.82 : 1;
  ctx.scale(1.22, 1.22 * squash);
  // Violet cloak sweeping behind.
  const sway = Math.sin(G.time * (p.moving ? 9 : 2.2)) * 3;
  ctx.fillStyle = '#4a2a7a';
  ctx.beginPath();
  ctx.moveTo(8, -13);
  ctx.quadraticCurveTo(-16, -16 + sway, -27, -4 + sway);
  ctx.quadraticCurveTo(-20, 4, -27, 12 - sway);
  ctx.quadraticCurveTo(-12, 16, 8, 13);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#b388ff';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  // Body and hood.
  ctx.fillStyle = '#5e35a0';
  ctx.beginPath(); ctx.ellipse(0, 0, 15, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f6d7b8';
  ctx.beginPath(); ctx.arc(5, 0, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3d2166';
  ctx.beginPath(); ctx.arc(2, 0, 10, Math.PI * 0.5, Math.PI * 1.5); ctx.fill();
  // Magenta scarf, the burglar's signature.
  ctx.strokeStyle = '#ff4f9a';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-2, 6);
  ctx.quadraticCurveTo(-16, 14 + sway, -26, 10 + sway * 1.6);
  ctx.stroke();
  ctx.fillStyle = '#ff4f9a';
  ctx.beginPath(); ctx.arc(0, 7, 5, 0, Math.PI * 2); ctx.fill();
  // Keycard in hand once lifted.
  if (G.hasKeycard) {
    ctx.fillStyle = GOLD;
    ctx.save();
    ctx.translate(16, 10);
    ctx.rotate(0.4);
    ctx.beginPath(); ctx.roundRect(-9, -6, 18, 12, 3); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  // Stance label so crouch/run reads at a glance.
  if (p.crouching) pill(ctx, 'CROUCHED · QUIET', p.x, p.y - 42, '#7fe3b1');
  else if (p.running && p.moving) pill(ctx, 'RUNNING · LOUD', p.x, p.y - 42, '#ff8a8a');
  if (G.cloakTimer > 0) pill(ctx, 'CLOAKED ' + G.cloakTimer.toFixed(1) + 's', p.x, p.y + 44, '#c792ff');
}

function drawEffects(ctx, G) {
  // Noise rings rolling across the floor.
  for (const ring of G.rings) {
    const alpha = clamp(1 - ring.r / ring.maxR, 0, 1);
    ctx.strokeStyle = ring.kind === 'decoy'
      ? 'rgba(255,215,94,' + (0.75 * alpha).toFixed(3) + ')'
      : 'rgba(190,230,255,' + (0.5 * alpha).toFixed(3) + ')';
    ctx.lineWidth = ring.kind === 'decoy' ? 3.4 : 2.2;
    ctx.beginPath(); ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2); ctx.stroke();
  }
  // Decoy coins in flight.
  for (const d of G.decoysInFlight) {
    ctx.fillStyle = GOLD;
    ctx.beginPath(); ctx.arc(d.x, d.y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(d.x, d.y, 7, 0, Math.PI * 2); ctx.stroke();
  }
  // Sparkles: pickups, clinks, hacks.
  for (const s of G.sparkles) {
    const k = s.life / 0.8;
    if (k > 1) continue;
    ctx.save();
    ctx.translate(s.x, s.y - k * 26);
    ctx.globalAlpha = 1 - k;
    ctx.strokeStyle = s.kind === 'clink' ? GOLD : '#b3e5fc';
    ctx.lineWidth = 2.6;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + s.life * 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 5, Math.sin(a) * 5);
      ctx.lineTo(Math.cos(a) * (13 + k * 12), Math.sin(a) * (13 + k * 12));
      ctx.stroke();
    }
    ctx.restore();
  }
  // Smoke petals cloud.
  if (G.smokeAt) {
    for (let i = 0; i < 14; i++) {
      const a = speck(i, 3) * Math.PI * 2;
      const rr = speck(i, 8) * 105;
      const x = G.smokeAt.x + Math.cos(a) * rr + Math.sin(G.time * 1.4 + i) * 8;
      const y = G.smokeAt.y + Math.sin(a) * rr * 0.8;
      ctx.fillStyle = 'rgba(200,190,220,0.20)';
      ctx.beginPath(); ctx.arc(x, y, 34 + speck(i, 5) * 26, 0, Math.PI * 2); ctx.fill();
    }
    pill(ctx, 'SMOKE — SIGHT BROKEN', G.smokeAt.x, G.smokeAt.y - 128, '#d8c8ff');
  }
  // Last-known marker where guards are searching.
  for (const g of G.guards) {
    if (g.state !== 'search' || !g.searchTarget) continue;
    const t = g.searchTarget;
    ctx.strokeStyle = 'rgba(255,170,60,0.85)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.arc(t.x, t.y, 20 + Math.sin(G.time * 5) * 3, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, '?', t.x, t.y, 22, '#ffb74d', 'center', 800);
    break;
  }
}

function drawGlassRoof(ctx, G) {
  // Arched ribs of the glass roof over the whole wing.
  ctx.save();
  ctx.strokeStyle = 'rgba(160,215,245,0.20)';
  ctx.lineWidth = 5;
  for (let i = 0; i < 5; i++) {
    const cx = FIELD.x + (FIELD.w / 4) * i;
    ctx.beginPath();
    ctx.ellipse(cx, FIELD.y + FIELD.h + 190, FIELD.w / 4.6, FIELD.h + 190, 0, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,215,94,0.16)';
  ctx.lineWidth = 3;
  for (const fy of [0.22, 0.5, 0.78]) {
    ctx.beginPath();
    ctx.moveTo(FIELD.x, FIELD.y + FIELD.h * fy);
    ctx.quadraticCurveTo(640, FIELD.y + FIELD.h * fy - 46, FIELD.x + FIELD.w, FIELD.y + FIELD.h * fy);
    ctx.stroke();
  }
  // Foliage silhouettes framing the corners.
  ctx.fillStyle = 'rgba(8,34,28,0.62)';
  const corners = [[FIELD.x - 18, FIELD.y - 14], [FIELD.x + FIELD.w + 18, FIELD.y - 14], [FIELD.x - 18, FIELD.y + FIELD.h + 14], [FIELD.x + FIELD.w + 18, FIELD.y + FIELD.h + 14]];
  corners.forEach(([cx, cy], ci) => {
    for (let i = 0; i < 7; i++) {
      const a = speck(ci * 10 + i, 2) * Math.PI * 2;
      const rr = 14 + speck(i, ci + 4) * 44;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * rr * 0.8, cy + Math.sin(a) * rr * 0.55,
        19 + speck(i, 9) * 19, 11 + speck(i, 6) * 10, a, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.restore();
}

export function drawScene(ctx, G) {
  drawBackdrop(ctx, G);
  drawFloor(ctx, G);
  drawLampPools(ctx, G);
  drawPatrolRoutes(ctx, G);
  drawCones(ctx, G);
  drawObjectives(ctx, G);
  drawCover(ctx, G);
  drawLampPosts(ctx, G);
  for (const cam of G.cameras) drawCamera(ctx, G, cam);
  for (const g of G.guards) drawGuard(ctx, G, g);
  drawPlayer(ctx, G);
  drawEffects(ctx, G);
  drawGlassRoof(ctx, G);
}
