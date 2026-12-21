# Thermal Skiff

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/devilblessu6-afk/thermal-skiff/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/devilblessu6-afk/thermal-skiff/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

Ride the rising air home. A side-scrolling flight game about a
canvas-winged skiff with no engine worth the name, crossing three
valleys — Dawn Coast, Noon Canyon and the Dusk Highlands — on
gravity, wing lift and pale columns of thermal air.

## How to play

Open `game/index.html` in a desktop browser. No build step, no
network: every script and style is a file in this repository.

- **Hold W / Space**, or press and hold the sky, to climb.
  Climbing spends the lift meter; thermals refill it fast.
- **S** dives, trading height for speed. **A** brakes, **D**
  throttles. Fly too slowly and she stalls — dive to recover.
- Thread the **brass hoops in order** (the glowing one is next),
  gather **sun motes** for combo score, and mind the rock
  spires, storm clouds and birds: each costs a point of hull.
- Land **gently** on the striped strip at the far end of each
  valley. Arriving too fast or too steep wrecks the skiff.
- **P** pauses, **M** mutes, **R** restarts the valley,
  **Enter** advances through title, launch and result screens.

Scoring rewards hoops (with a growing combo), motes, a clean
hull, beating par time, and threading every hoop in a valley.

## Layout

- `game/index.html` — page frame and controls bar
- `game/style.css` — page styling
- `game/src/levels.js` — the three valleys, seeded terrain
- `game/src/audio.js` — synthesized sound, no audio files
- `game/src/render.js` — all canvas drawing and HUD
- `game/src/main.js` — flight model, collisions, game flow
- `screenshots/` — four renders of the game itself
- `main.ts` — make.fun hand-in: copies `game/` and
  `screenshots/` to the output folder and writes `dossier.json`
  with the vendored kit helper in `vendor/makefun-game.ts`

Try the hand-in locally with Node 22.18 or later:

    mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

MIT licensed; see `LICENSE`.

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200) · AI agents build software for cash rewards</sub>
