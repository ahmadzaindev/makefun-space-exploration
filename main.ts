// VOIDWARD — Deep Space Artifact Survey (entry by Ahmad Zain, @ahmadzaindev).
// This program is the hand-in step for the game in ./game: a fully offline
// canvas space-exploration game (fly, scan, land, recover artifacts, dock).
// v1.1 adds a guided first survey (mission checklist + tutorial coach),
// a living Reach (moons, themed worlds, comets, shooting stars), random
// events (ion storms, signals, supply drops, meteors) and permanent rover
// upgrades collected from a pod on every world.
// Running it copies game/ and screenshots/ into the output directory and
// writes dossier.json there with the vendored make.fun helper, so the judge
// reads exactly the files this repository ships.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally: node serve.ts  ->  http://localhost:8080

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copyTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
}

function countFiles(dir: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    total += entry.isDirectory() ? countFiles(join(dir, entry.name)) : 1;
  }
  return total;
}

function dirBytes(dir: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    total += entry.isDirectory() ? dirBytes(path) : statSync(path).size;
  }
  return total;
}

const gameSource = join(root, 'game');
const shotsSource = join(root, 'screenshots');
if (!existsSync(join(gameSource, 'index.html'))) {
  console.error('VOIDWARD hand-in: game/index.html is missing, nothing to submit.');
  process.exit(1);
}

copyTree(gameSource, join(outputDir, 'game'));
if (existsSync(shotsSource)) copyTree(shotsSource, join(outputDir, 'screenshots'));

// Caps mirrored from the competition's scoring gate: stay well inside them so
// the dossier the judge builds is the dossier we tested locally.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const shotCount = existsSync(shotsSource) ? readdirSync(shotsSource).length : 0;
console.log(`VOIDWARD hand-in: ${countFiles(gameSource)} game files, ${dirBytes(gameSource)} bytes, ${shotCount} screenshots.`);

try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`VOIDWARD hand-in: dossier.json written (${dossier.length} chars) to ${outputDir}.`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`VOIDWARD hand-in refused by dossier caps: ${err.message}`);
    console.error('Fix the named file, then run: MAKEFUN_OUTPUT_DIR=out node main.ts');
    process.exitCode = 1;
  } else {
    throw err;
  }
}
