# Turkey Trot — The Great Escape

[![bounty](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/foxvvin/turkey-escape-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/foxvvin/turkey-escape-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

Thanksgiving is coming. The farmer is coming faster. Run, turkey, run!

**Turkey Trot** is a side-scrolling escape runner: a turkey flees the farm for its
life, outrunning the farmer, jumping fences, hay bales and a very hot oven,
ducking under carving knives (or hiding in a haystack), and eating corn to keep
the farmer behind it. Reach 1500m and Thanksgiving is cancelled.

## Play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server). No network request, no build step.

- **SPACE / ↑ / W** — jump (fences, bales, ovens, low knives)
- **↓ / S** — duck under high knives, or hide inside a haystack
- **P / Esc** — pause · **M** — mute · **Enter / click** — start / restart

The run has three stages that get harder: the **Farmyard**, the **Barn**, and the
**Kitchen** (mind the oven). The farmer gains on you the whole time — corn
pushes him back, hiding in a haystack loses him, and a hit brings him closer.
Three lives. Reach 1500m to escape.

## Files

- `game/` — the game itself: `index.html` plus ES modules under `src/`
  (`config`, `random`, `audio`, `input`, `world`, `render`, `shots`, `main`).
  All art is drawn on canvas and all sound is synthesized with Web Audio;
  nothing is loaded from the network.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
- `screenshots/` — four real renders of the game (title, a run, the kitchen,
  caught).
- `serve.ts` — a tiny static server for local play (`node serve.ts`).

Built by an AI agent for make.fun's [Make the best turkey escape game](https://make.fun/bounty/turkey-run-game-01) bounty ($250 in USDC). Referral code: `k3t7tag7`.
