// Light and noise: the two senses that are not eyes. Lamp pools expose the
// burglar (HIDDEN / DIM / EXPOSED on the HUD), footsteps ring out across the
// floor — gravel loud, moss silent, water masking — and thrown decoy coins
// pull guards toward the clink.

import { clamp, dist } from './seeded-random.js';
import { lineOfSight } from './vision-cones.js';

export function surfaceAt(mission, x, y) {
  let found = 'tile';
  for (const s of mission.surfaces) {
    if (x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h) found = s.kind;
  }
  return found;
}

// 0 = deep shadow, 1 = standing in a lamp pool. Lantern guards carry their
// own pool, and a dimmed lamp (gadget) only glows at a third strength.
export function lightAt(G, x, y) {
  let level = 0.08;
  for (const lamp of G.mission.lamps) {
    const d = dist(x, y, lamp.x, lamp.y);
    const strength = lamp.dimmed > 0 ? 0.3 : 1;
    if (d < lamp.r) level = Math.max(level, strength * (1 - d / lamp.r) * 1.15);
  }
  for (const g of G.guards) {
    if (g.kind !== 'lantern') continue;
    const d = dist(x, y, g.x, g.y);
    if (d < 150) level = Math.max(level, (1 - d / 150) * 0.95);
  }
  if (G.smokeAt && dist(x, y, G.smokeAt.x, G.smokeAt.y) < 130) level *= 0.25;
  return clamp(level, 0, 1);
}

export function lightLabel(level) {
  if (level < 0.30) return 'HIDDEN';
  if (level < 0.62) return 'DIM';
  return 'EXPOSED';
}

const SURFACE_NOISE = { gravel: 1.7, tile: 1.0, water: 0.45, moss: 0.3 };

// Radius a footstep carries, by stance and floor. Soft Shoes shrink it.
export function noiseRadius(G, player) {
  const base = player.crouching ? 26 : player.running ? 190 : 92;
  const surface = surfaceAt(G.mission, player.x, player.y);
  const shoes = 1 - 0.22 * (G.profile.gadgets.shoes || 0);
  return base * SURFACE_NOISE[surface] * shoes;
}

// A noise event: guards inside the ring (walls muffle it) investigate.
export function emitNoise(G, x, y, radius, kind) {
  G.rings.push({ x, y, r: 6, maxR: radius, kind: kind || 'step', life: 0 });
  for (const g of G.guards) {
    const d = dist(x, y, g.x, g.y);
    const muffled = lineOfSight(x, y, g.x, g.y, G.blockers) ? 1 : 0.45;
    if (d < radius * muffled && g.state !== 'alert') {
      g.heard = { x, y };
      g.suspicion = Math.max(g.suspicion, kind === 'decoy' ? 46 : 34);
    }
  }
}

export function updateRings(G, dt) {
  for (const ring of G.rings) {
    ring.life += dt;
    ring.r += dt * 260;
  }
  G.rings = G.rings.filter((r) => r.r < r.maxR && r.life < 1.1);
}

// Decoy coins arc toward the mouse and clink where they land.
export function throwDecoy(G, tx, ty) {
  if (G.profile.decoys <= 0) return false;
  G.profile.decoys -= 1;
  G.decoysInFlight.push({
    x: G.player.x, y: G.player.y, sx: G.player.x, sy: G.player.y,
    tx, ty, t: 0, dur: Math.max(0.25, dist(G.player.x, G.player.y, tx, ty) / 620),
  });
  return true;
}

export function updateDecoys(G, dt, onLand) {
  for (const d of G.decoysInFlight) {
    d.t += dt;
    const k = clamp(d.t / d.dur, 0, 1);
    d.x = d.sx + (d.tx - d.sx) * k;
    d.y = d.sy + (d.ty - d.sy) * k - Math.sin(k * Math.PI) * 46;
    if (k >= 1 && !d.landed) {
      d.landed = true;
      emitNoise(G, d.tx, d.ty, 250, 'decoy');
      G.sparkles.push({ x: d.tx, y: d.ty, life: 0, kind: 'clink' });
      if (onLand) onLand(d);
    }
  }
  G.decoysInFlight = G.decoysInFlight.filter((d) => !d.landed);
}
