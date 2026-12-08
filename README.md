# Waves Park Derby

[![Waves Park Derby](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/k1ubbh0ppers/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/k1ubbh0ppers/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

An original 2D football game: **Wuxi Waves** (blue) vs **Harbor Reds** (red) in a
5-a-side derby at the fictional Waves Park. No libraries, no network, no build step —
plain static files under `game/`, playable by opening `game/index.html` in desktop Chrome.

## How to play

| Input | Action |
| --- | --- |
| WASD / arrow keys | Move the ringed player |
| Shift | Sprint (drains stamina; tired legs run slow) |
| Mouse click | Pass towards the click — the best-placed teammate receives it |
| Hold Space, release | Charge and release a shot at goal (the ball lifts off the grass) |
| R / click | Restart after full time |

## The match

- **2 minutes** on the clock (shown counting up, 00:00 → 02:00). The whistle blows at
  2:00 — or earlier, if a team reaches **3 goals**.
- 5-a-side with a goalkeeper on each side. Your AI teammates spread out, make forward
  runs and offer passing lanes; the Reds press your ball carrier in pairs, and their
  keeper tracks the ball along the line.
- A pass travels with a visible trail; a shot rises with a shadow on the grass; a goal
  brings a celebration banner, a crowd roar and a bouncing North Stand.
- Full time shows the final score plus shots and passes for both teams.

## Screenshots (deterministic scenes)

Serve the game (`node serve.ts`, http://localhost:8080) and open:

- `?shot=start&seed=1` — kick-off formation, title banner, 0–0, clock 00:00
- `?shot=play&seed=1` — mid-match attack, 1–0, clock 01:12, ball in motion
- `?shot=goal&seed=1` — goal celebration, ball in the net, 2–1
- `?shot=end&seed=1` — full time, final score and match statistics

## Structure

- `game/src/config.js` — pitch, teams, rules, speeds
- `game/src/random.js` — seeded random (mulberry32)
- `game/src/input.js` — keyboard and mouse state
- `game/src/physics.js` — ball movement, bounces, goal detection
- `game/src/players.js` — teams, formations, movement, stamina
- `game/src/ai.js` — teammate runs, pressing, goalkeepers, AI shooting
- `game/src/shots.js` — the deterministic screenshot scenes
- `game/src/audio.js` — synthesized whistle, kicks and crowd (WebAudio, no files)
- `game/src/render.js` — everything drawn on the canvas
- `game/src/main.js` — the match loop, passing, shooting, goals, clock

## Hand-in

```sh
node serve.ts            # play at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
```

All art, names and sounds are original. MIT licensed — see `LICENSE`.
