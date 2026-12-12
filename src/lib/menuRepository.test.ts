import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { SupabaseClient } from '@supabase/supabase-js';
import { mapCustomerMenuItem, mapAdminMenuItem, uploadMenuImage, compressMenuImage, MENU_IMAGE_BUCKET } from './menuRepository.ts';

const row = {
  id: 'menu-1', code: 'SHB-M01', name: 'Susu Segar', category: 'Special Susu' as const, price: 10000,
  description: 'Susu segar', image_url: 'https://example.test/susu.jpg', is_available: true,
  is_customer_visible: true, is_popular: true, is_bestseller: false, badge: 'Favorit',
  option_groups: null,
  updated_at: '2026-11-12T10:00:00Z',
};

test('customer menu mapping preserves live fields and keeps the catalog category', () => {
  assert.deepEqual(mapCustomerMenuItem(row), {
    id: 'menu-1', name: 'Susu Segar', category: 'Special Susu', price: 10000,
    description: 'Susu segar', image: 'https://example.test/susu.jpg', badge: 'Favorit',
    isPopular: true, isBestseller: false, optionGroups: [],
  });
});

test('admin menu mapping retains database identity, availability, and visibility', () => {
  assert.deepEqual(mapAdminMenuItem(row), {
    id: 'menu-1', code: 'SHB-M01', name: 'Susu Segar', category: 'Special Susu', price: 10000,
    description: 'Susu segar', image: 'https://example.test/susu.jpg', isAvailable: true,
    isCustomerVisible: true, isPopular: true, isBestseller: false, badge: 'Favorit',
    optionGroups: [], updatedAt: '2026-11-12T10:00:00Z',
  });
});

test('option groups map database rows into typed customer options', () => {
  const item = mapCustomerMenuItem({
    ...row,
    option_groups: [
      {
        id: 'suhu', name: 'Suhu Penyajian', selection: 'single', required: true,
        options: [
          { id: 'es', name: 'Es', price_delta: 0 },
          { id: 'panas', name: 'Panas', price_delta: 0 },
        ],
      },
    ],
  });
  assert.deepEqual(item.optionGroups, [
    {
      id: 'suhu', name: 'Suhu Penyajian', selection: 'single', required: true,
      options: [
        { id: 'es', name: 'Es', priceDelta: 0 },
        { id: 'panas', name: 'Panas', priceDelta: 0 },
      ],
    },
  ]);
});

test('every database category survives the customer mapping without collapsing', () => {
  for (const category of ['Special Susu', 'Milkshake', 'Minuman Lainnya', 'Varian Telur', 'Snack', 'Food'] as const) {
    assert.equal(mapCustomerMenuItem({ ...row, category }).category, category);
  }
});

test('admin photo upload stores the file in the public menu bucket and returns its URL', async () => {
  const calls: Array<{ bucket: string; path: string; options: unknown }> = [];
  const client = {
    storage: {
      from: (bucket: string) => ({
        upload: async (path: string, _file: File, options: unknown) => {
          calls.push({ bucket, path, options });
          return { data: { path }, error: null };
        },
        getPublicUrl: (path: string) => ({ data: { publicUrl: `https://cdn.test/${bucket}/${path}` } }),
      }),
    },
  } as unknown as SupabaseClient;

  const file = new File([new Uint8Array([1, 2, 3])], 'foto.jpg', { type: 'image/jpeg' });
  const url = await uploadMenuImage(client, file);

  assert.equal(calls.length, 1);
  assert.equal(calls[0].bucket, MENU_IMAGE_BUCKET);
  assert.match(calls[0].path, /^[0-9a-f-]{36}\.jpg$/);
  assert.equal(url, `https://cdn.test/menu-images/${calls[0].path}`);
});

test('admin photo upload rejects unsupported formats and oversized files', async () => {
  const client = {
    storage: { from: () => ({ upload: async () => ({ error: null }), getPublicUrl: () => ({ data: { publicUrl: '' } }) }) },
  } as unknown as SupabaseClient;

  await assert.rejects(
    uploadMenuImage(client, new File(['x'], 'menu.txt', { type: 'text/plain' })),
    /Format foto/,
  );
  await assert.rejects(
    uploadMenuImage(client, new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'besar.jpg', { type: 'image/jpeg' })),
    /maksimal 5 MB/,
  );
});

test('image compression is skipped outside the browser, so tests and SSR keep the original bytes', async () => {
  const file = new File([new Uint8Array([1, 2, 3])], 'foto.jpg', { type: 'image/jpeg' });
  assert.equal(await compressMenuImage(file), file);
});
