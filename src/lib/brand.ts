/**
 * Self-hosted brand artwork (previously hotlinked from an AI Studio URL that
 * can expire). Stored in `public/assets` so it ships with the build and works
 * offline. The filename is versioned on purpose: replacing a file in `public`
 * keeps the same URL, and browsers cache it aggressively.
 */
export const MASCOT_LOGO_URL = '/assets/logo-shiboss-2026.jpg';

/** Square lockup (cow + wordmark) for compact badges: admin sidebar, favicon. */
export const MASCOT_MARK_URL = '/assets/logo-shiboss-mark.png';

/** 1200x630 card used by WhatsApp/Instagram/Facebook link previews. */
export const OG_IMAGE_PATH = '/assets/og-shiboss.jpg';

/** Official merchant QRIS shown on the customer payment page (public/assets). */
export const QRIS_QR_URL = '/assets/qris-shiboss.jpg';
