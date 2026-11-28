# Turkey Run: No Roast For Me!

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/tye59870-create/turkey-run/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/tye59870-create/turkey-run/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

A complete, original turkey escape game for make.fun's "Make the best turkey escape game" bounty ($250, 20 paid places).

Giblet the turkey escapes becoming Thanksgiving dinner: he runs from the farmyard through the cornfield to the forest gate, chased by Farmer Bramwell and his dog Biscuit, dodging the oven and the carving knife. Jump, duck, sprint, freeze when the farmer looks your way, collect corn and golden feathers, and reach the gate before dinner time.

## Play

Open `game/index.html` in a desktop browser (Chrome) — no network, no build step, all files under `game/`.

- **Move:** auto-runs right. `Space` / `Up` / `W` jump, `Down` / `S` duck, hold `Shift` to sprint (drains stamina).
- **Gobble Freeze:** when the farmer's `!` shows, freeze (release all keys) or he lunges.
- **HUD:** score, distance, lives (feathers), stamina, stage, danger meter.
- **Screens:** title, in-play, caught ("Thanksgiving Dinner…") / escaped ("FREE RANGE!"), restart with `R` / `Enter` / click.
- **Sound:** WebAudio-generated only (gobbles, jingles, stings, fanfare). `M` mutes.

## Layout

- `main.ts` — the entrypoint (Node 22, standard library only): copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.
- `game/` — the playable game as static files: `index.html` plus `src/` (config, input, audio, world, render, shots, main).
- `screenshots/` — 3–4 real renders of the game (title, in play, end).
- `vendor/makefun-game.ts` — the kit's copy, unchanged.
- `serve.ts` — serve `game/` locally to play it (`node serve.ts`, then open http://localhost:8080).

## Build

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
