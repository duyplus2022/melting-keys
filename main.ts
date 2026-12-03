// Melting Keys, handed in: main.ts is the program make.fun runs. The game
// itself is the static page under game/ (index.html and its modules, no
// build step, no network); this program copies game/ and screenshots/ into
// the output directory and writes dossier.json there with buildDossier from
// the vendored make.fun library, byte for byte the dossier the gate rebuilds
// and compares. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's caps for this bounty, as the kit's RULES.txt states them: the
// dossier text is capped at 160 KiB, screenshots at 4 files of 256 KiB, and
// game/ at 993 entries, 48 MiB in all, no path over 1,000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier refuses an entry the gate would refuse; say why and fail,
  // so a local run shows the problem before anything is submitted.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
