// Bootstrap: build the game, wire input, paint on every frame. A
// ?shot=start|play|end&seed=N query stages a screenshot scene instead
// of the live game, and sets window.__shotReady once it is painted.
import { createGame, stepGame } from './state.js';
import { attachInput, createInput } from './input.js';
import { paint } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
canvas.setAttribute('tabindex', '0');
canvas.focus();

if (shot) {
  status.style.display = 'none'; // the shot is the canvas alone
  const { game } = stageShot(shot, seed);
  paint(game);
  paint(game);
  window.__shotReady = true;
} else {
  const game = createGame(seed);
  const input = createInput();
  const controls = attachInput(canvas, game, input);
  let last = performance.now();

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (game.screen === 'play' && !game.paused) {
      stepGame(game, controls.thrustFromKeys(), dt);
    }
    if (game.screen === 'title') {
      game.time += dt;
    }
    if (game.screen === 'over' && game.over) {
      status.textContent = `Mission over — final score ${game.over.finalScore} (grade ${game.over.grade}). Press R to fly again.`;
    }
    paint(game);
    requestAnimationFrame(frame);
  }

  status.textContent = 'WASD / arrows thrust · hold E to scan · click a planet to mark it · P pause · R restart';
  requestAnimationFrame(frame);
}
