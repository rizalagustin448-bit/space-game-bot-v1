// Keyboard and mouse: thrust, scan, marking a planet, pausing and
// restarting. The game never reads keys itself — this file turns events
// into the small input object stepGame takes.
import { FIELD } from './config.js';
import { cameraFor } from './state.js';
import {
  SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, startGame,
} from './state.js';

export function createInput() {
  return {
    keys: new Set(),
    scanHeld: false,
  };
}

function thrustFromKeys(input) {
  let x = 0;
  let y = 0;
  const k = input.keys;
  if (k.has('ArrowLeft') || k.has('a') || k.has('A')) x -= 1;
  if (k.has('ArrowRight') || k.has('d') || k.has('D')) x += 1;
  if (k.has('ArrowUp') || k.has('w') || k.has('W')) y -= 1;
  if (k.has('ArrowDown') || k.has('s') || k.has('S')) y += 1;
  return { x, y, scan: input.scanHeld };
}

export function attachInput(canvas, game, input) {
  function toWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const cam = cameraFor(game);
    return {
      x: ((clientX - rect.left) / rect.width) * FIELD.width + cam.x,
      y: ((clientY - rect.top) / rect.height) * FIELD.height + cam.y,
    };
  }

  canvas.addEventListener('click', (event) => {
    if (game.screen === SCREEN_TITLE) {
      startGame(game);
      return;
    }
    if (game.screen !== SCREEN_PLAY) return;
    const p = toWorld(event.clientX, event.clientY);
    // Mark the nearest planet within a generous click radius.
    let best = null;
    let bestDist = 90;
    game.system.planets.forEach((planet, i) => {
      const d = Math.hypot(p.x - planet.x, p.y - planet.y);
      if (d < bestDist) { bestDist = d; best = i; }
    });
    game.target = best;
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(key)) {
      event.preventDefault();
    }
    if (game.screen === SCREEN_TITLE && (key === 'Enter' || key === ' ')) {
      startGame(game);
      return;
    }
    if (game.screen === SCREEN_OVER && (key === 'r' || key === 'R')) {
      startGame(game);
      return;
    }
    if (game.screen !== SCREEN_PLAY) return;
    if (key === 'p' || key === 'P') {
      game.paused = !game.paused;
      return;
    }
    if (key === 'r' || key === 'R') {
      startGame(game);
      return;
    }
    if (key === 'e' || key === 'E') input.scanHeld = true;
    input.keys.add(key);
  });

  window.addEventListener('keyup', (event) => {
    if (event.key === 'e' || event.key === 'E') input.scanHeld = false;
    input.keys.delete(event.key);
  });

  window.addEventListener('blur', () => {
    input.keys.clear();
    input.scanHeld = false;
  });

  return { thrustFromKeys: () => thrustFromKeys(input) };
}
