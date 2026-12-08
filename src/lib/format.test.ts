import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatDateTime, formatRupiah, initials, menuImage, MENU_PLACEHOLDER_IMAGE } from './format.ts';

test('rupiah formatting uses dot thousands and no decimals', () => {
  assert.equal(formatRupiah(14000), 'Rp14.000');
  assert.equal(formatRupiah(1250000), 'Rp1.250.000');
});

test('menu images fall back to the bundled placeholder', () => {
  assert.equal(menuImage(''), MENU_PLACEHOLDER_IMAGE);
  assert.equal(menuImage('   '), MENU_PLACEHOLDER_IMAGE);
  assert.equal(menuImage('https://example.com/a.jpg'), 'https://example.com/a.jpg');
});

test('admin timestamps are shown in Jakarta time, not raw ISO', () => {
  const formatted = formatDateTime('2026-12-06T18:30:00Z');
  assert.doesNotMatch(formatted, /T18:30|2026-12-06T/);
  assert.match(formatted, /2026/);
  assert.match(formatted, /01:30/);
});

test('missing or invalid timestamps stay readable', () => {
  assert.equal(formatDateTime(undefined), '—');
  assert.equal(formatDateTime('bukan tanggal'), 'bukan tanggal');
});

test('avatar monograms come from the real user name', () => {
  assert.equal(initials('Rina Prameswari'), 'RP');
  assert.equal(initials('Sari'), 'SA');
  assert.equal(initials('  budi   santoso  '), 'BS');
  assert.equal(initials(''), '—');
});
