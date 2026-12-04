// Staged scenes for the screenshots: the title, a mid-mission scan, and
// a finished mission. The autopilot flies the real game — the same
// stepGame, the same fuel, the same scan — with a simple steer-toward
// the target and brake-as-you-arrive controller.
import { SCAN_RANGE, SCAN_TIME } from './config.js';
import {
  SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, createGame, nearestUnscanned,
  startGame, stepGame,
} from './state.js';

const DT = 1 / 60;
const CRUISE = 210;

/** One autopilot tick toward (tx, ty): steer, brake, arrive. */
function steer(game, tx, ty, arriveDist) {
  const ship = game.ship;
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const dist = Math.hypot(dx, dy) || 1;
  const wantSpeed = Math.min(CRUISE, Math.max(50, dist * 0.9));
  let dvx = (dx / dist) * wantSpeed - ship.vx;
  let dvy = (dy / dist) * wantSpeed - ship.vy;
  // Dodge the nearest rock in the way: push sideways, away from it.
  for (const rock of game.system.asteroids) {
    const rx = ship.x - rock.x;
    const ry = ship.y - rock.y;
    const rd = Math.hypot(rx, ry);
    if (rd < 110) {
      const away = (110 - rd) * 2.2;
      dvx += (rx / (rd || 1)) * away;
      dvy += (ry / (rd || 1)) * away;
    }
  }
  const mag = Math.hypot(dvx, dvy);
  const input = { x: 0, y: 0, scan: false };
  if (mag > 25) {
    input.x = dvx / mag;
    input.y = dvy / mag;
  }
  stepGame(game, input, DT);
  const speed = Math.hypot(ship.vx, ship.vy);
  const now = Math.hypot(tx - ship.x, ty - ship.y);
  return now < arriveDist && speed < 90;
}

/** Fly to a planet and scan it fully. Returns false on running out of road. */
function flyAndScan(game, index, budgetSteps = 60 * 120) {
  const planet = game.system.planets[index];
  for (let step = 0; step < budgetSteps; step += 1) {
    if (game.screen !== SCREEN_PLAY) return false;
    const dist = Math.hypot(planet.x - game.ship.x, planet.y - game.ship.y);
    if (dist < planet.radius + SCAN_RANGE - 10) {
      // In range: hold still-ish and scan.
      stepGame(game, { x: 0, y: 0, scan: true }, DT);
      if (planet.scanned) return true;
      continue;
    }
    steer(game, planet.x, planet.y, planet.radius + SCAN_RANGE - 10);
    if (game.fuel < 12) return false;
  }
  return planet.scanned;
}

/** Fly to Home Station and wait until the tanks are nearly full. */
function refuelAtStation(game) {
  const station = game.system.station;
  for (let step = 0; step < 60 * 90; step += 1) {
    if (game.screen !== SCREEN_PLAY) return false;
    const dist = Math.hypot(station.x - game.ship.x, station.y - game.ship.y);
    const speed = Math.hypot(game.ship.vx, game.ship.vy);
    if (dist < 45 && speed < 60) {
      stepGame(game, { x: 0, y: 0, scan: false }, DT);
      if (game.fuel >= 95) return true;
      continue;
    }
    steer(game, station.x, station.y, 45);
  }
  return game.fuel >= 95;
}

/** Play the whole mission with the autopilot. */
function playMission(game) {
  startGame(game);
  for (let round = 0; round < 10; round += 1) {
    if (game.screen !== SCREEN_PLAY) break;
    const next = nearestUnscanned(game);
    if (next === null) break;
    if (game.fuel < 30) {
      if (!refuelAtStation(game)) break;
    }
    if (!flyAndScan(game, next)) {
      if (game.fuel < 30 && refuelAtStation(game)) continue;
      break;
    }
  }
}

export function stageShot(name, seed) {
  const game = createGame(seed);
  if (name === 'start') {
    return { game, screen: SCREEN_TITLE };
  }
  if (name === 'play') {
    startGame(game);
    // Fly to the first planet and hold the scan half done: a ring in
    // progress, a log already started, fuel spent — mid-mission.
    const first = nearestUnscanned(game);
    const planet = game.system.planets[first];
    for (let step = 0; step < 60 * 90; step += 1) {
      if (game.screen !== SCREEN_PLAY) break;
      const dist = Math.hypot(planet.x - game.ship.x, planet.y - game.ship.y);
      if (dist < planet.radius + SCAN_RANGE - 10) break;
      steer(game, planet.x, planet.y, planet.radius + SCAN_RANGE - 10);
    }
    const holdSteps = Math.round((SCAN_TIME * 0.55) / DT);
    for (let i = 0; i < holdSteps; i += 1) {
      stepGame(game, { x: 0, y: 0, scan: true }, DT);
    }
    return { game, screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    playMission(game);
    return { game, screen: game.screen === SCREEN_OVER ? SCREEN_OVER : SCREEN_PLAY };
  }
  return { game, screen: SCREEN_TITLE };
}
