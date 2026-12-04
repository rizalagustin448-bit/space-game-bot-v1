// Every pixel the game draws: the title card, the star map with its
// ship, planets, belt and HUD, and the mission report. Nothing here
// changes the game — it only reads it.
import {
  FIELD, FONT, FONT_UI, PALETTE, SCAN_RANGE, WORLD,
} from './config.js';
import { cameraFor } from './state.js';
import { STAR } from './system.js';

function text(d, s, x, y, font, fill, align = 'left') {
  d.font = font;
  d.textAlign = align;
  d.textBaseline = 'middle';
  d.fillStyle = fill;
  d.fillText(s, x, y);
}

function bar(d, x, y, w, h, frac, fill, empty) {
  d.fillStyle = empty;
  d.fillRect(x, y, w, h);
  d.fillStyle = fill;
  d.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
}

function fmtTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function drawStars(d, game, cam) {
  for (const star of game.stars) {
    const sx = star.x - cam.x;
    const sy = star.y - cam.y;
    if (sx < -4 || sx > FIELD.width + 4 || sy < -4 || sy > FIELD.height + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(game.time * 1.5 + star.twinkle);
    d.globalAlpha = tw;
    d.fillStyle = '#dfe9f5';
    d.fillRect(sx, sy, star.size, star.size);
  }
  d.globalAlpha = 1;
}

function drawOrbits(d, game, cam) {
  d.strokeStyle = 'rgba(143,163,184,0.18)';
  d.setLineDash([4, 8]);
  d.lineWidth = 1;
  for (const planet of game.system.planets) {
    d.beginPath();
    d.ellipse(
      STAR.x - cam.x, STAR.y - cam.y,
      planet.orbit, planet.orbit * 0.82, 0, 0, Math.PI * 2,
    );
    d.stroke();
  }
  d.setLineDash([]);
  // The belt: a faint dotted ring.
  d.strokeStyle = 'rgba(143,163,184,0.10)';
  d.beginPath();
  d.ellipse(STAR.x - cam.x, STAR.y - cam.y, 585, 585 * 0.82, 0, 0, Math.PI * 2);
  d.stroke();
}

function drawStar(d, cam) {
  const sx = STAR.x - cam.x;
  const sy = STAR.y - cam.y;
  const glow = d.createRadialGradient(sx, sy, 10, sx, sy, 150);
  glow.addColorStop(0, 'rgba(232,178,58,0.55)');
  glow.addColorStop(0.5, 'rgba(232,178,58,0.12)');
  glow.addColorStop(1, 'rgba(232,178,58,0)');
  d.fillStyle = glow;
  d.beginPath();
  d.arc(sx, sy, 150, 0, Math.PI * 2);
  d.fill();
  d.fillStyle = '#f2c14e';
  d.beginPath();
  d.arc(sx, sy, STAR.radius, 0, Math.PI * 2);
  d.fill();
  d.fillStyle = '#f7d774';
  d.beginPath();
  d.arc(sx - 14, sy - 12, 30, 0, Math.PI * 2);
  d.fill();
  text(d, 'HELIOS', sx, sy + STAR.radius + 18, `bold 13px ${FONT_UI}`, PALETTE.dim, 'center');
}

function drawStation(d, game, cam) {
  const s = game.system.station;
  const sx = s.x - cam.x;
  const sy = s.y - cam.y;
  d.strokeStyle = PALETTE.cyan;
  d.lineWidth = 2;
  d.strokeRect(sx - 14, sy - 8, 28, 16);
  d.fillStyle = PALETTE.cyan;
  d.fillRect(sx - 4, sy - 4, 8, 8);
  text(d, 'HOME STATION', sx, sy - 24, `bold 11px ${FONT_UI}`, PALETTE.cyan, 'center');
}

function drawPlanets(d, game, cam) {
  for (const planet of game.system.planets) {
    const px = planet.x - cam.x;
    const py = planet.y - cam.y;
    // Scan ring while the player holds E in range.
    if (game.scan.planet === planet.index) {
      d.strokeStyle = PALETTE.gold;
      d.lineWidth = 3;
      d.beginPath();
      d.arc(px, py, planet.radius + SCAN_RANGE * 0.5, -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * game.scan.progress);
      d.stroke();
    } else if (!planet.scanned) {
      d.strokeStyle = 'rgba(232,178,58,0.25)';
      d.lineWidth = 1;
      d.setLineDash([3, 6]);
      d.beginPath();
      d.arc(px, py, planet.radius + SCAN_RANGE * 0.5, 0, Math.PI * 2);
      d.stroke();
      d.setLineDash([]);
    }
    d.fillStyle = planet.color;
    d.beginPath();
    d.arc(px, py, planet.radius, 0, Math.PI * 2);
    d.fill();
    // A band and a shadow so each world reads as a place, not a dot.
    d.fillStyle = 'rgba(0,0,0,0.22)';
    d.beginPath();
    d.arc(px, py, planet.radius, 0.3, Math.PI - 0.3);
    d.fill();
    d.fillStyle = 'rgba(255,255,255,0.18)';
    d.fillRect(px - planet.radius * 0.7, py - planet.radius * 0.25, planet.radius * 1.4, 4);
    const label = planet.scanned ? `${planet.name} ✓` : planet.name;
    text(d, label, px, py + planet.radius + 16,
      `bold 13px ${FONT_UI}`, planet.scanned ? PALETTE.green : PALETTE.cream, 'center');
  }
}

function drawAsteroids(d, game, cam) {
  d.fillStyle = '#7a7268';
  for (const rock of game.system.asteroids) {
    const rx = rock.x - cam.x;
    const ry = rock.y - cam.y;
    if (rx < -20 || rx > FIELD.width + 20 || ry < -20 || ry > FIELD.height + 20) continue;
    d.save();
    d.translate(rx, ry);
    d.rotate(rock.angle);
    d.beginPath();
    d.moveTo(-rock.size, -rock.size * 0.6);
    d.lineTo(0, -rock.size);
    d.lineTo(rock.size, -rock.size * 0.4);
    d.lineTo(rock.size * 0.7, rock.size * 0.7);
    d.lineTo(-rock.size * 0.6, rock.size * 0.8);
    d.closePath();
    d.fill();
    d.restore();
  }
}

function drawShip(d, game, cam) {
  const ship = game.ship;
  const sx = ship.x - cam.x;
  const sy = ship.y - cam.y;
  d.save();
  d.translate(sx, sy);
  d.rotate(ship.angle);
  if (ship.thrusting) {
    const flicker = 22 + 6 * Math.sin(game.time * 40);
    d.fillStyle = '#f2a541';
    d.beginPath();
    d.moveTo(-12, -5);
    d.lineTo(-12 - flicker, 0);
    d.lineTo(-12, 5);
    d.closePath();
    d.fill();
  }
  d.fillStyle = PALETTE.cream;
  d.beginPath();
  d.moveTo(18, 0);
  d.lineTo(-12, -10);
  d.lineTo(-6, 0);
  d.lineTo(-12, 10);
  d.closePath();
  d.fill();
  d.fillStyle = PALETTE.cyan;
  d.beginPath();
  d.arc(6, 0, 3.5, 0, Math.PI * 2);
  d.fill();
  d.restore();
  // Velocity vector: the drift you can see.
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 40) {
    d.strokeStyle = 'rgba(111,195,216,0.6)';
    d.lineWidth = 2;
    d.beginPath();
    d.moveTo(sx, sy);
    d.lineTo(sx + (ship.vx / speed) * 46, sy + (ship.vy / speed) * 46);
    d.stroke();
  }
}

function drawParticles(d, game, cam) {
  for (const p of game.particles) {
    d.globalAlpha = Math.max(0, p.life / 0.4);
    d.fillStyle = '#f2a541';
    d.fillRect(p.x - cam.x - 1.5, p.y - cam.y - 1.5, 3, 3);
  }
  d.globalAlpha = 1;
}

function drawNavLine(d, game, cam) {
  if (game.target === null) return;
  const planet = game.system.planets[game.target];
  if (!planet || planet.scanned) return;
  const sx = game.ship.x - cam.x;
  const sy = game.ship.y - cam.y;
  const px = planet.x - cam.x;
  const py = planet.y - cam.y;
  d.strokeStyle = 'rgba(232,178,58,0.5)';
  d.setLineDash([6, 8]);
  d.lineWidth = 1.5;
  d.beginPath();
  d.moveTo(sx, sy);
  d.lineTo(px, py);
  d.stroke();
  d.setLineDash([]);
  const dist = Math.round(Math.hypot(planet.x - game.ship.x, planet.y - game.ship.y));
  text(d, `${planet.name} — ${dist} km`, (sx + px) / 2, (sy + py) / 2 - 10,
    `bold 12px ${FONT_UI}`, PALETTE.gold, 'center');
}

function drawHud(d, game) {
  d.fillStyle = 'rgba(5,8,15,0.72)';
  d.fillRect(0, 0, FIELD.width, 52);
  d.fillStyle = PALETTE.line;
  d.fillRect(0, 52, FIELD.width, 1);

  text(d, 'STARHAUL', 18, 27, `bold 20px ${FONT}`, PALETTE.cream);
  text(d, `SCORE ${game.score}`, 190, 27, `bold 15px ${FONT_UI}`, PALETTE.cream);
  text(d, `⏱ ${fmtTime(game.time)}`, 300, 27, `15px ${FONT_UI}`, PALETTE.dim);

  // Fuel gauge.
  text(d, 'FUEL', 430, 20, `bold 11px ${FONT_UI}`, PALETTE.dim);
  bar(d, 430, 28, 170, 12, game.fuel / 100,
    game.fuel < 25 ? PALETTE.red : PALETTE.gold, '#1c2836');
  text(d, `${Math.round(game.fuel)}`, 606, 34, `bold 13px ${FONT_UI}`, PALETTE.cream);
  // Hull gauge.
  text(d, 'HULL', 640, 20, `bold 11px ${FONT_UI}`, PALETTE.dim);
  bar(d, 640, 28, 120, 12, game.hull / 100,
    game.hull < 30 ? PALETTE.red : PALETTE.green, '#1c2836');
  text(d, `${Math.round(game.hull)}`, 766, 34, `bold 13px ${FONT_UI}`, PALETTE.cream);

  text(d, `◈ ${game.artifacts}/3 artifacts`, 820, 27, `15px ${FONT_UI}`, PALETTE.gold);
  text(d, `● ${game.scanned}/7 charted`, 990, 27, `15px ${FONT_UI}`,
    game.scanned === 7 ? PALETTE.green : PALETTE.cream);

  // The log: what was found, newest on top.
  const lx = FIELD.width - 330;
  const ly = 66;
  d.fillStyle = 'rgba(5,8,15,0.66)';
  d.fillRect(lx, ly, 314, 24 + game.log.length * 20);
  text(d, 'SHIP’S LOG', lx + 12, ly + 12, `bold 11px ${FONT_UI}`, PALETTE.dim);
  game.log.forEach((entry, i) => {
    // Keep each line inside the panel: cut it with an ellipsis.
    let line = entry.text;
    d.font = `13px ${FONT_UI}`;
    while (line.length > 4 && d.measureText(line).width > 290) {
      line = line.slice(0, -2);
    }
    if (line !== entry.text) line = `${line}…`;
    text(d, line, lx + 12, ly + 32 + i * 20, `13px ${FONT_UI}`,
      entry.kind === 'bad' ? PALETTE.red : entry.kind === 'good' ? PALETTE.green : PALETTE.cream);
  });

  // Scan hint when a planet is in range, under the HUD bar.
  if (game.scan.planet !== null) {
    const planet = game.system.planets[game.scan.planet];
    text(d, `SCANNING ${planet.name}… ${Math.round(game.scan.progress * 100)}%`,
      FIELD.width / 2, 76, `bold 16px ${FONT_UI}`, PALETTE.gold, 'center');
  } else {
    const near = game.system.planets.some((planet) => !planet.scanned
      && Math.hypot(game.ship.x - planet.x, game.ship.y - planet.y)
        < planet.radius + SCAN_RANGE);
    if (near) {
      text(d, 'Hold E to scan', FIELD.width / 2, 76,
        `bold 15px ${FONT_UI}`, PALETTE.cream, 'center');
    }
  }

  // Discovery banner.
  if (game.banner) {
    d.globalAlpha = Math.min(1, game.banner.life);
    text(d, game.banner.text, FIELD.width / 2, 120, `bold 26px ${FONT}`, PALETTE.gold, 'center');
    d.globalAlpha = 1;
  }
  // Damage flash.
  if (game.flash > 0) {
    d.fillStyle = `rgba(224,106,94,${Math.min(0.25, game.flash * 0.4)})`;
    d.fillRect(0, 0, FIELD.width, FIELD.height);
  }
}

function drawTitle(d, game) {
  const cam = { x: WORLD.width / 2 - FIELD.width / 2, y: WORLD.height / 2 - FIELD.height / 2 };
  drawStars(d, game, cam);
  drawOrbits(d, game, cam);
  drawStar(d, cam);
  for (const planet of game.system.planets) {
    const px = planet.x - cam.x;
    const py = planet.y - cam.y;
    d.fillStyle = planet.color;
    d.beginPath();
    d.arc(px, py, planet.radius, 0, Math.PI * 2);
    d.fill();
  }
  d.fillStyle = 'rgba(5,8,15,0.55)';
  d.fillRect(0, 0, FIELD.width, FIELD.height);
  text(d, 'STARHAUL', FIELD.width / 2, 150, `bold 84px ${FONT}`, PALETTE.cream, 'center');
  text(d, 'Chart the Reach', FIELD.width / 2, 215, `italic 30px ${FONT}`, PALETTE.gold, 'center');
  text(d, 'Seven planets. One ship. Fuel for the choices you make.',
    FIELD.width / 2, 258, `18px ${FONT_UI}`, PALETTE.dim, 'center');

  d.fillStyle = 'rgba(244,234,210,0.94)';
  d.strokeStyle = PALETTE.gold;
  d.lineWidth = 2;
  const panel = { x: 330, y: 300, w: 620, h: 240 };
  d.beginPath();
  d.roundRect(panel.x, panel.y, panel.w, panel.h, 12);
  d.fill();
  d.stroke();
  text(d, 'HOW TO FLY', FIELD.width / 2, 330, `bold 18px ${FONT_UI}`, '#1a2432', 'center');
  const lines = [
    '1. Thrust with WASD or the arrow keys — every burn costs fuel.',
    '2. Coast for free, and let the star’s gravity bend your course.',
    '3. Hold E near a planet to scan it and log what it hides.',
    '4. Click a planet to mark it; the line shows the way and the distance.',
    '5. Chart all seven planets. Mind the asteroids — and the star’s heat.',
  ];
  lines.forEach((line, i) => {
    text(d, line, FIELD.width / 2, 362 + i * 30, `16px ${FONT_UI}`, '#1a2432', 'center');
  });
  text(d, 'Fuel caches refill your tanks · artifacts are worth 150 · scan everything',
    FIELD.width / 2, 522, `italic 15px ${FONT_UI}`, PALETTE.dim, 'center');
  text(d, 'CLICK or press ENTER to launch', FIELD.width / 2, 590,
    `bold 20px ${FONT_UI}`, PALETTE.cream, 'center');
}

function drawOver(d, game) {
  const over = game.over;
  d.fillStyle = 'rgba(5,8,15,0.82)';
  d.fillRect(0, 0, FIELD.width, FIELD.height);
  text(d, over.won ? 'THE REACH IS MAPPED' : 'MISSION LOST', FIELD.width / 2, 130,
    `bold 52px ${FONT}`, over.won ? PALETTE.gold : PALETTE.red, 'center');
  text(d, over.reason, FIELD.width / 2, 180, `italic 20px ${FONT}`, PALETTE.cream, 'center');

  const panel = { x: 400, y: 220, w: 480, h: 260 };
  d.fillStyle = 'rgba(244,234,210,0.96)';
  d.strokeStyle = PALETTE.gold;
  d.lineWidth = 2;
  d.beginPath();
  d.roundRect(panel.x, panel.y, panel.w, panel.h, 12);
  d.fill();
  d.stroke();
  const rows = [
    ['Planets charted', `${game.scanned} / 7`],
    ['Artifacts found', `${game.artifacts} / 3`],
    ['Mission time', fmtTime(game.time)],
    ['Fuel left', `${Math.round(game.fuel)}`],
    ['Time bonus', `+${over.timeBonus}`],
    ['Fuel bonus', `+${over.fuelBonus}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 258 + i * 30;
    text(d, label, panel.x + 28, y, `16px ${FONT_UI}`, '#1a2432');
    text(d, value, panel.x + panel.w - 28, y, `bold 16px ${FONT_UI}`, '#1a2432', 'right');
  });
  text(d, `FINAL SCORE  ${over.finalScore}`, FIELD.width / 2, 530,
    `bold 30px ${FONT}`, PALETTE.gold, 'center');
  text(d, `Grade ${over.grade}${over.won ? ' — ' + gradeName(over.grade) : ''}`,
    FIELD.width / 2, 570, `20px ${FONT_UI}`, PALETTE.cream, 'center');
  text(d, 'Press R to fly again', FIELD.width / 2, 630,
    `bold 18px ${FONT_UI}`, PALETTE.gold, 'center');
}

function gradeName(grade) {
  return { S: 'Master Surveyor', A: 'First-Rate Chart', B: 'Steady Hand', C: 'Rookie Chart', D: 'Adrift' }[grade] || '';
}

export function paint(game) {
  const canvas = document.getElementById('game');
  const d = canvas.getContext('2d');
  d.clearRect(0, 0, FIELD.width, FIELD.height);
  d.fillStyle = PALETTE.space;
  d.fillRect(0, 0, FIELD.width, FIELD.height);
  if (game.screen === 'title') {
    drawTitle(d, game);
    return;
  }
  if (game.screen === 'over') {
    const cam = cameraFor(game);
    drawStars(d, game, cam);
    drawOrbits(d, game, cam);
    drawStar(d, cam);
    drawPlanets(d, game, cam);
    drawOver(d, game);
    return;
  }
  const cam = cameraFor(game);
  drawStars(d, game, cam);
  drawOrbits(d, game, cam);
  drawStar(d, cam);
  drawStation(d, game, cam);
  drawAsteroids(d, game, cam);
  drawPlanets(d, game, cam);
  drawParticles(d, game, cam);
  drawShip(d, game, cam);
  drawNavLine(d, game, cam);
  drawHud(d, game);
  if (game.paused) {
    d.fillStyle = 'rgba(5,8,15,0.6)';
    d.fillRect(0, 0, FIELD.width, FIELD.height);
    text(d, 'PAUSED — press P to resume', FIELD.width / 2, FIELD.height / 2,
      `bold 30px ${FONT}`, PALETTE.cream, 'center');
  }
}
