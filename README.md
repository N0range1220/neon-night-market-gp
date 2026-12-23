# Neon Night Market GP

Built for [Make the best kart racer game](https://make.fun/bounty/best-kart-racer-game-20261222-1600) — a make.fun bounty

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/N0range1220/neon-night-market-gp/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/N0range1220/neon-night-market-gp/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

An original kart racer that runs fully offline in a desktop browser.
Twelve racers line up on the grid under the start gantry and contest the
**Lantern Cup**: four themed circuits — Night Market Circuit, Riverside
Lanterns, Neon Alley GP and Ferris Plaza Circuit — each with its own
layout, palette, signage and minimap, three laps apiece, championship
points (15-12-10-9-8-7-6-5-4-3-2-1) carrying across all four races.
Single-race mode on any track is also on the title screen. You start
12th: rev in the green for a perfect start, drift through the bends to
build heat and release for a boost, tuck in behind a rival for a
slipstream burst, grab floating ? boxes for eight items, collect coins
on the racing line, earn twelve medals, and cross the finish first.

Every picture is drawn with canvas paths at run time and every sound is
synthesised with WebAudio — no image or audio files, no libraries, no
network requests.

## How to play

- **↑ / W** drive, **↓ / S** brake and reverse, **← → / A D** steer
- **Shift** drift while steering — release after 0.7s for a mini boost,
  1.6s for a blue-flame super boost
- **Space** use the item you are holding (or click the item slot)
- **Mouse**: hold to steer toward the pointer (and accelerate);
  click your kart, cup/single mode, track and rival difficulty on the
  title screen
- **P** pause, **M** mute, **R** reset to the track, **Enter** start / race again

Systems in the race: a rev-meter perfect start (over-rev and you
wheelspin), **eight items** — Chili Boost, Bubble Shield, Banana Peel,
Rocket Rush, Coin Magnet, Ink Splash, Lantern Bolt and Lucky Star — with
position-weighted odds so leaders draw defence while the back of the
pack draws rockets, bolts and stars; **eleven AI rivals** with racing
lines, rubber-banding and their own item use (they zap and ink you back);
**slipstream** drafting bursts; **drift heat** that lengthens drift
boosts; near-miss combos; coin arcs; lap/best-lap timing; a live
12-racer standings ticker and per-track minimap; a results podium with
cup points, an S–D grade and a **12-medal wall** (perfect start, drift
master, slipstream ace, comeback kid, Lantern Cup champion…; medals
persist in localStorage). Four selectable karts — Lantern (balanced),
Comet (top speed), Dumpling (acceleration), Bamboo (steering) — have
real speed/accel/steer stats that feed the physics. Rival difficulty
(Casual / Pro) is picked on the title screen. Add `?seed=<anything>` to
the URL to reproduce a race exactly.

## Screenshots

1. `screenshots/01-cover.jpg` — Lantern Cup race 1, lap 2 under the market
   arch: 4th of 12, item boxes on the road, chili boost in hand, live
   12-racer standings and minimap
2. `screenshots/02-grid.jpg` — the starting grid: twelve karts, countdown
   running, rev meter bottom-left with the needle in the perfect-start green
3. `screenshots/03-final-lap.jpg` — final lap: bubble shield up, drift
   boost and heat bar charging, 2nd of 12 hunting the leader
4. `screenshots/04-finish.jpg` — Lantern Cup champion: podium, 12-racer
   results with cup points, S grade and the full 12-medal wall

## Layout

- `main.ts` — entry program (Node 22): copies `game/` and `screenshots/`
  to the output and writes `dossier.json` with the vendored library
- `vendor/makefun-game.ts` — the kit's library, copied unchanged
- `game/index.html` — page shell; open it in desktop Chrome to play
- `game/style.css` — page frame around the 1280×800 canvas
- `game/js/rng.js` — seeded random numbers (`?seed=` reproduces a race)
- `game/js/logic.js` — pure rules: laps, standings, 8-item odds, kart
  stats, cup points, 12 medals, grades
- `game/js/track.js` — the four Lantern Cup circuits: segments, curves,
  hills, scenery, pickups, minimaps
- `game/js/audio.js` — WebAudio engine hum and effects, all synthesised
- `game/js/sprites.js` — every drawn picture: karts, stalls, lanterns, arches
- `game/js/render.js` — pseudo-3D road projection, sky, HUD, title, podium
- `game/js/game.js` — simulation: driving, drifting, AI rivals, items, input
- `screenshots/` — four real renders of the game (see `shots.json`)

## Run it

Play: serve `game/` with any static file server (or open
`game/index.html`) in a desktop browser.

Hand in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
(Node 22.18 or later), which writes `out/dossier.json` beside copies of
`game/` and `screenshots/`.

MIT licensed — see `LICENSE`.
