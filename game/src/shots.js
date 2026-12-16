// Deterministic screenshot states (?shot=cover|map|shop|vault). Each one
// poses the real game — real guards, real cones, real HUD — at a showcase
// moment: the peak heist, the campaign map, the atelier, the final vault.
// Updates freeze so the render is identical on every capture.

export const SHOT_MISSION = { cover: 2, map: 2, shop: 2, vault: 5 };

function poseGuard(g, x, y, facing, state, suspicion) {
  g.x = x; g.y = y; g.facing = facing;
  g.state = state; g.suspicion = suspicion;
  g.wait = 0;
}

export function applyShot(G, shot) {
  G.shotMode = shot;
  G.time = 12.4;
  if (shot === 'cover') {
    // Mission 3 peak: three cones crossing at the fountain, the burglar
    // crouched in shadow behind a planter, keycard in hand, vault ahead.
    G.profile = {
      coins: 340, unlocked: 3, stars: [3, 2, 0, 0, 0, 0],
      relics: [0, 1, 2, 3, 4, 5, 6], gadgets: { shoes: 1, cloak: 1 },
      decoys: 6, bestGhost: ['S', 'A', '', '', '', ''],
    };
    G.player.x = 402; G.player.y = 444;
    G.player.crouching = true; G.player.running = false; G.player.moving = false;
    G.player.facing = -0.5; G.player.aim = -0.5;
    G.hasKeycard = true;
    G.vaultOpen = false;
    G.alarm = 1;
    G.missionTime = 96;
    G.objective = 'Keycard lifted — reach the VAULT, stay unseen';
    G.toast = 'Near miss! Break line of sight';
    G.toastTimer = 3;
    poseGuard(G.guards[0], 512, 238, 1.15, 'suspicious', 48);
    poseGuard(G.guards[1], 846, 556, -2.25, 'patrol', 16);
    poseGuard(G.guards[2], 640, 596, -1.57, 'patrol', 0);
    G.guards[0].lastKnown = { x: 470, y: 400 };
    G.cameras[0].facing = Math.PI / 2 + 0.35;
    G.cameras[0].suspicion = 22;
    G.cameras[1].facing = Math.PI - 0.3;
    G.rings.push({ x: 402, y: 444, r: 30, maxR: 64, kind: 'step', life: 0.2 });
    G.screen = 'play';
  } else if (shot === 'map') {
    G.profile = {
      coins: 420, unlocked: 4, stars: [3, 3, 2, 0, 0, 0],
      relics: [0, 1, 2, 3, 4, 5, 6, 7], gadgets: { shoes: 2, decoys: 1 },
      decoys: 9, bestGhost: ['S', 'S', 'A', '', '', ''],
    };
    G.alarm = 0;
    G.missionTime = 0;
    G.objective = 'Choose the next wing to rob';
    G.screen = 'map';
  } else if (shot === 'shop') {
    G.profile = {
      coins: 640, unlocked: 4, stars: [3, 3, 2, 0, 0, 0],
      relics: [0, 1, 2, 3, 4, 5, 6, 7],
      gadgets: { shoes: 2, decoys: 1, smoke: 1, picks: 2, cloak: 1, loop: 1 },
      decoys: 9, bestGhost: ['S', 'S', 'A', '', '', ''],
    };
    G.alarm = 0;
    G.objective = 'Spend stolen coins on better tools';
    G.screen = 'shop';
  } else if (shot === 'vault') {
    // Final wing: vault open, the Captain alerted, alarm ladder at 2,
    // ghost report showing the run so far.
    G.profile = {
      coins: 780, unlocked: 6, stars: [3, 3, 3, 2, 2, 0],
      relics: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15],
      gadgets: { shoes: 3, decoys: 2, smoke: 2, dimmer: 1, picks: 3, cloak: 2, loop: 2, draught: 1 },
      decoys: 7, bestGhost: ['S', 'S', 'S', 'A', 'A', ''],
    };
    G.player.x = 548; G.player.y = 334;
    G.player.crouching = true; G.player.moving = false;
    G.player.facing = 0.5; G.player.aim = 0.5;
    G.hasKeycard = true;
    G.vaultOpen = true;
    G.alarm = 2;
    G.missionTime = 214;
    G.objective = 'Vault open — reach the EXIT, shake the Captain';
    G.toast = 'ALARM 2/3 — break line of sight!';
    G.toastTimer = 3;
    poseGuard(G.guards[0], 768, 336, Math.atan2(334 - 336, 548 - 768), 'alert', 100);
    poseGuard(G.guards[1], 428, 238, 0.85, 'suspicious', 62);
    poseGuard(G.guards[2], 880, 560, Math.PI, 'search', 58);
    poseGuard(G.guards[3], 180, 330, 0.4, 'patrol', 8);
    poseGuard(G.guards[4], 1100, 330, Math.PI - 0.4, 'patrol', 0);
    G.guards[2].searchTarget = { x: 700, y: 470 };
    G.cameras[0].facing = Math.PI / 2 - 0.3;
    G.cameras[0].suspicion = 34;
    G.report = {
      missionName: 'The Velvet Vault', rating: 'B', seconds: 214,
      alerts: 2, nearMisses: 5, caught: 0, relics: 2, coins: 380, stars: 2,
    };
    G.showReport = true;
    G.screen = 'play';
  }
}
