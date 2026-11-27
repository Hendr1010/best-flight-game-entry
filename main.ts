/* Senja Run — make.fun hand-in program (Node 22, standard library only).
   Copies game/ and screenshots/ into the output directory and writes
   /output/dossier.json with buildDossier from vendor/makefun-game.ts.
   Run locally with MAKEFUN_OUTPUT_DIR=out node main.ts, then check out/. */
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const limits = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(msg: string): never {
  throw new Error('senja-run hand-in: ' + msg);
}

function checkGame(): void {
  const gameDir = join(here, 'game');
  const index = join(gameDir, 'index.html');
  if (!existsSync(index)) fail('game/index.html is missing');
  if (statSync(index).size > 1024 * 1024) fail('game/index.html is over 1 MiB');
  let files = 0;
  let bytes = 0;
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      const st = statSync(p);
      if (st.isDirectory()) walk(p);
      else if (st.isFile()) {
        files += 1;
        bytes += st.size;
        if (join(dir, name).length > limits.game_path_max_bytes) {
          fail('a game path is over 1,000 bytes: ' + name);
        }
      } else fail('game/ holds a non-file entry: ' + name);
    }
  };
  walk(gameDir);
  if (files > limits.game_max_files) fail('game/ holds too many files');
  if (bytes > limits.game_max_bytes) fail('game/ is over 48 MiB');
}

function checkShots(): void {
  const dir = join(here, 'screenshots');
  if (!existsSync(dir)) fail('screenshots/ is missing');
  const shots = readdirSync(dir).filter((n) => !n.startsWith('.')).sort();
  if (shots.length < 3 || shots.length > limits.screenshots.max) {
    fail('screenshots/ must hold 3 or 4 images, found ' + shots.length);
  }
  for (const name of shots) {
    const st = statSync(join(dir, name));
    if (!st.isFile()) fail('screenshots/' + name + ' is not a file');
    if (st.size > limits.screenshots.max_bytes) {
      fail('screenshots/' + name + ' is over 256 KiB');
    }
    if (!/\.(png|jpe?g)$/i.test(name)) fail('screenshots/' + name + ' is not PNG/JPEG');
  }
}

checkGame();
checkShots();

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, limits);
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log('senja-run: wrote ' + outDir + '/dossier.json');
