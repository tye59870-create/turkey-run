// Turkey Run: No Roast For Me! — the entrypoint (Node 22, standard
// library only). It hands the game in: it copies this directory's game/
// and screenshots/ into the output directory and writes the dossier
// there, the summary the judge reads, using the vendored make.fun
// library. No build, no install, no network.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Inside the grader's container MAKEFUN_OUTPUT_DIR is unset and the
// output directory is /output. Screenshots must already be in
// screenshots/ (3 or 4 PNG or JPEG renders of the game); buildDossier
// refuses an entry with none, as the scorer would.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The caps the bounty scores by (its gate.json): only text_max_bytes
// shapes the dossier's bytes; the others refuse an entry the scorer
// would refuse, so this program fails the same way in the same place.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const root = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const shotsDir = join(root, 'screenshots');

if (!existsSync(join(root, 'game'))) {
  console.error('turkey-run: no game/ beside main.ts — nothing to hand in.');
  process.exit(1);
}
// Screenshots must already be in screenshots/ (3 or 4 PNG or JPEG
// renders of the game); buildDossier refuses an entry with none, as
// the scorer would, so fail here with a plain message instead.
const shotFiles = existsSync(shotsDir)
  ? readdirSync(shotsDir).filter((name) => /\.(png|jpe?g)$/i.test(name) && !name.startsWith('.'))
  : [];
if (shotFiles.length === 0) {
  console.error('turkey-run: screenshots/ holds no renders yet — take 3 or 4 first, then run main.ts.');
  process.exit(1);
}

// The grader hands us an empty writable /output (a mount: it must not
// be removed, only written into), so just make it and copy in.
mkdirSync(outDir, { recursive: true });
cpSync(join(root, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(shotsDir, join(outDir, 'screenshots'), { recursive: true });

let dossier;
try {
  dossier = buildDossier(outDir, DOSSIER_CAPS);
} catch (err) {
  console.error(`turkey-run: the dossier could not be built (${err.message})`);
  process.exit(1);
}
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`turkey-run: wrote ${join(outDir, 'dossier.json')} (${dossier.length} bytes)`);
