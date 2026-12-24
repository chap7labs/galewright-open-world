// GALEWRIGHT — Packager entrypoint for make.fun (Node 22+, stdlib only).
// Copies game/ and screenshots/ to $MAKEFUN_OUTPUT_DIR (or /output) and writes
// deterministic dossier.json via vendored ./vendor/makefun-game.ts.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const DOSSIER_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function packageEntry(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });

  const shotsSource = join(repoRoot, 'screenshots');
  if (existsSync(shotsSource)) {
    cpSync(shotsSource, join(outputDir, 'screenshots'), { recursive: true });
  }

  try {
    const dossierBytes = buildDossier(outputDir, DOSSIER_CAPS);
    const parsed = JSON.parse(Buffer.from(dossierBytes).toString('utf8')) as { text?: string; images?: unknown[] };
    const textBytes = Buffer.byteLength(parsed.text ?? '', 'utf8');
    if (textBytes > DOSSIER_CAPS.text_max_bytes) {
      throw new DossierError(`dossier.text exceeds cap (${textBytes} B > ${DOSSIER_CAPS.text_max_bytes} B)`);
    }
    writeFileSync(join(outputDir, 'dossier.json'), dossierBytes);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`GALEWRIGHT dossier refusal: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

packageEntry();
