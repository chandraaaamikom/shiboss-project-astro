import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildOrderNotifications, findNewOrderIds } from './adminNotifications';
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
  ...overrides,
});

test('buildOrderNotifications includes only waiting orders and respects read IDs', () => {
  const orders = [
    makeOrder({ databaseId: 'uuid-1', id: '#SB-1', orderStatus: 'menunggu' }),
    makeOrder({ databaseId: 'uuid-2', id: '#SB-2', orderStatus: 'diracik' }),
    makeOrder({ databaseId: 'uuid-3', id: '#SB-3', orderStatus: 'menunggu', customerName: 'Raka' }),
  ];
  const notifications = buildOrderNotifications(orders, new Set(['uuid-1']));
  assert.equal(notifications.length, 2);
  assert.equal(notifications[0].read, true);
  assert.equal(notifications[1].read, false);
  assert.equal(notifications[1].orderId, '#SB-3');
  assert.match(notifications[1].description, /Raka · 2 item · Rp22\.000/);
});

test('findNewOrderIds stays quiet on initial load and detects only new waiting orders', () => {
  const orders = [
    makeOrder({ databaseId: 'uuid-1', id: '#SB-1', orderStatus: 'menunggu' }),
    makeOrder({ databaseId: 'uuid-2', id: '#SB-2', orderStatus: 'selesai' }),
  ];
  assert.deepEqual(findNewOrderIds(null, orders), []);

  const seen = new Set(['uuid-1', 'uuid-2']);
  const nextOrders = [
    makeOrder({ databaseId: 'uuid-3', id: '#SB-3', orderStatus: 'menunggu' }),
    makeOrder({ databaseId: 'uuid-4', id: '#SB-4', orderStatus: 'dikonfirmasi' }),
    ...orders,
  ];
  assert.deepEqual(findNewOrderIds(seen, nextOrders), ['uuid-3']);
});
