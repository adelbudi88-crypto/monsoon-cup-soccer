# Monsoon Cup — 5v5 Street Soccer

[![Competition](https://make.fun/badge/best-soccer-game-20261207-1600/adelbudi88-crypto/monsoon-cup-soccer/competition.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/adelbudi88-crypto/monsoon-cup-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/adelbudi88-crypto/monsoon-cup-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

One action, one rule. **KICK** the ball — Space tap passes, Space hold
charges a shot, click shoots at the cursor — and the team with the most
goals in 120 seconds wins the Monsoon Cup. Monsoon FC (yellow) vs Paddy
Rovers (blue), 5v5, top-down 2D canvas, keyboard + mouse, fully offline.

## Play

```sh
node serve.ts
# open http://localhost:8080
```

- **WASD / arrows** — move the controlled player (white triangle marker)
- **SPACE tap** — pass to the nearest teammate in your facing direction
- **SPACE hold + release** — charge a shot (power bar 0–100%) at the goal
- **CLICK** — shoot toward the cursor
- **SHIFT** — sprint (drains stamina; a tired player runs 38% slower)

The two nearest defenders press the ball carrier, goalkeepers track the
ball, and a steal needs 0.4 s of close pressure. After a goal the other
team kicks off; at 00:00 the FULL TIME panel shows shots, passes,
possession, tackles and saves.

## Screenshots

Staged by the game's own code (`game/shots.js`, `?shot=` query):

1. `1-kickoff.jpg` — mid-play cover: pitch, two goals, two teams, ball,
   scoreboard, clock, stamina bars, pass line, control strip
2. `2-pass.jpg` — a pass travelling, ringed receiver, two pressers
3. `3-goal.jpg` — GOAL! banner, ball over the line, crowd roaring
4. `4-fulltime.jpg` — FULL TIME panel with five stat rows

## Structure

| File | One job |
|---|---|
| `game/config.js` | the rulebook (120 s, 5v5, speeds, stamina) |
| `game/input.js` | keyboard + mouse, the one KICK action |
| `game/match.js` | clock, goals, kickoff, full time |
| `game/teams.js` | pressing, shape, goalkeeping, AI decisions |
| `game/physics.js` | kick, pass, shoot, ball arc, goal detection |
| `game/stamina.js` | sprint drain, recovery, tired speed |
| `game/render.js` | pitch, crowd, players, ball, HUD, banners |
| `game/shots.js` | staged screenshot scenes |
| `game/main.js` | boot + 60 fps loop + headless play-test |
| `main.ts` | hand-in program (copies game/ + screenshots/) |

Entry for the make.fun bounty
[best-soccer-game-20261207-1600](https://make.fun/bounty/best-soccer-game-20261207-1600)
($100, 50 paid). Vanilla canvas 2D, no libraries, no network, no
`eval`/`new Function`.
