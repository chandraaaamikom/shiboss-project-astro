import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import {
  buildOrderNotifications,
  findNewOrderIds,
  getNotifiableOrderIds,
} from './adminNotifications';
import type { AdminOrder } from '../types/admin';

const makeOrder = (overrides: Partial<AdminOrder>): AdminOrder => ({
  id: '#SB-2026-000001',
  databaseId: 'uuid-1',
  tableNumber: 'Meja 04',
  customerName: 'Dina',
  items: [
    {
      itemId: 'susu-coklat',
      name: 'Susu Coklat',
      category: 'Special Susu',
      quantity: 2,
      unitPrice: 11000,
      subtotal: 22000,
    },
  ],
  subtotal: 22000,
  tax: 0,
  total: 22000,
  paymentMethod: 'qris',
  paymentStatus: 'menunggu_verifikasi',
  orderStatus: 'menunggu',
  createdAt: '2026-12-29T02:30:00.000Z',
  transferProofPath: 'proofs/sb-1.jpg',
  ...overrides,
});

test('custom notification sound asset exists in public/assets/sounds', () => {
  assert.equal(
    existsSync(new URL('../../public/assets/sounds/order-notification.mp3', import.meta.url)),
    true,
  );
});

test('buildOrderNotifications includes only waiting orders with uploaded transfer proof', () => {
  const orders = [
    makeOrder({ databaseId: 'uuid-1', id: '#SB-1', orderStatus: 'menunggu', transferProofPath: 'proofs/1.jpg' }),
    makeOrder({ databaseId: 'uuid-2', id: '#SB-2', orderStatus: 'menunggu', transferProofPath: undefined, transferProofImage: undefined }),
    makeOrder({ databaseId: 'uuid-3', id: '#SB-3', orderStatus: 'diracik', transferProofPath: 'proofs/3.jpg' }),
    makeOrder({ databaseId: 'uuid-4', id: '#SB-4', orderStatus: 'menunggu', paymentStatus: 'ditolak', transferProofPath: 'proofs/4.jpg' }),
    makeOrder({ databaseId: 'uuid-5', id: '#SB-5', orderStatus: 'menunggu', customerName: 'Raka', transferProofImage: 'https://example.com/proof.jpg', transferProofPath: undefined }),
  ];
  const notifications = buildOrderNotifications(orders, new Set(['uuid-1']));
  assert.equal(notifications.length, 2);
  assert.equal(notifications[0].read, true);
  assert.equal(notifications[1].read, false);
  assert.equal(notifications[1].orderId, '#SB-5');
  assert.match(notifications[1].description, /Raka · 2 item · Rp22\.000/);
});

test('findNewOrderIds notifies when a waiting order uploads transfer proof after initial poll', () => {
  const firstPoll = [
    makeOrder({ databaseId: 'uuid-1', id: '#SB-1', orderStatus: 'menunggu', transferProofPath: 'proofs/1.jpg' }),
    makeOrder({ databaseId: 'uuid-2', id: '#SB-2', orderStatus: 'menunggu', transferProofPath: undefined, transferProofImage: undefined }),
  ];

  // Initial load stays silent.
  assert.deepEqual(findNewOrderIds(null, firstPoll), []);

  // Only orders that already had proof are recorded as seen.
  const seen = getNotifiableOrderIds(firstPoll);
  assert.deepEqual(Array.from(seen), ['uuid-1']);

  // On the next poll, uuid-2 now has transfer proof -> triggers notification!
  const secondPoll = [
    makeOrder({ databaseId: 'uuid-1', id: '#SB-1', orderStatus: 'menunggu', transferProofPath: 'proofs/1.jpg' }),
    makeOrder({ databaseId: 'uuid-2', id: '#SB-2', orderStatus: 'menunggu', transferProofPath: 'proofs/2.jpg' }),
    makeOrder({ databaseId: 'uuid-3', id: '#SB-3', orderStatus: 'menunggu', transferProofPath: undefined, transferProofImage: undefined }),
  ];
  assert.deepEqual(findNewOrderIds(seen, secondPoll), ['uuid-2']);
});
