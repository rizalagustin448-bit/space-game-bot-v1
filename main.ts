// Hand the game in: copy game/ and screenshots/ to /output and write
// /output/dossier.json with buildDossier from vendor/makefun-game.ts,
// as the starter's main.ts does. Outside the grader, MAKEFUN_OUTPUT_DIR
// stands in for /output.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier, DossierError, type DossierCaps,
} from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The scorer's own caps: only text_max_bytes shapes the bytes; the rest
// refuse an entry the scorer would refuse (more than 4 screenshots or
// one over 256 KiB; more than 993 files in game/ or 48 MiB of game
// files, or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

try {
  mkdirSync(out, { recursive: true });
  for (const dir of ['game', 'screenshots']) {
    if (existsSync(join(here, dir))) {
      cpSync(join(here, dir), join(out, dir), { recursive: true });
    }
  }
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`dossier.json written (${dossier.length} bytes)`);
} catch (err) {
  process.exitCode = 1;
  if (err instanceof DossierError) console.error(err.message);
  else console.error(String(err?.stack ?? err).split('\n').slice(0, 3).join('\n'));
}
