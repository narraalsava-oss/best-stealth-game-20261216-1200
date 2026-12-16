// Vision cones that agree with line of sight: the wedge drawn on the floor
// is raycast against walls and cover, so a guard never sees through a hedge
// and the player can trust the picture. Calm amber, suspicious orange,
// alert red — the cone colour is the detection state.

import { angleDiff, clamp, dist } from './seeded-random.js';
import { FIELD } from './levels-glasshouse.js';

export function segmentHitsRect(x1, y1, x2, y2, r) {
  // Slab test: does the segment cross the rectangle interior?
  const dx = x2 - x1, dy = y2 - y1;
  let t0 = 0, t1 = 1;
  const slabs = [
    [-dx, x1 - r.x], [dx, r.x + r.w - x1],
    [-dy, y1 - r.y], [dy, r.y + r.h - y1],
  ];
  for (const [p, q] of slabs) {
    if (Math.abs(p) < 1e-9) { if (q < 0) return false; continue; }
    const t = q / p;
    if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
    else { if (t < t0) return false; if (t < t1) t1 = t; }
  }
  return t0 < t1 && t1 > 0.02 && t0 < 0.98;
}

export function lineOfSight(x1, y1, x2, y2, blockers) {
  for (const b of blockers) {
    if (segmentHitsRect(x1, y1, x2, y2, b)) return false;
  }
  return true;
}

function rayDistance(x, y, angle, maxDist, blockers) {
  const dx = Math.cos(angle), dy = Math.sin(angle);
  let best = maxDist;
  // Field bounds.
  const bounds = [
    { x: FIELD.x - 40, y: FIELD.y - 40, w: 40, h: FIELD.h + 80 },
    { x: FIELD.x + FIELD.w, y: FIELD.y - 40, w: 40, h: FIELD.h + 80 },
    { x: FIELD.x - 40, y: FIELD.y - 40, w: FIELD.w + 80, h: 40 },
    { x: FIELD.x - 40, y: FIELD.y + FIELD.h, w: FIELD.w + 80, h: 40 },
  ];
  for (const r of blockers.concat(bounds)) {
    // Ray vs rect (slab method), keep the nearest entry distance.
    let tmin = 0, tmax = best;
    if (Math.abs(dx) < 1e-9) { if (x < r.x || x > r.x + r.w) continue; }
    else {
      let ta = (r.x - x) / dx, tb = (r.x + r.w - x) / dx;
      if (ta > tb) { const tmp = ta; ta = tb; tb = tmp; }
      tmin = Math.max(tmin, ta); tmax = Math.min(tmax, tb);
      if (tmin > tmax) continue;
    }
    if (Math.abs(dy) < 1e-9) { if (y < r.y || y > r.y + r.h) continue; }
    else {
      let ta = (r.y - y) / dy, tb = (r.y + r.h - y) / dy;
      if (ta > tb) { const tmp = ta; ta = tb; tb = tmp; }
      tmin = Math.max(tmin, ta); tmax = Math.min(tmax, tb);
      if (tmin > tmax) continue;
    }
    if (tmin > 1 && tmin < best) best = tmin;
  }
  return best;
}

// Polygon points for one cone, clipped by cover. Cached per guard per frame
// by the renderer; 28 rays keeps edges smooth and cheap.
export function conePolygon(x, y, facing, range, halfAngle, blockers) {
  const rays = 28;
  const pts = [{ x, y }];
  for (let i = 0; i <= rays; i++) {
    const a = facing - halfAngle + (2 * halfAngle * i) / rays;
    const d = rayDistance(x, y, a, range, blockers);
    pts.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d });
  }
  return pts;
}

// How strongly a watcher sees the player right now: 0 = unseen, 1 = point
// blank in bright light. Distance, light, crouching and cloak all shrink it;
// a small proximity pocket catches players hugging a guard's back.
export function sightStrength(watcher, player, blockers, lightLevel, opts) {
  const d = dist(watcher.x, watcher.y, player.x, player.y);
  const range = watcher.range * (opts.rangeScale || 1);
  if (d > range + 30) return 0;
  if (!lineOfSight(watcher.x, watcher.y, player.x, player.y, blockers)) return 0;
  if (opts.cloaked) return 0;
  const toPlayer = Math.atan2(player.y - watcher.y, player.x - watcher.x);
  const inCone = angleDiff(toPlayer, watcher.facing) <= watcher.halfAngle;
  const proximity = d < 46; // felt, not seen: brushing past a guard
  if (!inCone && !proximity) return 0;
  let s = 1 - clamp(d / range, 0, 1) * 0.72;
  s *= 0.35 + 0.85 * lightLevel;            // shadow hides, lamp pools expose
  if (player.crouching) s *= 0.55;
  if (player.running) s *= 1.25;
  if (proximity && !inCone) s = Math.max(s, 0.8);
  return clamp(s, 0, 1);
}

export function coneColour(state, suspicion) {
  if (state === 'alert') return 'rgba(255,64,64,0.34)';
  if (state === 'search' || suspicion > 55) return 'rgba(255,140,40,0.32)';
  if (suspicion > 12) return 'rgba(255,190,60,0.30)';
  return 'rgba(255,214,110,0.24)';
}
