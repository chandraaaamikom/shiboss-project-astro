/**
 * Public outlet information, kept in one place so the footer, homepage and
 * structured data never drift apart again.
 *
 * Source: Google Maps listing "Susu Segar Shi Boss" (Condongcatur), checked
 * December 2026 — 4,6 ★ from 188 reviews, Rp 1–25.000, closes 01.30.
 * Opening time follows the outlet's Instagram bio (17.00). If the weekly
 * schedule ever differs per day, extend `openingHours` below instead of
 * hardcoding text in components.
 */

export const BUSINESS = {
  name: 'Susu Segar Shi Boss',
  shortName: 'Shi Boss',
  category: 'Restoran',
  tagline: 'Susu Segar, Rasa Juara!',
  priceRange: 'Rp 1–25.000',

  address: {
    street: 'Jl. Selokan Mataram, Cepit Baru No. 401',
    area: 'Kaliwaru, Condongcatur, Kec. Depok',
    region: 'Kabupaten Sleman, Daerah Istimewa Yogyakarta 55283',
  },
  coordinates: {
    latitude: -7.7678427,
    longitude: 110.396656,
  },
  plusCode: '69JW+VM Condongcatur',

  phone: '0852-9244-3234',
  phoneE164: '+6285292443234',
  phoneHref: 'tel:+6285292443234',
  /** Digits only, as wa.me expects. */
  whatsapp: '6285292443234',

  rating: 4.6,
  reviewCount: 188,

  /** Local time in Jakarta (WIB). */
  openTime: '17.00',
  closeTime: '01.30',

  socials: {
    instagram: 'https://www.instagram.com/sususegar.shiboss/',
    tiktok: 'https://www.tiktok.com/@sususegar_shiboss',
    linktree: 'https://linktr.ee/sususegarshiboss',
  },

  /** Official delivery channels listed on the outlet's Linktree. */
  delivery: {
    grab: 'https://food.grab.com/id/id/restaurant/susu-segar-shi-boss---condongcatur/6-CZNXMFWGEP5XVA',
    gofood: 'https://gofood.link/a/ywTuB1q',
    shopeefood: 'https://shopee.co.id/universal-link/now-food/shop/20879792',
  },

  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Susu%20Segar%20Shi%20Boss%20Condongcatur',
  directionsUrl:
    'https://www.google.com/maps/dir/?api=1&destination=-7.7678427,110.396656',
  mapEmbedUrl:
    'https://maps.google.com/maps?q=-7.7678427,110.396656&z=17&hl=id&output=embed',
} as const;

const OPENING_MINUTE = 17 * 60;
/** 01.30 on the next day. */
const CLOSING_MINUTE = 1 * 60 + 30;

const timeFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Jakarta',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function jakartaMinutes(now: Date): number {
  const parts = timeFormatter.formatToParts(now);
  const hour = Number(parts.find((part) => part.type === 'hour')?.value ?? 0);
  const minute = Number(parts.find((part) => part.type === 'minute')?.value ?? 0);
  return hour * 60 + minute;
}

/** The outlet opens in the evening and closes after midnight. */
export function isOpenNow(now: Date = new Date()): boolean {
  return isOpenNowAt(jakartaMinutes(now));
}

/** Exposed for callers that already resolved local minutes. */
export function isOpenNowAt(minutes: number): boolean {
  return minutes >= OPENING_MINUTE || minutes < CLOSING_MINUTE;
}

export function openStatusLabel(now: Date = new Date()): string {
  return isOpenNow(now)
    ? `Buka sekarang · tutup ${BUSINESS.closeTime}`
    : `Tutup · buka ${BUSINESS.openTime}`;
}

/** "4,6" with the Indonesian decimal comma. */
export function ratingLabel(): string {
  return BUSINESS.rating.toFixed(1).replace('.', ',');
}

export function addressText(separator = ', '): string {
  const { street, area, region } = BUSINESS.address;
  return [street, area, region].join(separator);
}

export function waLink(message = 'Halo Susu Segar Shi Boss, saya mau tanya.'): string {
  return `https://wa.me/${BUSINESS.whatsapp}?text=${encodeURIComponent(message)}`;
}

export const HOURS_LABEL = `Setiap hari ${BUSINESS.openTime} – ${BUSINESS.closeTime} WIB`;
