import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BUSINESS, HOURS_LABEL, addressText, isOpenNow, ratingLabel, waLink } from './business';

test('opening status follows Jakarta time and closes after midnight', () => {
  // 10.00 UTC = 17.00 WIB, the outlet just opened.
  assert.equal(isOpenNow(new Date('2026-12-08T10:00:00Z')), true);
  // 16.59 UTC = 23.59 WIB.
  assert.equal(isOpenNow(new Date('2026-12-08T16:59:00Z')), true);
  // 17.30 UTC = 00.30 WIB, still open past midnight.
  assert.equal(isOpenNow(new Date('2026-12-08T17:30:00Z')), true);
  // 18.30 UTC = 01.30 WIB, closing time.
  assert.equal(isOpenNow(new Date('2026-12-08T18:30:00Z')), false);
  // 03.00 UTC = 10.00 WIB, closed during the day.
  assert.equal(isOpenNow(new Date('2026-12-09T03:00:00Z')), false);
});

test('business links point at the real outlet, not placeholders', () => {
  assert.equal(BUSINESS.phone, '0852-9244-3234');
  assert.match(BUSINESS.socials.instagram, /instagram\.com\/sususegar\.shiboss/);
  assert.match(BUSINESS.socials.tiktok, /tiktok\.com\/@sususegar_shiboss/);
  assert.match(waLink('Halo'), /^https:\/\/wa\.me\/6285292443234\?text=Halo$/);
  assert.match(BUSINESS.directionsUrl, /destination=-7\.7678427,110\.396656/);
  assert.match(BUSINESS.delivery.grab, /^https:\/\/food\.grab\.com\//);
  assert.match(BUSINESS.delivery.gofood, /^https:\/\/gofood\.link\//);
  assert.match(BUSINESS.delivery.shopeefood, /^https:\/\/shopee\.co\.id\//);
});

test('public copy uses the verified address, rating and hours', () => {
  assert.match(addressText(), /Cepit Baru No\. 401/);
  assert.match(addressText(), /55283/);
  assert.equal(ratingLabel(), '4,6');
  assert.equal(HOURS_LABEL, 'Setiap hari 17.00 – 01.30 WIB');
});
