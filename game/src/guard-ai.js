// Guard brains: learnable patrols, graduated suspicion (never binary),
// search at the last-known spot rather than reading the player's position,
// and a recovery path — break line of sight and the watch calms down.
// Four kinds: Patrol, Lantern (wide cone, carries light), Captain (fast
// suspicion, radios the alarm), plus sweeping hackable Cameras.

import { angleDiff, angleLerp, clamp, dist } from './seeded-random.js';
import { sightStrength } from './vision-cones.js';
import { FIELD } from './levels-glasshouse.js';

export const GUARD_KINDS = {
  patrol:  { label: 'Patrol',  range: 235, halfAngle: 0.62, speed: 74,  fill: 62,  coat: '#c63b4e', trim: '#ffe9c9' },
  lantern: { label: 'Lantern', range: 265, halfAngle: 0.86, speed: 64,  fill: 56,  coat: '#e07b2a', trim: '#fff3d6' },
  captain: { label: 'Captain', range: 255, halfAngle: 0.66, speed: 92,  fill: 96,  coat: '#6d3bbf', trim: '#ffd75e' },
  camera:  { label: 'Camera',  range: 250, halfAngle: 0.44, speed: 0,   fill: 44,  coat: '#2a9db8', trim: '#d8f6ff' },
};

export function createGuards(mission) {
  return mission.guards.map((spec, i) => {
    const stats = GUARD_KINDS[spec.kind];
    const [x, y] = spec.route[0];
    const [nx, ny] = spec.route[1 % spec.route.length];
    return {
      kind: spec.kind, x, y, route: spec.route, routeIdx: 1 % spec.route.length,
      facing: Math.atan2(ny - y, nx - x), state: 'patrol', suspicion: 0,
      range: stats.range, halfAngle: stats.halfAngle, speed: stats.speed,
      wait: 0, lookPhase: i * 1.7, lastKnown: null, heard: null,
      searchTarget: null, searchTimer: 0, loseTimer: 0, stepTimer: Math.random() * 0.4,
      radioed: false, id: i,
    };
  });
}

export function createCameras(mission) {
  return mission.cameras.map((spec, i) => ({
    kind: 'camera', x: spec.x, y: spec.y, base: spec.base, sweep: spec.sweep,
    facing: spec.base, phase: i * 2.1, suspicion: 0, state: 'patrol',
    range: GUARD_KINDS.camera.range, halfAngle: GUARD_KINDS.camera.halfAngle,
    disabled: 0, id: i,
  }));
}

// Circle-vs-rect slide so nobody walks through a planter.
export function collideMove(e, dx, dy, blockers, radius) {
  e.x += dx;
  for (const b of blockers) pushOut(e, b, radius, 'x', dx);
  e.y += dy;
  for (const b of blockers) pushOut(e, b, radius, 'y', dy);
  e.x = clamp(e.x, FIELD.x + radius, FIELD.x + FIELD.w - radius);
  e.y = clamp(e.y, FIELD.y + radius, FIELD.y + FIELD.h - radius);
}

function pushOut(e, b, radius, axis, delta) {
  const nx = clamp(e.x, b.x, b.x + b.w);
  const ny = clamp(e.y, b.y, b.y + b.h);
  if (dist(e.x, e.y, nx, ny) >= radius) return;
  if (axis === 'x') e.x = delta > 0 ? b.x - radius : b.x + b.w + radius;
  else e.y = delta > 0 ? b.y - radius : b.y + b.h + radius;
}

function moveToward(G, g, tx, ty, speed, dt) {
  const d = dist(g.x, g.y, tx, ty);
  if (d < 4) return true;
  const want = Math.atan2(ty - g.y, tx - g.x);
  g.facing = angleLerp(g.facing, want, dt * 5);
  const step = Math.min(d, speed * dt);
  collideMove(g, Math.cos(want) * step, Math.sin(want) * step, G.blockers, 15);
  g.stepTimer -= dt;
  if (g.stepTimer <= 0) {
    g.stepTimer = 0.42;
    if (G.onGuardStep) G.onGuardStep(g);
  }
  return dist(g.x, g.y, tx, ty) < 10;
}

function becomeAlert(G, g) {
  if (g.state === 'alert') return;
  g.state = 'alert';
  g.suspicion = 100;
  g.loseTimer = 0;
  if (G.onAlert) G.onAlert(g);
  if (g.kind === 'captain' && !g.radioed) {
    // The Captain radios: every other guard converges on the last sighting.
    g.radioed = true;
    for (const other of G.guards) {
      if (other === g || other.state === 'alert') continue;
      other.suspicion = Math.max(other.suspicion, 72);
      other.searchTarget = { x: G.player.x, y: G.player.y };
      other.state = 'search';
      other.searchTimer = 0;
    }
    if (G.onRadio) G.onRadio(g);
  }
}

export function updateGuard(G, g, dt) {
  const player = G.player;
  const sight = sightStrength(g, player, G.blockers, G.lightLevel, {
    cloaked: G.cloakTimer > 0,
    rangeScale: G.smokeAt && dist(player.x, player.y, G.smokeAt.x, G.smokeAt.y) < 130 ? 0.45 : 1,
  });
  const stats = GUARD_KINDS[g.kind];

  if (sight > 0) {
    const before = g.suspicion;
    g.suspicion = clamp(g.suspicion + sight * stats.fill * dt, 0, 100);
    g.lastKnown = { x: player.x, y: player.y };
    g.loseTimer = 0;
    if (before < 35 && g.suspicion >= 35 && G.onSuspicious) G.onSuspicious(g);
    if (g.suspicion >= 100) becomeAlert(G, g);
    else if (g.suspicion >= 35 && g.state === 'patrol') g.state = 'suspicious';
  } else {
    const drain = g.state === 'alert' ? 7 : 16;
    g.suspicion = clamp(g.suspicion - drain * dt, 0, 100);
    g.loseTimer += dt;
  }

  if (g.heard && g.state !== 'alert') {
    g.searchTarget = g.heard;
    g.heard = null;
    if (g.state === 'patrol' || g.state === 'return') { g.state = 'search'; g.searchTimer = 0; }
  }

  switch (g.state) {
    case 'patrol': {
      if (g.wait > 0) {
        g.wait -= dt;
        g.lookPhase += dt;
        const [wx, wy] = g.route[(g.routeIdx + g.route.length - 1) % g.route.length];
        const [nx, ny] = g.route[g.routeIdx];
        const base = Math.atan2(ny - wy, nx - wx);
        g.facing = angleLerp(g.facing, base + Math.sin(g.lookPhase * 1.4) * 0.55, dt * 3);
        break;
      }
      const [tx, ty, wait] = g.route[g.routeIdx];
      if (moveToward(G, g, tx, ty, g.speed, dt)) {
        g.wait = wait || 0.8;
        g.routeIdx = (g.routeIdx + 1) % g.route.length;
      }
      break;
    }
    case 'suspicious': {
      const target = g.lastKnown || player;
      const want = Math.atan2(target.y - g.y, target.x - g.x);
      g.facing = angleLerp(g.facing, want, dt * 6);
      if (sight === 0 && g.suspicion < 18) g.state = 'return';
      else if (sight === 0 && g.loseTimer > 1.6 && g.lastKnown) {
        g.state = 'search'; g.searchTarget = g.lastKnown; g.searchTimer = 0;
      }
      break;
    }
    case 'search': {
      const target = g.searchTarget || g.lastKnown;
      if (!target) { g.state = 'return'; break; }
      if (moveToward(G, g, target.x, target.y, g.speed * 1.25, dt)) {
        g.searchTimer += dt;
        g.facing += dt * 1.9; // look around the last-known spot
        if (g.searchTimer > 2.6) { g.state = 'return'; g.radioed = false; }
      }
      break;
    }
    case 'alert': {
      const target = sight > 0 ? player : (g.lastKnown || player);
      moveToward(G, g, target.x, target.y, g.speed * 1.55, dt);
      if (sight === 0 && g.loseTimer > 3.5) {
        g.state = 'search';
        g.searchTarget = g.lastKnown;
        g.searchTimer = 0;
        g.suspicion = 70;
        g.radioed = false;
      }
      break;
    }
    case 'return': {
      let best = 0, bestD = Infinity;
      g.route.forEach(([x, y], i) => {
        const d = dist(g.x, g.y, x, y);
        if (d < bestD) { bestD = d; best = i; }
      });
      const [tx, ty] = g.route[best];
      if (moveToward(G, g, tx, ty, g.speed, dt)) {
        g.routeIdx = (best + 1) % g.route.length;
        g.state = 'patrol';
        g.wait = 0.4;
      }
      if (g.suspicion >= 35 && sight > 0) g.state = 'suspicious';
      break;
    }
  }
  g.seesPlayer = sight > 0;
  return sight;
}

export function updateCamera(G, cam, dt) {
  if (cam.disabled > 0) {
    cam.disabled -= dt;
    cam.suspicion = 0;
    cam.state = 'disabled';
    return 0;
  }
  cam.state = 'patrol';
  cam.phase += dt * 0.55;
  cam.facing = cam.base + Math.sin(cam.phase) * cam.sweep;
  const sight = sightStrength(cam, G.player, G.blockers, G.lightLevel, {
    cloaked: G.cloakTimer > 0,
  });
  if (sight > 0) {
    cam.suspicion = clamp(cam.suspicion + sight * GUARD_KINDS.camera.fill * dt, 0, 100);
    if (cam.suspicion >= 100) {
      cam.suspicion = 55;
      if (G.onCameraAlarm) G.onCameraAlarm(cam);
      for (const g of G.guards) {
        if (g.state === 'alert') continue;
        g.searchTarget = { x: G.player.x, y: G.player.y };
        g.suspicion = Math.max(g.suspicion, 65);
        g.state = 'search';
        g.searchTimer = 0;
      }
    }
  } else {
    cam.suspicion = clamp(cam.suspicion - 20 * dt, 0, 100);
  }
  cam.seesPlayer = sight > 0;
  return sight;
}

export function stateMark(g) {
  if (g.state === 'alert') return '!';
  if (g.state === 'suspicious' || g.state === 'search' || g.suspicion > 30) return '?';
  return '';
}

export function anyAlert(G) {
  return G.guards.some((g) => g.state === 'alert');
}

export function maxSuspicion(G) {
  let m = 0;
  for (const g of G.guards) m = Math.max(m, g.suspicion);
  for (const c of G.cameras) m = Math.max(m, c.suspicion);
  return m;
}

export { angleDiff };
