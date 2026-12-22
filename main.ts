// THREE WHEELS LEFT — hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ beside this file to /output (or
// MAKEFUN_OUTPUT_DIR outside the grader) and writes dossier.json with
// the vendored make.fun library, under the scorer's caps. It never
// removes the output directory itself — the grader owns that mount —
// it only writes the entry's files into it.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

for (const name of readdirSync(join(out, 'screenshots'))) {
  const size = statSync(join(out, 'screenshots', name)).size;
  if (size > caps.screenshots.max_bytes) {
    console.error('screenshot over cap: ' + name + ' is ' + size + ' bytes');
    process.exitCode = 1;
  }
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const kib = (dossier.length / 1024).toFixed(1);
  console.log('THREE WHEELS LEFT dossier written: ' + dossier.length +
    ' bytes (' + kib + ' KiB, cap 1.5 MiB) to ' + join(out, 'dossier.json'));
} catch (err) {
  if (err instanceof DossierError) {
    console.error('dossier refused: ' + err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
