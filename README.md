[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/daiyang11/makefun-arcade-game-20261201/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/daiyang11/makefun-arcade-game-20261201/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

# Void Surge

A neon arcade shooter for the [best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000) on make.fun. You fly the lone interceptor *Kestrel* against waves of geometric raiders over a parallax starfield. Your cannon fires on its own — your job is to fly, dodge, and decide when to spend the surge.

## How to play

- **Fly** with the arrow keys or WASD, or drag with the mouse / touch. The cannon fires automatically.
- **Graze** enemy bullets — flying close without being hit charges the surge meter.
- **Surge**: when the meter is full, press **Space** for a screen-clearing blast that wipes enemy bullets and damages every raider.
- **Chain kills** within a few seconds of each other to raise the combo multiplier, up to x8.
- **Collect power-ups** dropped by destroyed raiders: triple shot, rapid fire, and a shield that absorbs one hit.
- **Survive the Dreadnought**, a capital ship with sweeping bullet patterns that closes every fifth wave.

You have 3 lives. A hit costs one life, breaks the combo, and grants two seconds of invulnerability. Clearing a wave pays a bonus of 50 points times the wave number.

## Scoring

| | Points |
| --- | --- |
| Dart raider | 10 |
| Weaver raider | 20 |
| Bulwark raider | 40 |
| Dreadnought boss | 500 |
| Wave-clear bonus | 50 x wave |

Every score is multiplied by the current combo multiplier.

## Run it

No build step, no network: static files only.

```sh
node serve.ts
```

Then open <http://localhost:8080> in a desktop browser.

## Files

- `game/index.html` — the page; `game/src/` holds the game, one job per file:
  `config.js` (tuning), `random.js` (seeded RNG), `input.js` (keyboard + pointer),
  `world.js` (the simulation), `render.js` (canvas + HUD), `shots.js` (screenshot
  scenes), `main.js` (boot and the game loop).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output`
  and writes `/output/dossier.json` with the vendored make.fun library.
- `screenshots/` — four real renders of the game: title, combat, boss fight, game over.
- `shots.json` — the `?shot=` scenes those screenshots were taken from.
- `vendor/makefun-game.ts` — the kit's library, copied unchanged.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see [LICENSE](LICENSE).
