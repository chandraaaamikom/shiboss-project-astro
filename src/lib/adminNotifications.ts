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

export const ORDER_NOTIFICATION_SOUND_URL = '/assets/sounds/order-notification.mp3';

const READ_IDS_STORAGE_KEY = 'shiboss:admin-read-notifications';
const MAX_READ_IDS = 100;

function notificationKeyForOrder(order: AdminOrder): string {
  return order.databaseId ?? order.id;
}

export function hasTransferProof(order: AdminOrder): boolean {
  return Boolean(order.transferProofPath || order.transferProofImage);
}

export function isOrderReadyForNotification(order: AdminOrder): boolean {
  return (
    order.orderStatus === 'menunggu' &&
    order.paymentStatus !== 'ditolak' &&
    hasTransferProof(order)
  );
}

export function getNotifiableOrderIds(orders: AdminOrder[]): Set<string> {
  const ids = new Set<string>();
  for (const order of orders) {
    if (isOrderReadyForNotification(order)) {
      ids.add(notificationKeyForOrder(order));
    }
  }
  return ids;
}

/**
 * Build live notifications from orders waiting for confirmation (`menunggu`)
 * whose customer has already uploaded transfer proof. Clicking an item opens
 * that order's detail in `/admin/orders`.
 */
export function buildOrderNotifications(
  orders: AdminOrder[],
  readIds: ReadonlySet<string>,
  limit = 15,
): AdminNotification[] {
  return orders
    .filter(isOrderReadyForNotification)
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
 * Return IDs of orders that newly qualify for notification (status `menunggu`
 * AND transfer proof uploaded) compared to the previous seen set.
 * Returns an empty array on the initial load (`previousIds === null`) so opening
 * or refreshing the dashboard never triggers a false sound.
 */
export function findNewOrderIds(
  previousIds: ReadonlySet<string> | null,
  nextOrders: AdminOrder[],
): string[] {
  if (!previousIds) return [];
  const arrived: string[] = [];
  for (const order of nextOrders) {
    if (!isOrderReadyForNotification(order)) continue;
    const id = notificationKeyForOrder(order);
    if (!previousIds.has(id)) arrived.push(id);
  }
  return arrived;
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

let sharedNotificationAudio: HTMLAudioElement | null = null;

function getNotificationAudio(): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
  if (!sharedNotificationAudio) {
    sharedNotificationAudio = new Audio(ORDER_NOTIFICATION_SOUND_URL);
    sharedNotificationAudio.preload = 'auto';
  }
  return sharedNotificationAudio;
}

/**
 * Play the custom "Ada orderan masuk" audio notification.
 * Resolves `false` cleanly if audio playback is blocked or unsupported.
 */
export async function playOrderSound(): Promise<boolean> {
  try {
    const audio = getNotificationAudio();
    if (!audio) return false;
    audio.currentTime = 0;
    await audio.play();
    return true;
  } catch {
    return false;
  }
}
