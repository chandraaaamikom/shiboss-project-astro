/**
 * Rebuilds the bundled menu photos from the outlet's Google Drive shoot.
 *
 *   node scripts/build-menu-photos.mjs
 *
 * `scripts/menu-photo-sources.json` maps each menu id to a Drive file id. Files
 * are cached under the OS temp folder, converted to 800x800 WebP, then
 * `build-menu-manifest.mjs` regenerates `src/data/menuPhotos.ts`.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';

const sources = JSON.parse(readFileSync('scripts/menu-photo-sources.json', 'utf8'));
const cache = join(tmpdir(), 'shiboss-menu-photos');
const outDir = join('public', 'assets', 'menu');
mkdirSync(cache, { recursive: true });
mkdirSync(outDir, { recursive: true });

function findCached(driveId) {
  return readdirSync(cache).find((file) => file.startsWith(`${driveId}.`) && !file.endsWith('.txt'));
}

async function download(entry) {
  const response = await fetch(`https://drive.google.com/uc?export=download&id=${entry.driveId}`);
  const type = response.headers.get('content-type') ?? '';
  if (!response.ok || !type.startsWith('image/')) {
    throw new Error(`Drive download failed for ${entry.menuId}: ${response.status} ${type}`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length < 10_000) throw new Error(`Drive file ${entry.driveId} looks empty`);
  const file = join(cache, `${entry.driveId}.jpg`);
  writeFileSync(file, buffer);
  return file;
}

let total = 0;
for (const entry of sources) {
  const destination = join(outDir, `${entry.menuId}.webp`);
  // Photos uploaded through the admin dashboard have no Drive source.
  if (!entry.driveId) {
    console.log(`skip ${entry.menuId}: admin upload, keeping existing bundled file`);
    continue;
  }
  let file = findCached(entry.driveId);
  if (!file) file = await download(entry);
  await sharp(join(cache, file))
    .rotate()
    .resize(800, 800, { fit: 'cover', position: 'centre' })
    .webp({ quality: 80, effort: 5 })
    .toFile(destination);
  total += statSync(destination).size;
}

execFileSync(process.execPath, ['scripts/build-menu-manifest.mjs'], { stdio: 'inherit' });
console.log(`Menu photos: ${sources.length} files, ${(total / 1024 / 1024).toFixed(2)} MB total`);
