[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/lluo38403-cyber/best-gardening-game-20261201/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/lluo38403-cyber/best-gardening-game-20261201/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

# Verdant Acres · 翠绿田园

A 2D canvas gardening management game, built for the
[make.fun best-gardening-game competition](https://make.fun/bounty/best-gardening-game-20261201-2200)
($100, first blind-review round closes 2026-12-02 12:00 CST).

Plant seeds on 24 garden beds, water them, fertilize, chase off bugs, harvest
and sell — and earn **300 gold in 12 days** across four seasons (spring,
summer, autumn, winter, 3 days each). Rain waters every bed for free,
in-season crops sell for +50%, market orders pay 1.5×, and winter growth runs
at half speed. Score = gold + harvests × 10 + orders × 25.

## How to play

| Key / click | Action |
| --- | --- |
| 1–5 | Pick a seed: Lettuce (1 day) · Carrot (2) · Sunflower (2) · Tomato (3) · Pumpkin (4) |
| Click a bed | Sow the selected seed, or water / fertilize / spray the crop there |
| 6 / 7 / 8 | Water · Fertilizer · Bug spray |
| 9 or click a ripe bed | Harvest into the basket |
| Sell All | Sell the whole basket at the day's prices |
| Market orders | Deliver the crops in your basket for 1.5× the price |
| Space | Next day (energy refills, crops grow, weather rolls) |
| M / H | Mute · Help |

Each sowing, watering, fertilizing and spraying costs 1 energy; you get 12
energy a day. Soil stays damp into the next day, so a watered bed keeps
growing. A pest stops its bed growing until you spray it.

## Run it

Pure static files — no build step, no libraries, no network requests:

```sh
# serve game/ however you like, e.g. with the kit's tiny server:
node serve.ts        # game/ on http://localhost:8080
```

Open `game/index.html` in any desktop browser. `?shot=spring-water&seed=1`
(also `summer-rain`, `autumn-harvest`, `win`) loads a staged scene used for
the screenshots.

## Build the submission

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
```

`main.ts` (Node 22+, standard library only) copies `game/` and `screenshots/`
into the output directory and writes `dossier.json` with the vendored
`vendor/makefun-game.ts` library. Running it twice produces byte-identical
output.

## Files

- `game/index.html` + `game/src/` — the game (config, random, garden, world,
  audio, render, input, shots, main), about 1,900 lines, ES modules only
- `main.ts` — the submission entrypoint
- `vendor/makefun-game.ts` — the make.fun dossier library, verbatim from the kit
- `screenshots/` — 4 gameplay screenshots, 1280×720
- `.makefun/owner.json` — the prize wallet

## License

MIT — see [LICENSE](LICENSE).
