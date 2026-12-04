[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/rizalagustin448-bit/space-game-bot-v1/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/rizalagustin448-bit/space-game-bot-v1/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# STARHAUL — Chart the Reach

You are the surveyor of the Reach, a star system no one has charted. Fly
out from Home Station, scan all seven planets, and bring the chart home.

Thrust costs fuel and coasting is free, so every burn is a decision: ride
the star's gravity, slingshot past a planet, or spend the fuel and go
straight. Scanning a planet reveals what it hides — a fuel cache, an
artifact, a data vault, or a radiation storm — and what you find changes
where you fly next. The outer planets hold the richest finds. Asteroids
in the belt will dent your hull; the star's heat will do worse.

Controls: WASD or arrow keys to thrust, hold E to scan near a planet,
click a planet to mark it as your destination, P to pause, R to restart.

Scoring: 100 per planet scanned, 150 per artifact, plus fuel left and a
time bonus. Grades run S down to D.

A complete game in plain files under `game/`, no network, no build step.
Serve it with `node serve.ts` and open http://localhost:8080. The
screenshots in `screenshots/` are staged with the game's own autopilot
(`game/src/shots.js`), which flies the real rules — the same thrust,
fuel, gravity and scan as a player gets.
