// Velvet Hour — a moonlit glasshouse heist. Game state, input, the main
// loop and the heist rules: lift the keycard, open the vault, reach the
// exit unseen. Guard brains, cones, light/noise, rendering, shop, map and
// journal each live in their own file with one clear job.

import { MISSIONS, blockersOf } from './levels-glasshouse.js';
import { createGuards, createCameras, updateGuard, updateCamera, collideMove, maxSuspicion } from './guard-ai.js';
import { lightAt, noiseRadius, emitNoise, updateRings, throwDecoy, updateDecoys } from './noise-and-light.js';
import { buildDecor, drawScene } from './render-glasshouse.js';
import { drawHud, drawTitle, drawPause, drawGhostReport, panel, text, pill, GOLD, INK, DIM } from './hud-and-panels.js';
import { drawShop, buyGadget, gadgetLevel } from './gadgets-shop.js';
import { drawCampaignMap, missionNodeAt } from './campaign-map.js';
import { drawJournal, RELICS, RARITIES, ghostRating, starsFor } from './journal-relics.js';
import { loadProfile, saveProfile } from './save-profile.js';
import { unlockAudio, guardFootstep, sfx } from './audio-synth.js';
import { applyShot, SHOT_MISSION } from './shots.js';
import { clamp, dist } from './seeded-random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const G = {
  screen: 'title', returnTo: 'title', paused: false, shotMode: null,
  profile: loadProfile(), missionIndex: 0, mission: null, blockers: [],
  guards: [], cameras: [], decor: null,
  player: { x: 0, y: 0, facing: 0, aim: 0, crouching: false, running: false, moving: false },
  hasKeycard: false, vaultOpen: false, alarm: 0, missionTime: 0, time: 0,
  objective: '', toast: '', toastTimer: 0, lightLevel: 0, maxSuspicion: 0,
  rings: [], decoysInFlight: [], sparkles: [], smokeAt: null, smokeTimer: 0,
  cloakTimer: 0, cloakCd: 0, smokeCd: 0, stepTimer: 0, coinsEarned: 0,
  relicPickups: [], coinPickups: [], report: null, showReport: false,
  stats: { alerts: 0, nearMisses: 0, caught: 0 },
  keys: new Set(), mouse: { x: 900, y: 400 },
};

function toast(message) {
  G.toast = message;
  G.toastTimer = 3.2;
}

function setObjective() {
  if (G.vaultOpen) G.objective = 'Vault open — reach the EXIT unseen';
  else if (G.hasKeycard) G.objective = 'Keycard lifted — open the VAULT (E)';
  else G.objective = 'Steal the KEYCARD, then open the vault';
}

function loadMission(index) {
  G.missionIndex = index;
  const source = MISSIONS[index];
  // Clone lamps so dimming never mutates the level data.
  G.mission = Object.assign({}, source, {
    lamps: source.lamps.map((l) => Object.assign({}, l, { dimmed: 0 })),
  });
  G.blockers = blockersOf(G.mission);
  G.guards = createGuards(G.mission);
  G.cameras = createCameras(G.mission);
  G.decor = buildDecor(index);
  G.player.x = G.mission.entrance.x;
  G.player.y = G.mission.entrance.y;
  G.player.crouching = false;
  G.player.running = false;
  G.hasKeycard = false;
  G.vaultOpen = false;
  G.alarm = 0;
  G.missionTime = 0;
  G.coinsEarned = 0;
  G.stats = { alerts: 0, nearMisses: 0, caught: 0 };
  G.rings = [];
  G.decoysInFlight = [];
  G.sparkles = [];
  G.smokeAt = null;
  G.cloakTimer = 0;
  G.cloakCd = 0;
  G.smokeCd = 0;
  G.showReport = false;
  G.report = null;
  G.paused = false;
  G.relicPickups = G.mission.relics.map((r, i) => ({
    x: r.x, y: r.y, taken: G.profile.relics.includes(index * 3 + i),
  }));
  G.coinPickups = G.mission.coinPiles.map((c) => ({ x: c.x, y: c.y, taken: false }));
  setObjective();
}

function raiseAlarm(amount) {
  G.alarm = clamp(G.alarm + amount, 0, 3);
}

G.onAlert = (guard) => {
  G.stats.alerts += 1;
  raiseAlarm(1);
  sfx.alert();
  sfx.alarmBell();
  toast('SPOTTED! Alarm ' + G.alarm + '/3 — break line of sight!');
};
G.onRadio = () => toast('The Captain radios your position!');
G.onSuspicious = (guard) => {
  const now = G.missionTime;
  if (!guard.lastNearMiss || now - guard.lastNearMiss > 5) {
    guard.lastNearMiss = now;
    G.stats.nearMisses += 1;
    sfx.suspicious();
  }
};
G.onCameraAlarm = () => {
  G.stats.alerts += 1;
  raiseAlarm(1);
  sfx.alarmBell();
  toast('Camera alarm! Alarm ' + G.alarm + '/3 — guards converging');
};
G.onGuardStep = (guard) => {
  const d = dist(guard.x, guard.y, G.player.x, G.player.y);
  guardFootstep(d, clamp((guard.x - G.player.x) / 500, -1, 1));
};

function completeMission() {
  const relicsHere = RELICS.filter(
    (r) => r.mission === G.missionIndex && G.profile.relics.includes(r.id)).length;
  const stats = Object.assign({}, G.stats, { seconds: G.missionTime });
  const rating = ghostRating(stats);
  const stars = starsFor(G.stats, relicsHere);
  const bonus = 100 + G.missionIndex * 40 + (rating === 'S' ? 120 : rating === 'A' ? 70 : 0);
  G.profile.coins += bonus;
  G.coinsEarned += bonus;
  G.profile.stars[G.missionIndex] = Math.max(G.profile.stars[G.missionIndex], stars);
  const rank = { S: 4, A: 3, B: 2, C: 1 };
  if (!G.profile.bestGhost[G.missionIndex] ||
      rank[rating] > rank[G.profile.bestGhost[G.missionIndex]]) {
    G.profile.bestGhost[G.missionIndex] = rating;
  }
  G.profile.unlocked = Math.max(G.profile.unlocked, Math.min(6, G.missionIndex + 2));
  saveProfile(G.profile);
  G.report = {
    missionName: G.mission.name, rating, seconds: G.missionTime,
    alerts: G.stats.alerts, nearMisses: G.stats.nearMisses,
    caught: G.stats.caught, relics: relicsHere, coins: G.coinsEarned, stars,
  };
  G.showReport = true;
  G.screen = 'report';
  sfx.win();
}

function caughtBy(guard) {
  G.stats.caught += 1;
  raiseAlarm(1);
  sfx.caught();
  if (G.stats.caught >= 3) {
    toast('Caught three times — the wing resets. Try another route.');
    const index = G.missionIndex;
    loadMission(index);
    return;
  }
  // Recovery, not instant fail: dragged back to the entrance, watch resets.
  G.player.x = G.mission.entrance.x;
  G.player.y = G.mission.entrance.y;
  for (const g of G.guards) {
    g.suspicion = 0;
    g.state = 'return';
    g.radioed = false;
  }
  toast('Caught! Back to the entrance — alarm ' + G.alarm + '/3');
}

function interact() {
  const p = G.player;
  const m = G.mission;
  if (!G.hasKeycard && !G.vaultOpen && dist(p.x, p.y, m.keycard.x, m.keycard.y) < 58) {
    G.hasKeycard = true;
    sfx.keycard();
    G.sparkles.push({ x: m.keycard.x, y: m.keycard.y - 16, life: 0, kind: 'pickup' });
    toast('Keycard lifted — now the VAULT');
    setObjective();
    return;
  }
  if (!G.vaultOpen && dist(p.x, p.y, m.vault.x, m.vault.y) < 84) {
    if (G.hasKeycard || gadgetLevel(G, 'picks') >= 3) {
      G.vaultOpen = true;
      const loot = 150 + G.missionIndex * 50;
      G.profile.coins += loot;
      G.coinsEarned += loot;
      sfx.vault();
      G.sparkles.push({ x: m.vault.x, y: m.vault.y, life: 0, kind: 'pickup' });
      toast('Vault open! +' + loot + ' coins — reach the EXIT');
      setObjective();
      saveProfile(G.profile);
    } else {
      sfx.denied();
      toast('Locked — steal the KEYCARD first');
    }
    return;
  }
  for (const cam of G.cameras) {
    if (cam.disabled <= 0 && dist(p.x, p.y, cam.x, cam.y) < 78) {
      cam.disabled = 12 + 8 * gadgetLevel(G, 'loop');
      cam.suspicion = 0;
      sfx.hack();
      G.sparkles.push({ x: cam.x, y: cam.y, life: 0, kind: 'hack' });
      toast('Camera looped for ' + Math.round(cam.disabled) + 's');
      return;
    }
  }
  if (dist(p.x, p.y, m.exit.x, m.exit.y) < 62) {
    if (G.vaultOpen) completeMission();
    else {
      sfx.denied();
      toast('The exit stays locked until the vault is open');
    }
  }
}

function useGadget() {
  const p = G.player;
  if (gadgetLevel(G, 'cloak') > 0 && G.cloakCd <= 0) {
    G.cloakTimer = 3 + gadgetLevel(G, 'cloak');
    G.cloakCd = 14;
    sfx.smoke();
    toast('Shadow Cloak — unseen for ' + G.cloakTimer.toFixed(0) + 's');
    return;
  }
  if (gadgetLevel(G, 'smoke') > 0 && G.smokeCd <= 0) {
    G.smokeAt = { x: p.x, y: p.y };
    G.smokeTimer = 5 + gadgetLevel(G, 'smoke');
    G.smokeCd = 16;
    sfx.smoke();
    toast('Smoke Petals — sight broken');
    return;
  }
  if (gadgetLevel(G, 'dimmer') > 0) {
    let nearest = null, best = 130;
    for (const lamp of G.mission.lamps) {
      const d = dist(p.x, p.y, lamp.x, lamp.y);
      if (d < best) { best = d; nearest = lamp; }
    }
    if (nearest) {
      nearest.dimmed = 20;
      sfx.hack();
      toast('Lamp dimmed for 20s — shadow grows');
      return;
    }
  }
  sfx.denied();
  toast('No gadget ready — visit the atelier (S)');
}

function updatePlay(dt) {
  G.missionTime += dt;
  const p = G.player;
  const keys = G.keys;
  let dx = 0, dy = 0;
  if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
  if (keys.has('d') || keys.has('arrowright')) dx += 1;
  if (keys.has('w') || keys.has('arrowup')) dy -= 1;
  if (keys.has('s') || keys.has('arrowdown')) dy += 1;
  p.crouching = keys.has('c') || keys.has('control');
  p.running = (keys.has('shift')) && !p.crouching;
  p.moving = dx !== 0 || dy !== 0;
  p.aim = Math.atan2(G.mouse.y - p.y, G.mouse.x - p.x);
  if (p.moving) {
    const len = Math.hypot(dx, dy);
    const draught = 1 + 0.12 * gadgetLevel(G, 'draught');
    const speed = (p.crouching ? 108 : p.running ? 292 : 188) * draught;
    collideMove(p, (dx / len) * speed * dt, (dy / len) * speed * dt, G.blockers, 15);
    p.facing = Math.atan2(dy, dx);
    G.stepTimer -= dt;
    if (G.stepTimer <= 0) {
      G.stepTimer = p.running ? 0.3 : p.crouching ? 0.55 : 0.42;
      const radius = noiseRadius(G, p);
      emitNoise(G, p.x, p.y, radius, 'step');
      sfx.step(p.running || radius > 120);
    }
  }

  G.lightLevel = lightAt(G, p.x, p.y);
  for (const guard of G.guards) {
    updateGuard(G, guard, dt);
    if (guard.state === 'alert' && dist(guard.x, guard.y, p.x, p.y) < 32) {
      caughtBy(guard);
      return;
    }
  }
  for (const cam of G.cameras) updateCamera(G, cam, dt);
  G.maxSuspicion = maxSuspicion(G);

  updateRings(G, dt);
  updateDecoys(G, dt, () => sfx.coinLand());
  for (const s of G.sparkles) s.life += dt;
  G.sparkles = G.sparkles.filter((s) => s.life < 0.85);
  if (G.smokeAt) {
    G.smokeTimer -= dt;
    if (G.smokeTimer <= 0) G.smokeAt = null;
  }
  G.cloakTimer = Math.max(0, G.cloakTimer - dt);
  G.cloakCd = Math.max(0, G.cloakCd - dt);
  G.smokeCd = Math.max(0, G.smokeCd - dt);
  for (const lamp of G.mission.lamps) lamp.dimmed = Math.max(0, (lamp.dimmed || 0) - dt);

  // Pickups: hidden relics and coin piles.
  G.relicPickups.forEach((pickup, i) => {
    if (pickup.taken || dist(p.x, p.y, pickup.x, pickup.y) > 34) return;
    pickup.taken = true;
    const relic = RELICS[G.missionIndex * 3 + i];
    if (!G.profile.relics.includes(relic.id)) G.profile.relics.push(relic.id);
    const value = RARITIES[relic.rarity].value;
    G.profile.coins += value;
    G.coinsEarned += value;
    sfx.pickup();
    G.sparkles.push({ x: pickup.x, y: pickup.y, life: 0, kind: 'pickup' });
    toast(RARITIES[relic.rarity].name + ' relic: ' + relic.name + ' (+' + value + ')');
    saveProfile(G.profile);
  });
  for (const pile of G.coinPickups) {
    if (pile.taken || dist(p.x, p.y, pile.x, pile.y) > 32) continue;
    pile.taken = true;
    G.profile.coins += 30;
    G.coinsEarned += 30;
    sfx.pickup();
    toast('+30 coins');
    saveProfile(G.profile);
  }
}

function draw() {
  ctx.clearRect(0, 0, 1280, 720);
  drawScene(ctx, G);
  if (G.screen === 'title') {
    ctx.fillStyle = 'rgba(4,10,18,0.45)';
    ctx.fillRect(0, 96, 1280, 624);
    drawTitle(ctx, G);
  } else if (G.screen === 'map') {
    ctx.fillStyle = 'rgba(4,10,18,0.55)';
    ctx.fillRect(0, 96, 1280, 624);
    drawCampaignMap(ctx, G);
  } else if (G.screen === 'shop') {
    ctx.fillStyle = 'rgba(4,10,18,0.55)';
    ctx.fillRect(0, 96, 1280, 624);
    drawShop(ctx, G);
  } else if (G.screen === 'journal') {
    ctx.fillStyle = 'rgba(4,10,18,0.55)';
    ctx.fillRect(0, 96, 1280, 624);
    drawJournal(ctx, G);
  } else if (G.screen === 'report') {
    ctx.fillStyle = 'rgba(4,10,18,0.5)';
    ctx.fillRect(0, 96, 1280, 624);
    panel(ctx, 330, 150, 620, 440, 20);
    text(ctx, 'HEIST COMPLETE', 640, 196, 38, GOLD, 'center', 800);
    drawGhostReport(ctx, G, G.report, 440, 224);
    pill(ctx, 'ENTER — CAMPAIGN MAP', 640, 610, GOLD);
  }
  if (G.screen === 'play' && G.showReport && G.report) {
    drawGhostReport(ctx, G, G.report, 64, 336);
  }
  if (G.paused && G.screen === 'play') drawPause(ctx, G);
  drawHud(ctx, G);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!G.shotMode) {
    G.time += dt;
    if (G.toastTimer > 0) G.toastTimer -= dt;
    if (G.screen === 'play' && !G.paused) updatePlay(dt);
    else {
      G.lightLevel = lightAt(G, G.player.x, G.player.y);
      G.maxSuspicion = maxSuspicion(G);
    }
  } else {
    G.lightLevel = lightAt(G, G.player.x, G.player.y);
    G.maxSuspicion = maxSuspicion(G);
  }
  draw();
  requestAnimationFrame(frame);
}

function openScreen(screen) {
  G.returnTo = G.screen === 'play' ? 'play' : 'title';
  G.screen = screen;
}

function closeScreen() {
  G.screen = G.returnTo === 'play' ? 'play' : (G.screen === 'map' ? 'title' : G.returnTo);
  if (G.screen === 'title' && G.returnTo !== 'title') G.screen = 'play';
}

window.addEventListener('keydown', (event) => {
  unlockAudio();
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  if (event.repeat) { G.keys.add(key); return; }
  G.keys.add(key);

  if (G.screen === 'title') {
    if (key === 'enter') { loadMission(Math.min(G.profile.unlocked - 1, 5)); G.screen = 'play'; toast(G.mission.brief); }
    if (key === 'm') openScreen('map');
    if (key === 's') openScreen('shop');
    if (key === 'j') openScreen('journal');
    return;
  }
  if (G.screen === 'report') {
    if (key === 'enter' || key === 'escape') { G.showReport = false; G.screen = 'map'; G.returnTo = 'title'; }
    return;
  }
  if (G.screen === 'map') {
    const n = parseInt(key, 10);
    if (n >= 1 && n <= 6 && n <= G.profile.unlocked) {
      loadMission(n - 1);
      G.screen = 'play';
      toast(G.mission.brief);
    }
    if (key === 'escape' || key === 'm') closeScreen();
    return;
  }
  if (G.screen === 'shop') {
    const n = parseInt(key, 10);
    if (n >= 1 && n <= 8) {
      const result = buyGadget(G, n - 1);
      if (result === 'bought') { sfx.buy(); saveProfile(G.profile); }
      else sfx.denied();
    }
    if (key === 'escape' || key === 's') closeScreen();
    return;
  }
  if (G.screen === 'journal') {
    if (key === 'escape' || key === 'j') closeScreen();
    return;
  }
  // Play screen.
  if (key === 'p' || key === 'escape') G.paused = !G.paused;
  if (G.paused) return;
  if (key === 'e') interact();
  if (key === 'q') {
    const p = G.player;
    const d = dist(p.x, p.y, G.mouse.x, G.mouse.y);
    const range = Math.min(d, 360);
    const tx = p.x + Math.cos(p.aim) * range;
    const ty = p.y + Math.sin(p.aim) * range;
    if (throwDecoy(G, tx, ty)) { sfx.coinThrow(); saveProfile(G.profile); }
    else { sfx.denied(); toast('No decoy coins — buy more at the atelier (S)'); }
  }
  if (key === ' ') useGadget();
  if (key === 'm') openScreen('map');
  if (key === 's' && !G.keys.has('w')) {
    // S is also move-down; shop opens on a tap when not moving up.
    // (Held S still walks down — see keyup handler.)
    G.shopTapAt = performance.now();
  }
  if (key === 'j') openScreen('journal');
  if (key === 'r') { loadMission(G.missionIndex); toast('Wing reset — ' + G.mission.brief); }
});

window.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  G.keys.delete(key);
  if (key === 's' && G.screen === 'play' && G.shopTapAt &&
      performance.now() - G.shopTapAt < 220) {
    openScreen('shop');
  }
  G.shopTapAt = 0;
});
window.addEventListener('blur', () => G.keys.clear());

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (1280 / rect.width),
    y: (event.clientY - rect.top) * (720 / rect.height),
  };
}
canvas.addEventListener('mousemove', (event) => { G.mouse = canvasPos(event); });
canvas.addEventListener('mousedown', (event) => {
  unlockAudio();
  const pos = canvasPos(event);
  G.mouse = pos;
  if (G.screen === 'title') {
    loadMission(Math.min(G.profile.unlocked - 1, 5));
    G.screen = 'play';
    toast(G.mission.brief);
  } else if (G.screen === 'map') {
    const index = missionNodeAt(G, pos.x, pos.y);
    if (index >= 0) { loadMission(index); G.screen = 'play'; toast(G.mission.brief); }
  } else if (G.screen === 'shop') {
    for (let i = 0; i < 8; i++) {
      const x = 100 + (i % 4) * 278, y = 258 + Math.floor(i / 4) * 196;
      if (pos.x >= x && pos.x <= x + 258 && pos.y >= y && pos.y <= y + 178) {
        const result = buyGadget(G, i);
        if (result === 'bought') { sfx.buy(); saveProfile(G.profile); }
        else sfx.denied();
      }
    }
  } else if (G.screen === 'report') {
    G.showReport = false;
    G.screen = 'map';
    G.returnTo = 'title';
  }
});

// Boot: mission 1 behind the title, or a frozen screenshot pose.
loadMission(shot && SHOT_MISSION[shot] !== undefined ? SHOT_MISSION[shot] : 0);
if (shot && SHOT_MISSION[shot] !== undefined) applyShot(G, shot);
G.lightLevel = lightAt(G, G.player.x, G.player.y);
G.maxSuspicion = maxSuspicion(G);
requestAnimationFrame(frame);
