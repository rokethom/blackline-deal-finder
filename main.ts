// The entry program for black-friday-deal-finder-01 (Node 22, no dependencies).
//
// The site itself is app/ — static files a browser opens, nothing loaded from the network and no
// build step. This program only hands it in: it copies app/ and screenshots/ beside this file into
// the output directory and writes dossier.json there, the summary the judge reads (the four
// screenshots, the first load's files and bytes, and the source). vendor/makefun-frontend.ts builds
// that dossier and must stay as the kit ships it, because the scorer compares the file byte for
// byte against its own copy.
//
//   node serve.ts                              serve app/ on http://localhost:8080
//   MAKEFUN_OUTPUT_DIR=out node main.ts        write out/ and out/dossier.json here
//   node main.ts                               the same into /output, as the grader runs it

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-frontend.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the scorer's own gate.json sets. Only text_max_bytes changes what the dossier holds;
// the rest are here so a local run refuses what the scorer would refuse (more than four
// screenshots or one over 256 KiB; an app/ of more than 993 files or directories, or 16 MiB).
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

const site = join(root, 'app');
const shots = join(root, 'screenshots');

mkdirSync(output, { recursive: true });
cpSync(site, join(output, 'app'), { recursive: true });
if (existsSync(shots)) cpSync(shots, join(output, 'screenshots'), { recursive: true });

try {
  writeFileSync(join(output, 'dossier.json'), buildDossier(output, CAPS));
  console.log(`main.ts: wrote ${join(output, 'dossier.json')}`);
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  // A refused dossier is not written at all: clear anything a previous run left so a stale file
  // is never handed in, then say what the refusal was and fail.
  rmSync(join(output, 'dossier.json'), { force: true });
  console.error(`main.ts: the scorer would refuse this entry — ${error.message}`);
  process.exitCode = 1;
}
