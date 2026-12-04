// Field, palette and tuning for STARHAUL. One file, all the numbers the
// rest of the game reads: nothing here knows about canvas or input.
export const FIELD = { width: 1280, height: 720 };
export const WORLD = { width: 2400, height: 1600 };

export const FONT = 'Georgia, serif';
export const FONT_UI = 'system-ui, sans-serif';

export const PALETTE = {
  space: '#05080f',
  deep: '#0a1220',
  panel: '#0e1826',
  line: '#2a3d55',
  cream: '#f4ead2',
  dim: '#8fa3b8',
  gold: '#e8b23a',
  green: '#7fd39a',
  red: '#e06a5e',
  cyan: '#6fc3d8',
};

// Ship and flight.
export const THRUST = 170; // px/s^2 while burning
export const DRAG = 0.10; // velocity kept per second is e^-DRAG
export const MAX_SPEED = 340;
export const FUEL_BURN = 5.5; // fuel per second of thrust
export const FUEL_START = 120;
export const FUEL_CACHE = 25; // fuel a cache discovery adds
export const HULL_START = 100;
export const ASTEROID_HIT = 12;
export const STAR_HEAT_RADIUS = 70; // past the star's edge: hull burns inside this
export const STAR_HEAT_RATE = 9; // hull per second in the heat

// The star's pull: acceleration = STAR_GRAVITY / r, capped, so a close
// pass bends the ship without swallowing it.
export const STAR_GRAVITY = 12000;
export const STAR_MAX_PULL = 80;

// Scanning.
export const SCAN_RANGE = 90; // past the planet's edge
export const SCAN_TIME = 1.4; // seconds of holding E
export const SCAN_SCORE = 100;
export const ARTIFACT_SCORE = 150;
export const TIME_BONUS_MAX = 600; // seconds under which time pays

// Seven planets, inner to outer. `find` is what a scan reveals.
export const PLANETS = [
  { name: 'Ember', color: '#d97b4a', radius: 26, orbit: 190, find: 'cache' },
  { name: 'Vela', color: '#7fb3d9', radius: 30, orbit: 300, find: 'data' },
  { name: 'Tarn', color: '#a8a29a', radius: 24, orbit: 410, find: 'artifact' },
  { name: 'Mire', color: '#6fae7e', radius: 34, orbit: 520, find: 'cache' },
  { name: 'Halcyon', color: '#c9a3d8', radius: 30, orbit: 640, find: 'data' },
  { name: 'Gallow', color: '#d8c56f', radius: 36, orbit: 770, find: 'artifact' },
  { name: 'Nadir', color: '#8fb8c9', radius: 28, orbit: 900, find: 'artifact' },
];

export const ASTEROID_BELT = { radius: 585, width: 90, count: 42 };
export const STATION_ORBIT = 230; // Home Station parks this far from the star
