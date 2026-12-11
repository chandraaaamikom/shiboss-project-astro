import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { MENU_SECTIONS, SHIBOSS_CATEGORIES } from '../data/menuCategories';

const seed = readFileSync(new URL('../../supabase/seed.sql', import.meta.url), 'utf8');

test('customer sections cover exactly the six database categories', () => {
  const sectionCategories = MENU_SECTIONS.map((section) => section.category).sort();
  const databaseCategories = SHIBOSS_CATEGORIES.filter((category) => category !== 'Semua').sort();
  assert.deepEqual(sectionCategories, databaseCategories);
});

test('seed keeps the 87-item catalog with all six categories', () => {
  assert.equal([...seed.matchAll(/'SHB-[A-Z0-9]+'/g)].length, 87);
  for (const category of SHIBOSS_CATEGORIES.filter((name) => name !== 'Semua')) {
    assert.match(seed, new RegExp(`'${category}', \\d+`), `${category} is missing from the seed`);
  }
});

test('seed no longer hotlinks third-party AI Studio images', () => {
  assert.doesNotMatch(seed, /aida-public|lh3\.googleusercontent\.com/);
});
