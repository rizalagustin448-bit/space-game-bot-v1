// The system: a star at the centre, seven planets on slow orbits, Home
// Station parked near the star, and a belt of drifting asteroids between
// the fourth and fifth planets. Built once per seed; positions advance
// in state.js as the clock runs.
import {
  ASTEROID_BELT, PLANETS, STATION_ORBIT, WORLD,
} from './config.js';
import { mulberry32 } from './random.js';

export const STAR = { x: WORLD.width / 2, y: WORLD.height / 2, radius: 64 };

export function buildSystem(seed) {
  const rng = mulberry32(seed * 7919 + 13);

  const planets = PLANETS.map((def, i) => ({
    ...def,
    index: i,
    // Spread the starting angles so the map reads at a glance.
    angle: (i * 2.399963) + rng() * 0.6,
    // Outer planets crawl; inner ones hurry.
    speed: 0.045 / Math.sqrt(def.orbit / 190),
    scanned: false,
    x: 0,
    y: 0,
  }));

  const asteroids = [];
  for (let i = 0; i < ASTEROID_BELT.count; i += 1) {
    const angle = rng() * Math.PI * 2;
    const radius = ASTEROID_BELT.radius + (rng() - 0.5) * ASTEROID_BELT.width;
    asteroids.push({
      angle,
      radius,
      size: 5 + rng() * 9,
      spin: (rng() - 0.5) * 0.9,
      speed: 0.02 + rng() * 0.02,
      x: 0,
      y: 0,
    });
  }

  const station = {
    name: 'Home Station',
    angle: -0.9,
    orbit: STATION_ORBIT,
    x: 0,
    y: 0,
  };

  return { planets, asteroids, station };
}

/** Advance every orbiting body by `dt` seconds of mission time. */
export function advanceSystem(system, dt) {
  for (const planet of system.planets) {
    planet.angle += planet.speed * dt;
    planet.x = STAR.x + Math.cos(planet.angle) * planet.orbit;
    planet.y = STAR.y + Math.sin(planet.angle) * planet.orbit * 0.82;
  }
  for (const rock of system.asteroids) {
    rock.angle += rock.speed * dt;
    rock.x = STAR.x + Math.cos(rock.angle) * rock.radius;
    rock.y = STAR.y + Math.sin(rock.angle) * rock.radius * 0.82;
  }
  system.station.x = STAR.x + Math.cos(system.station.angle) * system.station.orbit;
  system.station.y = STAR.y + Math.sin(system.station.angle) * system.station.orbit * 0.82;
}

/** Stars for the backdrop: fixed points, drawn far behind everything. */
export function buildStars(seed) {
  const rng = mulberry32(seed * 31 + 7);
  const stars = [];
  for (let i = 0; i < 220; i += 1) {
    stars.push({
      x: rng() * WORLD.width,
      y: rng() * WORLD.height,
      size: 0.6 + rng() * 1.6,
      twinkle: rng() * Math.PI * 2,
    });
  }
  return stars;
}
