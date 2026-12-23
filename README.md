# Neon Night Market GP

Built for [Make the best kart racer game](https://make.fun/bounty/best-kart-racer-game-20261222-1600) — a make.fun bounty

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/N0range1220/neon-night-market-gp/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/N0range1220/neon-night-market-gp/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

An original kart racer that runs fully offline in a desktop browser.
Eight karts line up on the grid under the start gantry of a lantern-lit
night-market circuit — food stalls with striped awnings, neon signs,
market arches, a ferris wheel and a moonlit skyline — and race three laps
of sweepers, S-curves, a hairpin and a chicane. You start 8th: rev in the
green for a perfect start, drift through the bends and release for a
boost, grab floating ? boxes for chili boosts, bubble shields and banana
peels, collect coins on the racing line, and cross the finish first.

Every picture is drawn with canvas paths at run time and every sound is
synthesised with WebAudio — no image or audio files, no libraries, no
network requests.

## How to play

- **↑ / W** drive, **↓ / S** brake and reverse, **← → / A D** steer
- **Shift** drift while steering — release after 0.7s for a mini boost,
  1.6s for a blue-flame super boost
- **Space** use the item you are holding (or click the item slot)
- **Mouse**: hold to steer toward the pointer (and accelerate);
  click your kart colour and rival difficulty on the title screen
- **P** pause, **M** mute, **R** reset to the track, **Enter** start / race again

Systems in the race: a rev-meter perfect start (over-rev and you
wheelspin), position-weighted item odds so the back of the pack draws
boosts, seven AI rivals with racing lines, rubber-banding, their own
boosts and peel drops, peel spins blocked by the bubble shield, near-miss
combos, coin arcs, lap/best-lap timing, a live standings ticker and
minimap, and a results podium with an S–D grade. Rival difficulty
(Casual / Pro) and four kart colours are picked on the title screen.
Add `?seed=<anything>` to the URL to reproduce a race exactly.

## Screenshots

1. `screenshots/01-cover.jpg` — lap 2 under the market arch: rivals ahead,
   item boxes on the road, chili boost in hand, standings and minimap live
2. `screenshots/02-grid.jpg` — the starting grid: eight karts, countdown
   running, rev needle in the perfect-start green
3. `screenshots/03-final-lap.jpg` — final lap: bubble shield up, blue-flame
   drift boost charging, second place hunting the leader
4. `screenshots/04-finish.jpg` — the finish: podium, full results table,
   race time, best lap, coins and grade

## Layout

- `main.ts` — entry program (Node 22): copies `game/` and `screenshots/`
  to the output and writes `dossier.json` with the vendored library
- `vendor/makefun-game.ts` — the kit's library, copied unchanged
- `game/index.html` — page shell; open it in desktop Chrome to play
- `game/style.css` — page frame around the 1280×800 canvas
- `game/js/rng.js` — seeded random numbers (`?seed=` reproduces a race)
- `game/js/logic.js` — pure race rules: laps, standings, item odds, grades
- `game/js/track.js` — the circuit: segments, curves, hills, scenery, pickups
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
