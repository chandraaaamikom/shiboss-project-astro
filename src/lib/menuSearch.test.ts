import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { MenuItem } from '../types';
import { filterMenuBySearch } from './menuSearch';

const item = (id: string, name: string, description = ''): MenuItem => ({
  id,
  name,
  description,
  category: 'Special Susu',
  price: 10000,
  image: '',
});

const catalog = [
  item('creamy-jasuke', 'Creamy Jasuke', 'Jagung manis, susu, dan keju dalam saos creamy.'),
  item('es-teler', 'Original Es Teler', 'Es teler susu segar dengan buah dan kelapa muda.'),
  item('stm-jahe', 'STM Jahe', 'Susu telur madu dengan jahe, disajikan hangat.'),
  item('susu-jahe-gepuk', 'Susu Jahe Gepuk', 'Susu segar dengan jahe gepuk khas Shi Boss.'),
];

test('search only returns menu names containing the keyword', () => {
  const results = filterMenuBySearch(catalog, 'susu');
  assert.deepEqual(
    results.map((entry) => entry.id),
    ['susu-jahe-gepuk'],
  );
});

test('description matches alone never appear in results', () => {
  const results = filterMenuBySearch(catalog, 'jagung');
  assert.deepEqual(results, []);
});

test('search is case-insensitive, trimmed, and empty queries keep the catalog', () => {
  assert.deepEqual(filterMenuBySearch(catalog, '  STM ').map((entry) => entry.id), ['stm-jahe']);
  assert.equal(filterMenuBySearch(catalog, '').length, catalog.length);
  assert.equal(filterMenuBySearch(catalog, '   ').length, catalog.length);
});
