import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildSalesCsv,
  computeAnalyticsSummary,
  formatShortRupiah,
  getOperationalDayIndex,
} from './adminAnalytics';
import type { AdminOrder } from '../types/admin';

const sampleOrder = (overrides: Partial<AdminOrder>): AdminOrder => ({
  id: 'SB-001',
  tableNumber: 'Meja 01',
  customerName: 'Budi',
  items: [
    {
      itemId: 'susu-murni',
      name: 'Susu Murni',
      category: 'Special Susu',
      quantity: 2,
      unitPrice: 9000,
      subtotal: 18000,
    },
  ],
  subtotal: 18000,
  tax: 0,
  total: 18000,
  paymentMethod: 'qris',
  paymentStatus: 'terverifikasi',
  orderStatus: 'selesai',
  createdAt: '2026-12-24T11:30:00.000Z', // 18:30 WIB
  ...overrides,
});

test('formatShortRupiah formats compact Indonesian amounts cleanly', () => {
  assert.equal(formatShortRupiah(0), '–');
  assert.equal(formatShortRupiah(47000), '47rb');
  assert.equal(formatShortRupiah(1250000), '1,3jt');
  assert.equal(formatShortRupiah(12000000), '12jt');
});

test('getOperationalDayIndex assigns post-midnight shift orders to the previous evening', () => {
  const evening = getOperationalDayIndex('2026-12-24T12:00:00.000Z'); // 19:00 WIB 24 Des
  const afterMidnight = getOperationalDayIndex('2026-12-24T18:15:00.000Z'); // 01:15 WIB 25 Des
  assert.equal(evening, afterMidnight);
});

test('hourly summary buckets 17.00–01.30 WIB and excludes cancelled orders from revenue', () => {
  const now = new Date('2026-12-24T14:00:00.000Z'); // 21:00 WIB 24 Des
  const orders: AdminOrder[] = [
    sampleOrder({ id: 'SB-1', total: 20000, createdAt: '2026-12-24T11:10:00.000Z' }), // 18:10 WIB
    sampleOrder({
      id: 'SB-2',
      total: 35000,
      paymentStatus: 'menunggu_verifikasi',
      orderStatus: 'menunggu',
      createdAt: '2026-12-24T17:30:00.000Z', // 00:30 WIB next day
    }),
    sampleOrder({
      id: 'SB-3',
      total: 99000,
      orderStatus: 'dibatalkan',
      createdAt: '2026-12-24T12:00:00.000Z', // excluded
    }),
  ];

  const summary = computeAnalyticsSummary(orders, 'hourly', now);
  assert.equal(summary.series.length, 9);
  assert.equal(summary.series[0].label, '17.00');
  assert.equal(summary.series[8].label, '01.00');
  assert.equal(summary.totalRevenue, 55000);
  assert.equal(summary.verifiedRevenue, 20000);
  assert.equal(summary.activeCount, 1);
  assert.equal(summary.completedCount, 1);
  assert.equal(summary.cancelledCount, 1);
  assert.equal(summary.averageOrderValue, 27500);
  assert.equal(summary.series.find((b) => b.label === '18.00')?.revenue, 20000);
  assert.equal(summary.series.find((b) => b.label === '00.00')?.revenue, 35000);
  assert.equal(summary.topMenu[0].quantity, 4);
});

test('daily, weekly, and monthly summaries return expected bucket counts', () => {
  const now = new Date('2026-12-24T14:00:00.000Z');
  const orders = [sampleOrder({})];

  assert.equal(computeAnalyticsSummary(orders, 'daily', now).series.length, 7);
  assert.equal(computeAnalyticsSummary(orders, 'weekly', now).series.length, 4);
  assert.equal(computeAnalyticsSummary(orders, 'monthly', now).series.length, 12);
});

test('buildSalesCsv includes UTF-8 BOM and neutralizes formula injection', () => {
  const now = new Date('2026-12-24T14:00:00.000Z');
  const orders = [sampleOrder({ customerName: '=SUM(A1:A2)' })];
  const summary = computeAnalyticsSummary(orders, 'hourly', now);
  const csv = buildSalesCsv(summary);

  assert.equal(csv.startsWith('\uFEFF'), true);
  assert.match(csv, /'=SUM\(A1:A2\)/);
  assert.match(csv, /Laporan Penjualan Kedai Susu Segar Shi Boss/);
  assert.match(csv, /Susu Murni/);
});
