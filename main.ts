// HELIOS DRIFT — make.fun entry program (Node 22, standard library only).
// Copies game/ and screenshots/ from this repository into the output
// directory and writes /output/dossier.json with buildDossier from
// vendor/makefun-game.ts.
//
// The output directory is a bind mount in the grader: this program empties
// its contents instead of deleting the directory itself (deleting it would
// throw EBUSY and fail the run). MAKEFUN_OUTPUT_DIR stands in for /output
// outside the grader.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = new URL('.', import.meta.url).pathname;
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';

/** Remove every entry inside `dir` without removing `dir` itself. */
function emptyDir(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

/** Copy a directory tree (files only, no symlinks) into the output dir. */
function copyTree(src: string, dest: string): void {
  if (!existsSync(src)) throw new Error(`missing required directory: ${src}`);
  cpSync(src, dest, { recursive: true, dereference: false });
}

function main(): void {
  emptyDir(OUTPUT_DIR);
  copyTree(join(REPO_ROOT, 'game'), join(OUTPUT_DIR, 'game'));
  copyTree(join(REPO_ROOT, 'screenshots'), join(OUTPUT_DIR, 'screenshots'));
  const dossier = buildDossier(OUTPUT_DIR, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);
  console.log(`HELIOS DRIFT: wrote ${OUTPUT_DIR} (dossier.json ${dossier.length} bytes)`);
}

main();
