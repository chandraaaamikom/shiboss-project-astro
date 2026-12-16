import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildModifier,
  defaultOptionSelection,
  hasCustomization,
  isOptionStateValid,
  modifierLabels,
  modifierPriceDelta,
  modifierSummary,
  optionStatePrice,
  toggleOption,
} from './menuOptions.ts';
import type { MenuItem } from '../types.ts';

const item: MenuItem = {
  id: 'susu-murni',
  name: 'Susu Murni',
  category: 'Special Susu',
  price: 9000,
  description: '',
  image: '',
  optionGroups: [
    {
      id: 'suhu', name: 'Suhu Penyajian', selection: 'single', required: true,
      options: [
        { id: 'es', name: 'Es', priceDelta: 0 },
        { id: 'panas', name: 'Panas', priceDelta: 0 },
      ],
    },
    {
      id: 'tambahan', name: 'Tambahan', selection: 'multiple', required: false,
      options: [
        { id: 'roti-kapal', name: 'Roti Kapal', priceDelta: 2000 },
        { id: 'keju', name: 'Keju', priceDelta: 1000 },
      ],
    },
  ],
};

test('required single-choice groups default to the first option', () => {
  assert.deepEqual(defaultOptionSelection(item), { suhu: ['es'], tambahan: [] });
});

test('single groups replace their selection while multiple groups toggle', () => {
  let state = defaultOptionSelection(item);
  state = toggleOption(item.optionGroups![0], state, 'panas');
  assert.deepEqual(state.suhu, ['panas']);

  state = toggleOption(item.optionGroups![1], state, 'roti-kapal');
  assert.deepEqual(state.tambahan, ['roti-kapal']);
  state = toggleOption(item.optionGroups![1], state, 'keju');
  assert.deepEqual(state.tambahan, ['roti-kapal', 'keju']);
  state = toggleOption(item.optionGroups![1], state, 'roti-kapal');
  assert.deepEqual(state.tambahan, ['keju']);
});

test('required option groups block confirmation until a choice exists', () => {
  assert.equal(isOptionStateValid(item, { suhu: ['es'], tambahan: [] }), true);
  assert.equal(isOptionStateValid(item, { suhu: [], tambahan: [] }), false);
});

test('option prices add to the base price and to snapshotted modifiers', () => {
  const state = { suhu: ['panas'], tambahan: ['roti-kapal', 'keju'] };
  assert.equal(optionStatePrice(item, state), 12000);

  const modifier = buildModifier(item, state);
  assert.equal(modifier.selections.length, 3);
  assert.equal(modifierPriceDelta(modifier), 3000);
  assert.deepEqual(modifierLabels(modifier), ['Panas', 'Roti Kapal', 'Keju']);
  assert.equal(modifierSummary(modifier), 'Panas, Roti Kapal, Keju');
});

test('only items with selectable option groups count as customizable', () => {
  assert.equal(hasCustomization(item), true);
  assert.equal(hasCustomization({ ...item, optionGroups: [] }), false);
  assert.equal(hasCustomization({ ...item, optionGroups: undefined }), false);
  assert.equal(
    hasCustomization({
      ...item,
      optionGroups: [{ id: 'kosong', name: 'Kosong', selection: 'single', required: true, options: [] }],
    }),
    false,
  );
});

test('items without option groups stay option-free', () => {
  const plain: MenuItem = { ...item, optionGroups: undefined };
  assert.deepEqual(defaultOptionSelection(plain), {});
  assert.equal(isOptionStateValid(plain, {}), true);
  assert.equal(optionStatePrice(plain, {}), 9000);
  assert.deepEqual(buildModifier(plain, {}), { selections: [] });
  assert.equal(modifierSummary(undefined), '');
});
