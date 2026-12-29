import type { AdminOrder } from '../types/admin';
import { formatDateTime, formatRupiah } from './format';

export interface AdminNotification {
  id: string;
  orderId: string;
  title: string;
  description: string;
  time: string;
  read: boolean;
}

const SOUND_STORAGE_KEY = 'shiboss:admin-order-sound';
const READ_IDS_STORAGE_KEY = 'shiboss:admin-read-notifications';
const MAX_READ_IDS = 100;

function notificationKeyForOrder(order: AdminOrder): string {
  return order.databaseId ?? order.id;
}

/**
 * Build live notifications from orders currently waiting for confirmation
 * (`menunggu`). Clicking an item opens that order's detail in `/admin/orders`.
 */
export function buildOrderNotifications(
  orders: AdminOrder[],
  readIds: ReadonlySet<string>,
  limit = 15,
): AdminNotification[] {
  return orders
    .filter((order) => order.orderStatus === 'menunggu')
    .slice(0, limit)
    .map((order) => {
      const id = notificationKeyForOrder(order);
      const totalQty = order.items.reduce((sum, item) => sum + item.quantity, 0);
      return {
        id,
        orderId: order.id,
        title: `Pesanan baru · ${order.tableNumber}`,
        description: `${order.customerName} · ${totalQty} item · ${formatRupiah(order.total)}`,
        time: formatDateTime(order.createdAt),
        read: readIds.has(id),
      };
    });
}

/**
 * Return IDs of newly arrived `menunggu` orders compared to the previous poll
 * snapshot. Returns an empty array on the initial load (`previousIds === null`)
 * so opening or refreshing the dashboard never triggers a false chime.
 */
export function findNewOrderIds(
  previousIds: ReadonlySet<string> | null,
  nextOrders: AdminOrder[],
): string[] {
  if (!previousIds) return [];
  const arrived: string[] = [];
  for (const order of nextOrders) {
    if (order.orderStatus !== 'menunggu') continue;
    const id = notificationKeyForOrder(order);
    if (!previousIds.has(id)) arrived.push(id);
  }
  return arrived;
}

export function loadSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(SOUND_STORAGE_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export function saveSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, String(enabled));
  } catch {
    // Ignore storage quota/privacy failures.
  }
}

export function loadReadNotificationIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(READ_IDS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((value): value is string => typeof value === 'string')
      : [];
  } catch {
    return [];
  }
}

export function saveReadNotificationIds(ids: Iterable<string>): void {
  if (typeof window === 'undefined') return;
  try {
    const trimmed = Array.from(ids).slice(-MAX_READ_IDS);
    window.localStorage.setItem(READ_IDS_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota/privacy failures.
  }
}

let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioContext) {
    sharedAudioContext = new Ctor();
  }
  return sharedAudioContext;
}

/**
 * Play a short two-tone counter chime (A5 -> D6) via the Web Audio API.
 * Safe no-op when audio is blocked or unsupported.
 */
export function playOrderChime(): boolean {
  try {
    const ctx = getAudioContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime;
    const notes = [
      { freq: 880, start: 0, duration: 0.22 },
      { freq: 1174.66, start: 0.16, duration: 0.32 },
    ];
    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, now + note.start);
      gain.gain.setValueAtTime(0.0001, now + note.start);
      gain.gain.exponentialRampToValueAtTime(0.18, now + note.start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + note.start + note.duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + note.start);
      osc.stop(now + note.start + note.duration + 0.02);
    }
    return true;
  } catch {
    return false;
  }
}
