# Build Plan — Starline Cadet

## Architecture

Vanilla JS static site, zero dependencies, canvas 2D.

- `js/sim.js` — dogfight sim: movement, AI, waves, ranks, capital boss
- `js/render.js` — starfield, station, ships, HUD, screens
- `js/game.js` — input shell (mouse aim, click fire, W thrust)
- `tests/smoke.js` — headless Node test driving `SIM.step`

## Fidelity notes

All mechanics invented — ISO contents never inspected.
