# Velvet Hour — a moonlit glasshouse heist

[![make.fun bounty](https://make.fun/badge/best-stealth-game-20261216-1200.svg)](https://make.fun/c/best-stealth-game-20261216-1200)
[![rank](https://make.fun/badge/best-stealth-game-20261216-1200/narraalsava-oss/best-stealth-game-20261216-1200/rank.svg)](https://make.fun/c/best-stealth-game-20261216-1200)
[![reward](https://make.fun/badge/best-stealth-game-20261216-1200/narraalsava-oss/best-stealth-game-20261216-1200/reward.svg)](https://make.fun/c/best-stealth-game-20261216-1200)

Entered in the make.fun **best stealth game** bounty:
https://make.fun/c/best-stealth-game-20261216-1200
(referral: https://make.fun/?ref=gfeqjfrp)

You are a cat-burglar in a violet cloak, robbing a botanical glasshouse by
moonlight. Six wings, eighteen relics, and a watch that learns nothing —
but sees everything you let it see.

## The heist

Every mission is one readable top-down wing: slip in at the **ENTRANCE**,
lift the **KEYCARD**, open the relic **VAULT**, and leave through the
**EXIT** unseen. Three relics hide in every wing (18 total, Common to
Legendary) and every wing awards up to 3 stars (18 total) plus a ghost
rating from S (never seen) to C (the whole house saw you).

- **Vision cones you can trust** — raycast against walls and cover, so a
  guard never sees through a hedge. Calm amber, suspicious orange, alert red.
- **Graduated detection** — suspicion 0–100 per watcher with a bar and
  ?/! marks; states Patrol → Suspicious → Search (last-known spot) →
  Alert → Return. Break line of sight and the watch calms down; there is
  always a recovery, never an instant fail.
- **Four kinds of watcher** — Patrol, Lantern (wide cone, carries light
  into shadow), Captain (fast suspicion, radios your position), and
  sweeping Cameras you can loop with E.
- **Light and noise** — lamp pools expose you (HIDDEN / DIM / EXPOSED
  meter), gravel is loud, moss is silent, water masks your steps, and
  thrown decoy coins pull guards toward the clink. Footsteps pan and fade
  so you can hear a patrol coming.
- **The burglar's atelier** — 8 gadgets × 3 levels: Soft Shoes, Decoy
  Coins, Smoke Petals, Lamp Dimmer, Lockpicks, Shadow Cloak, Camera Loop,
  Sprint Draught.
- **Alarm ladder 0–3**, dashed patrol routes, a campaign map, a relic
  journal, and a ghost report after every heist.

## Controls

| Key | Action |
|---|---|
| WASD / arrows | Move |
| Shift | Run (loud) |
| C | Crouch (quiet, smaller profile) |
| E | Interact — keycard, vault, exit, hack camera |
| Q | Throw decoy coin toward the mouse |
| Space | Gadget — cloak / smoke / dim lamp |
| Mouse | Aim decoy throws |
| M | Campaign map |
| S (tap) | Atelier shop (hold S to walk down) |
| J | Relic journal |
| P / Esc | Pause |
| R | Restart wing |

## Run it

Static files, no build step, no network. Serve the `game/` folder with any
static server and open it in desktop Chrome:

```sh
cd game && python3 -m http.server 8080
# then open http://localhost:8080
```

Screenshot poses of the real game: `?shot=cover`, `?shot=map`,
`?shot=shop`, `?shot=vault`.

## Structure

One job per file under `game/src/`: `main.js` (state, input, heist rules),
`guard-ai.js`, `vision-cones.js`, `noise-and-light.js`,
`levels-glasshouse.js`, `render-glasshouse.js`, `hud-and-panels.js`,
`gadgets-shop.js`, `campaign-map.js`, `journal-relics.js`,
`audio-synth.js`, `save-profile.js`, `seeded-random.js`, `shots.js`.
All art is procedural canvas; all sound is synthesized WebAudio.

MIT © Narra Alsava.
