import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mapDiningTable, normalizeTableNumber, tableNumberFromRow } from './tableRepository.ts';

test('table number is read from the configured code', () => {
  assert.equal(tableNumberFromRow('meja-08', 'Meja #08'), '08');
  assert.equal(tableNumberFromRow('meja-15', 'Meja #15'), '15');
  assert.equal(tableNumberFromRow('MEJA-3', 'Meja #03'), '03');
});

test('table number falls back to the label when the code has no digits', () => {
  assert.equal(tableNumberFromRow('outdoor', 'Meja #12'), '12');
  assert.equal(tableNumberFromRow('', 'Meja #07'), '07');
});

test('rows without a usable table number are rejected', () => {
  assert.equal(tableNumberFromRow('meja-vip', 'Meja VIP'), null);
  assert.equal(tableNumberFromRow('', ''), null);
  assert.equal(tableNumberFromRow('meja-0000', ''), null);
});

test('QR table links accept both padded and unpadded numbers', () => {
  assert.equal(normalizeTableNumber('8'), '08');
  assert.equal(normalizeTableNumber('08'), '08');
  assert.equal(normalizeTableNumber(' 12 '), '12');
  assert.equal(normalizeTableNumber('0'), '');
  assert.equal(normalizeTableNumber('meja-8'), '');
  assert.equal(normalizeTableNumber(null), '');
});

test('dining table mapping keeps the numeric value and a readable label', () => {
  assert.deepEqual(
    mapDiningTable({ id: 't1', code: 'meja-08', label: 'Meja #08', is_active: true }),
    { id: 't1', code: 'meja-08', label: 'Meja #08', number: '08' }
  );
  assert.deepEqual(
    mapDiningTable({ id: 't2', code: 'meja-04', label: '', is_active: true }),
    { id: 't2', code: 'meja-04', label: 'Meja #04', number: '04' }
  );
  assert.equal(mapDiningTable({ id: 't3', code: 'meja-vip', label: 'VIP', is_active: true }), null);
});
