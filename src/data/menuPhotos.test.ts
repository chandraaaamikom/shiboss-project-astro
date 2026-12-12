import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { MENU_PHOTOS } from './menuPhotos';
import { mapAdminMenuItem, mapCustomerMenuItem } from '../lib/menuRepository';
import type { MenuRow } from '../lib/menuRepository';

const seed = readFileSync(new URL('../../supabase/seed.sql', import.meta.url), 'utf8');
const seedIds = [...seed.matchAll(/^\('([a-z0-9-]+)', 'SHB-[A-Z0-9]+'/gm)].map((match) => match[1]);

const row: MenuRow = {
  id: 'susu-murni',
  code: 'SHB-SS01',
  name: 'Susu Murni',
  category: 'Special Susu',
  price: 9000,
  description: 'Susu sapi murni segar.',
  image_url: '',
  is_available: true,
  is_customer_visible: true,
  is_popular: true,
  is_bestseller: false,
  badge: 'Rekomendasi',
  option_groups: [],
  updated_at: '2026-11-12T10:00:00Z',
};

test('bundled photos cover the catalog and only use real menu ids', () => {
  const photoIds = Object.keys(MENU_PHOTOS);
  assert.equal(new Set(photoIds).size, photoIds.length, 'photo ids must be unique');
  assert.equal(seedIds.length, 87, 'seed should still list 87 items');

  const unknown = photoIds.filter((id) => !seedIds.includes(id));
  assert.deepEqual(unknown, [], 'every photo must belong to a menu item');

  // Dimsum Ayam had no photo in the shoot; the branded tile covers it.
  const missing = seedIds.filter((id) => !MENU_PHOTOS[id]);
  assert.deepEqual(missing, ['dimsum-ayam']);
  assert.ok(photoIds.length >= 85);
});

test('every bundled photo exists as a small WebP file', () => {
  for (const [id, url] of Object.entries(MENU_PHOTOS)) {
    assert.equal(url, `/assets/menu/${id}.webp`);
    const file = new URL(`../../public${url}`, import.meta.url);
    assert.ok(existsSync(file), `${url} should exist`);
    const bytes = statSync(file).size;
    assert.ok(bytes > 5_000, `${id}.webp looks empty`);
    assert.ok(bytes < 200 * 1024, `${id}.webp is too heavy (${Math.round(bytes / 1024)} KB)`);
  }
});

test('menu mapping falls back to bundled photos until an admin uploads one', () => {
  assert.equal(mapCustomerMenuItem(row).image, '/assets/menu/susu-murni.webp');
  assert.equal(mapAdminMenuItem(row).image, '/assets/menu/susu-murni.webp');

  const uploaded = { ...row, image_url: 'https://cdn.example/menu/susu.jpg' };
  assert.equal(mapCustomerMenuItem(uploaded).image, 'https://cdn.example/menu/susu.jpg');
  assert.equal(mapAdminMenuItem(uploaded).image, 'https://cdn.example/menu/susu.jpg');

  const unknown = { ...row, id: 'not-in-catalog' };
  assert.equal(mapCustomerMenuItem(unknown).image, '');
});
