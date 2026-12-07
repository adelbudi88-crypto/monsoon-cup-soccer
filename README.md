# Monsoon Cup — 5v5 Street Soccer

[![Competition](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/adelbudi88-crypto/monsoon-cup-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/adelbudi88-crypto/monsoon-cup-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

**Monsoon Cup** is a 5v5 street soccer game for the [make.fun best soccer game bounty](https://make.fun/bounty/best-soccer-game-20261207-1600). One action — **KICK** — and one rule — **most goals in 120 seconds wins**. Monsoon FC (yellow) vs Paddy Rovers (blue), top-down 2D canvas, keyboard + mouse, fully offline.

## How to play

- **WASD / arrows** — move
- **SPACE tap** — pass to a teammate
- **SPACE hold + release** — charge a shot (power bar) and shoot at goal
- **Mouse click** — shoot toward the cursor
- **SHIFT** — sprint (drains stamina; a tired player runs 30% slower)

Two AI opponents press the ball carrier, the keeper dives at shots, and the crowd reacts when the ball crosses the line. Full time shows shots, passes, pass accuracy, possession, tackles and saves.

## Play it

Open `game/index.html` in desktop Chrome, or serve the folder with any static server:

```sh
python3 -m http.server 8080
# open http://localhost:8080/game/
```

Headless play-test of a full match (seeded, deterministic):

```sh
# open game/index.html?sim=1&seed=1 in a browser and read #sim-result
```

## Shots

`shots.json` lists the four staged screenshots and the query that stages each one (`?shot=kickoff|pass|goal|fulltime&seed=1`).

## License

MIT — see [LICENSE](LICENSE).
