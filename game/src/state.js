// The mission: ship physics, scanning, fuel, hull, the log and the
// score. No drawing here, no input here — stepGame advances the world
// one tick, and the callers decide what thrust or scan to feed it.
import {
  ARTIFACT_SCORE, ASTEROID_HIT, DRAG, FIELD, FUEL_BURN, FUEL_CACHE,
  FUEL_START, HULL_START, MAX_SPEED, SCAN_RANGE, SCAN_SCORE, SCAN_TIME,
  STAR_GRAVITY, STAR_HEAT_RADIUS, STAR_HEAT_RATE, STAR_MAX_PULL,
  THRUST, TIME_BONUS_MAX, WORLD,
} from './config.js';
import { mulberry32 } from './random.js';
import { advanceSystem, buildStars, buildSystem, STAR } from './system.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export const FIND_TEXT = {
  cache: 'fuel cache — tanks topped up',
  data: 'data vault — old charts recovered',
  artifact: 'ARTIFACT — a relic of the First Survey',
};

export function createGame(seed) {
  const system = buildSystem(seed);
  advanceSystem(system, 0);
  const game = {
    seed,
    rng: mulberry32(seed * 101 + 5),
    system,
    stars: buildStars(seed),
    screen: SCREEN_TITLE,
    time: 0,
    paused: false,
    ship: {
      x: system.station.x + 70,
      y: system.station.y,
      vx: 0,
      vy: 0,
      angle: 0,
      thrusting: false,
    },
    fuel: FUEL_START,
    hull: HULL_START,
    score: 0,
    scanned: 0,
    artifacts: 0,
    scan: { planet: null, progress: 0 },
    target: null, // planet index the player marked, or null
    log: [],
    banner: null,
    particles: [],
    over: null, // { won, reason }
    flash: 0,
  };
  return game;
}

export function startGame(game) {
  const fresh = createGame(game.seed);
  Object.assign(game, fresh, { screen: SCREEN_PLAY });
  logLine(game, 'Undocked from Home Station. Seven planets to chart.');
}

export function logLine(game, text, kind = 'info') {
  game.log.unshift({ text, kind, at: game.time });
  if (game.log.length > 6) game.log.length = 6;
}

function planetAt(game, index) {
  return game.system.planets[index];
}

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Nearest unscanned planet to the ship, or null when all are charted. */
export function nearestUnscanned(game) {
  let best = null;
  let bestDist = Infinity;
  game.system.planets.forEach((planet, i) => {
    if (planet.scanned) return;
    const d = distance(game.ship.x, game.ship.y, planet.x, planet.y);
    if (d < bestDist) { bestDist = d; best = i; }
  });
  return best;
}

function applyFind(game, planet) {
  if (planet.find === 'cache') {
    game.fuel = Math.min(100, game.fuel + FUEL_CACHE);
    logLine(game, `${planet.name}: ${FIND_TEXT.cache} (+${FUEL_CACHE} fuel).`, 'good');
  } else if (planet.find === 'data') {
    game.score += 40;
    logLine(game, `${planet.name}: ${FIND_TEXT.data} (+40).`, 'good');
  } else if (planet.find === 'artifact') {
    game.artifacts += 1;
    game.score += ARTIFACT_SCORE;
    logLine(game, `${planet.name}: ${FIND_TEXT.artifact} (+${ARTIFACT_SCORE}).`, 'good');
  }
  game.banner = { text: `${planet.name} charted`, life: 2.2 };
}

function finishScan(game, planet) {
  planet.scanned = true;
  game.scanned += 1;
  game.score += SCAN_SCORE;
  applyFind(game, planet);
  game.scan = { planet: null, progress: 0 };
  if (game.scanned >= game.system.planets.length) {
    endMission(game, true, 'All seven planets charted. The Reach is mapped.');
  }
}

function endMission(game, won, reason) {
  if (game.screen === SCREEN_OVER) return;
  const timeBonus = won
    ? Math.max(0, Math.round((TIME_BONUS_MAX - game.time) * 0.5))
    : 0;
  const fuelBonus = won ? Math.round(game.fuel) : 0;
  game.score += timeBonus + fuelBonus;
  game.over = {
    won,
    reason,
    timeBonus,
    fuelBonus,
    finalScore: game.score,
    grade: gradeFor(game.score, won),
  };
  game.screen = SCREEN_OVER;
}

export function gradeFor(score, won) {
  if (!won) return 'D';
  if (score >= 1400) return 'S';
  if (score >= 1150) return 'A';
  if (score >= 900) return 'B';
  if (score >= 700) return 'C';
  return 'D';
}

/**
 * One tick. `input` is { x, y, scan } — thrust direction (unit-ish),
 * and whether the scan key is held. `dt` is seconds, clamped by caller.
 */
export function stepGame(game, input, dt) {
  if (game.screen !== SCREEN_PLAY || game.paused) return;
  game.time += dt;
  advanceSystem(game.system, dt);

  const ship = game.ship;

  // The star's pull bends every course: a close pass is a free slingshot.
  const dxStar = STAR.x - ship.x;
  const dyStar = STAR.y - ship.y;
  const distStar = Math.max(90, Math.hypot(dxStar, dyStar));
  const pull = Math.min(STAR_MAX_PULL, STAR_GRAVITY / distStar);
  ship.vx += (dxStar / distStar) * pull * dt;
  ship.vy += (dyStar / distStar) * pull * dt;

  // Thrust: burns fuel, pushes the ship, throws sparks behind it.
  const wantThrust = (input.x !== 0 || input.y !== 0) && game.fuel > 0;
  ship.thrusting = wantThrust;
  if (wantThrust) {
    const len = Math.hypot(input.x, input.y) || 1;
    const ax = (input.x / len) * THRUST;
    const ay = (input.y / len) * THRUST;
    ship.vx += ax * dt;
    ship.vy += ay * dt;
    game.fuel = Math.max(0, game.fuel - FUEL_BURN * dt);
    ship.angle = Math.atan2(ay, ax);
    game.particles.push({
      x: ship.x - Math.cos(ship.angle) * 14,
      y: ship.y - Math.sin(ship.angle) * 14,
      vx: -Math.cos(ship.angle) * 60 + (game.rng() - 0.5) * 30,
      vy: -Math.sin(ship.angle) * 60 + (game.rng() - 0.5) * 30,
      life: 0.4,
    });
  }

  // Drag and speed cap, then move.
  const drag = Math.exp(-DRAG * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MAX_SPEED) {
    ship.vx = (ship.vx / speed) * MAX_SPEED;
    ship.vy = (ship.vy / speed) * MAX_SPEED;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(20, Math.min(WORLD.width - 20, ship.x));
  ship.y = Math.max(20, Math.min(WORLD.height - 20, ship.y));

  // The star's heat: flying too close burns the hull.
  if (distStar < STAR_HEAT_RADIUS + STAR.radius) {
    game.hull -= STAR_HEAT_RATE * dt;
    game.flash = Math.max(game.flash, 0.4);
    if (game.hull <= 0) {
      game.hull = 0;
      endMission(game, false, 'The ship burned in the star’s glare.');
      return;
    }
  }

  // Asteroids: a hit dents the hull and knocks the ship aside.
  for (const rock of game.system.asteroids) {
    const d = distance(ship.x, ship.y, rock.x, rock.y);
    if (d < rock.size + 12) {
      game.hull -= ASTEROID_HIT;
      logLine(game, `Asteroid strike — hull −${ASTEROID_HIT}.`, 'bad');
      const push = Math.max(1, d);
      ship.vx += ((ship.x - rock.x) / push) * 160;
      ship.vy += ((ship.y - rock.y) / push) * 160;
      rock.angle += 0.12; // shove the rock clear so it cannot hit twice
      advanceSystem(game.system, 0);
      game.flash = 0.6;
      if (game.hull <= 0) {
        game.hull = 0;
        endMission(game, false, 'The hull gave out in the asteroid belt.');
        return;
      }
      break;
    }
  }

  // Refuel at Home Station: docking is free, and slow.
  const station = game.system.station;
  if (distance(ship.x, ship.y, station.x, station.y) < 60 && speed < 60) {
    if (game.fuel < 100) {
      game.fuel = Math.min(100, game.fuel + 30 * dt);
    }
  }

  // Scanning: hold E inside a planet's scan ring.
  let inRange = null;
  game.system.planets.forEach((planet, i) => {
    if (planet.scanned) return;
    if (distance(ship.x, ship.y, planet.x, planet.y) < planet.radius + SCAN_RANGE) {
      inRange = i;
    }
  });
  if (input.scan && inRange !== null) {
    if (game.scan.planet !== inRange) game.scan = { planet: inRange, progress: 0 };
    game.scan.progress += dt / SCAN_TIME;
    if (game.scan.progress >= 1) finishScan(game, planetAt(game, inRange));
  } else {
    game.scan = { planet: null, progress: 0 };
  }

  // Stranded: no fuel, barely moving, nowhere near the station.
  if (game.fuel <= 0 && speed < 12
    && distance(ship.x, ship.y, station.x, station.y) > 120) {
    endMission(game, false, 'Out of fuel, adrift between the planets.');
    return;
  }

  // Particles and banner decay.
  for (const p of game.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  if (game.banner) {
    game.banner.life -= dt;
    if (game.banner.life <= 0) game.banner = null;
  }
  if (game.flash > 0) game.flash -= dt;
}

export function cameraFor(game) {
  const ship = game.ship;
  return {
    x: Math.max(0, Math.min(WORLD.width - FIELD.width, ship.x - FIELD.width / 2)),
    y: Math.max(0, Math.min(WORLD.height - FIELD.height, ship.y - FIELD.height / 2)),
  };
}
