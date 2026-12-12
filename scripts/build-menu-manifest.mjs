import { readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = join('public', 'assets', 'menu');
const files = readdirSync(dir).filter((file) => file.endsWith('.webp')).sort();

const lines = [
  '/**',
  ' * Bundled default menu photos (WebP, 800x800, from the outlet photo shoot).',
  ' * These are fallbacks only: an admin-uploaded `image_url` stored in Supabase always',
  ' * wins, so replacing a photo from Admin -> Menu overrides the file without a redeploy.',
  ' */',
  'export const MENU_PHOTOS: Readonly<Record<string, string>> = {',
];

for (const file of files) {
  const id = file.replace(/\.webp$/, '');
  lines.push(`  '${id}': '/assets/menu/${file}',`);
}

lines.push('};', '');
lines.push('export function menuPhotoFor(id: string): string | undefined {');
lines.push('  return MENU_PHOTOS[id];');
lines.push('}', '');

writeFileSync(join('src', 'data', 'menuPhotos.ts'), lines.join('\n'));
console.log(`Wrote ${files.length} photo entries to src/data/menuPhotos.ts`);
