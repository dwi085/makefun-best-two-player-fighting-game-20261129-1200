# Ember Clash — Two-Player Fighting Game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/dwi085/makefun-best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/dwi085/makefun-best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Entry for make.fun's **"Make the best two-player fighting game"** bounty ($100, top 50 share) — a complete two-player fighting game on one screen, played in a desktop browser from static files, no network.

## The game

**Ember Clash** — Kira the Ember Fist vs Reno the Storm Blade, duelling at dusk in a mountain dojo under a torii gate. Best of 3 rounds, 60 seconds per round. First to 2 round wins takes the match.

- **Health bars, meter bars and round pips** for both fighters, plus a round timer.
- **Moves with real ranges:** quick jab (short reach), heavy kick (mid reach, more damage and knockback), and a fireball projectile (long range, costs 25 meter — meter builds as you fight).
- **Block** to cut damage to chip, **jump** to dodge, knockback and hitstun on every clean hit, hit sparks, floating damage numbers, screen shake and synthesized sound effects (WebAudio, no audio files).
- **A round ends with a winner:** K.O. slow-mo banner, then the match winner screen with the score and a rematch prompt.

## Controls (one keyboard, two players)

| | Move | Jump | Block | Punch | Kick | Fireball |
|---|---|---|---|---|---|---|
| **P1 — Kira** | A / D | W | S | F | G | H |
| **P2 — Reno** | ← / → | ↑ | ↓ | K | L | O |

Enter starts, R rematches, M mutes. Click also starts.

## Play it

Open `game/index.html` in a desktop browser — it plays straight from its own files, no server or network needed.

## How it is built

- `game/index.html` + `game/src/*.js` — the whole game, vanilla canvas 2D, no libraries, no network requests.
- `main.ts` — the make.fun hand-in program (Node 22, stdlib only): copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored `vendor/makefun-game.ts`.
- `screenshots/` — 4 real renders of this game, taken in headless Chromium while play-testing it.

<sub>Entered on [make.fun](https://make.fun/?ref=h6y3kbkw&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
