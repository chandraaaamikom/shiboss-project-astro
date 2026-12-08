export function formatRupiah(amount: number): string {
  return 'Rp' + amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export const MENU_PLACEHOLDER_IMAGE = '/assets/menu-placeholder.svg';

/** Two-letter monogram for avatar chips, derived from the signed-in user's name. */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '—';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function menuImage(image?: string): string {
  const trimmed = image?.trim();
  return trimmed ? trimmed : MENU_PLACEHOLDER_IMAGE;
}

/**
 * Timestamp for admin lists, always shown in the shop's timezone (WIB). Raw ISO
 * strings are unreadable in tables, and the server may format them in UTC.
 */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date).replace(/\./g, ':');
}
