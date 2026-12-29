import React, { useMemo, useState } from 'react';
import { ArrowRight, Download, Plus } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { StatusBadge } from '../../components/admin/Badge';
import { formatDateTime, formatRupiah } from '../../lib/format';
import {
  computeAnalyticsSummary,
  exportSalesCsv,
  formatShortRupiah,
  type AnalyticsPeriod,
} from '../../lib/adminAnalytics';

const PERIOD_OPTIONS: Array<{ id: AnalyticsPeriod; label: string; revenueTitle: string }> = [
  { id: 'hourly', label: 'Per jam', revenueTitle: 'Omzet hari ini' },
  { id: 'daily', label: 'Harian', revenueTitle: 'Omzet 7 hari' },
  { id: 'weekly', label: 'Mingguan', revenueTitle: 'Omzet 4 minggu' },
  { id: 'monthly', label: 'Bulanan', revenueTitle: 'Omzet 12 bulan' },
];

export const DashboardView: React.FC = () => {
  const {
    orders,
    qrisTransactions,
    menuItems,
    setCurrentScreen,
    setSelectedOrder,
    openAddModal,
    verifyQrisPayment,
    ordersLoadStatus,
    showToast,
  } = useAdmin();

  const [period, setPeriod] = useState<AnalyticsPeriod>('hourly');

  const summary = useMemo(() => computeAnalyticsSummary(orders, period), [orders, period]);
  const activePeriodOption = PERIOD_OPTIONS.find((item) => item.id === period) ?? PERIOD_OPTIONS[0];
  const pendingQris = useMemo(
    () => qrisTransactions.filter((trx) => trx.status === 'menunggu_verifikasi'),
    [qrisTransactions],
  );
  const availableMenuCount = useMemo(
    () => menuItems.filter((item) => item.isAvailable).length,
    [menuItems],
  );
  const recentOrders = orders.slice(0, 6);
  const maxRevenue = useMemo(
    () => Math.max(...summary.series.map((bucket) => bucket.revenue), 0),
    [summary.series],
  );

  const handleExport = () => {
    try {
      const filename = exportSalesCsv(summary);
      showToast(`Laporan ${summary.periodLabel.toLowerCase()} diunduh (${filename}).`, 'info');
    } catch {
      showToast('Laporan gagal diekspor. Silakan coba lagi.', 'error');
    }
  };

  const openOrderDetail = (orderId: string) => {
    const target = orders.find((order) => order.id === orderId);
    if (target) setSelectedOrder(target);
    window.location.assign(`/admin/orders?order=${encodeURIComponent(orderId)}`);
  };

  const openQrisDetail = (trxId: string) => {
    window.location.assign(`/admin/qris?trx=${encodeURIComponent(trxId)}`);
  };

  return (
    <div className="space-y-5">
      {/* Header directly on canvas */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink-deep">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Ringkasan penjualan, antrean verifikasi QRIS, dan pesanan aktif.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Periode grafik penjualan"
            className="inline-flex items-center rounded-xl border border-app-border bg-white p-1"
          >
            {PERIOD_OPTIONS.map((option) => {
              const active = period === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setPeriod(option.id)}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs transition-colors ${
                    active
                      ? 'bg-app-tint font-semibold text-brand-blue'
                      : 'font-medium text-text-secondary hover:text-ink-deep'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleExport}
            disabled={ordersLoadStatus !== 'ready'}
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-app-border-strong bg-white px-3.5 text-xs font-semibold text-brand-blue transition-colors hover:bg-app-surface disabled:cursor-not-allowed disabled:opacity-50"
            title="Unduh file CSV yang siap dibuka di Microsoft Excel"
          >
            <Download className="h-4 w-4" strokeWidth={1.75} />
            <span>Ekspor Excel</span>
          </button>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-brand-blue px-3.5 text-xs font-semibold text-white transition-colors hover:bg-brand-blue-hover"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            <span>Tambah menu</span>
          </button>
        </div>
      </div>

      {ordersLoadStatus === 'loading' && (
        <p role="status" className="rounded-xl border border-app-border bg-app-tint/60 p-3 text-xs font-medium text-brand-blue">
          Memuat data pesanan dan pembayaran dari Supabase...
        </p>
      )}
      {ordersLoadStatus === 'error' && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800">
          Data operasional gagal dimuat. Angka tidak ditampilkan sebagai data live.
        </p>
      )}

      {/* 4 clean KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-app-border bg-white p-5">
          <span className="block text-xs font-medium text-text-secondary">
            {activePeriodOption.revenueTitle}
          </span>
          <span className="mt-2 block font-display text-2xl font-bold tabular-nums tracking-tight text-ink-deep">
            {formatRupiah(summary.totalRevenue)}
          </span>
          <span className="mt-1.5 block text-xs tabular-nums text-text-muted">
            Terverifikasi {formatRupiah(summary.verifiedRevenue)}
          </span>
        </div>

        <div className="rounded-2xl border border-app-border bg-white p-5">
          <span className="block text-xs font-medium text-text-secondary">
            Pesanan aktif
          </span>
          <span className="mt-2 block font-display text-2xl font-bold tabular-nums tracking-tight text-brand-blue">
            {summary.activeCount}
          </span>
          <span className="mt-1.5 block text-xs tabular-nums text-text-muted">
            {summary.completedCount} selesai · {summary.validOrders.length} total
          </span>
        </div>

        <div className="rounded-2xl border border-app-border bg-white p-5">
          <span className="block text-xs font-medium text-text-secondary">
            Verifikasi QRIS
          </span>
          <span
            className={`mt-2 block font-display text-2xl font-bold tabular-nums tracking-tight ${
              pendingQris.length > 0 ? 'text-brand-red' : 'text-ink-deep'
            }`}
          >
            {pendingQris.length}
          </span>
          <button
            type="button"
            onClick={() => setCurrentScreen('qris')}
            className="mt-1.5 inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-brand-blue transition-colors hover:text-brand-blue-hover"
          >
            <span>Buka antrean</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>

        <div className="rounded-2xl border border-app-border bg-white p-5">
          <span className="block text-xs font-medium text-text-secondary">
            Rata-rata transaksi
          </span>
          <span className="mt-2 block font-display text-2xl font-bold tabular-nums tracking-tight text-ink-deep">
            {formatRupiah(summary.averageOrderValue)}
          </span>
          <span className="mt-1.5 block text-xs tabular-nums text-text-muted">
            {availableMenuCount}/{menuItems.length} menu tersedia
          </span>
        </div>
      </div>

      {/* Middle row: sales chart + QRIS verification queue */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="rounded-2xl border border-app-border bg-white p-5 lg:col-span-7">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold tracking-tight text-ink-deep">
                Arus penjualan {summary.periodLabel.toLowerCase()} (WIB)
              </h2>
              <p className="mt-0.5 text-xs text-text-muted">
                {summary.rangeLabel} · tanpa pesanan batal
              </p>
            </div>
            <span className="rounded-lg bg-app-canvas px-2.5 py-1 text-xs font-medium tabular-nums text-text-secondary">
              {summary.validOrders.length} transaksi
            </span>
          </div>

          <div className="overflow-x-auto pb-1">
            <div
              className={`flex items-end gap-2 ${
                period === 'monthly' ? 'min-w-[520px]' : period === 'hourly' ? 'min-w-[440px]' : 'min-w-[360px]'
              }`}
            >
              {summary.series.map((bucket) => {
                const heightPct =
                  maxRevenue > 0 && bucket.revenue > 0
                    ? Math.max(8, Math.round((bucket.revenue / maxRevenue) * 100))
                    : 0;
                const tooltip = `${bucket.label}${bucket.sublabel ? ` (${bucket.sublabel})` : ''}: ${formatRupiah(bucket.revenue)} · ${bucket.orderCount} pesanan`;

                return (
                  <div
                    key={bucket.key}
                    title={tooltip}
                    className="flex min-w-0 flex-1 flex-col items-center gap-2"
                  >
                    <span className="text-[11px] font-medium tabular-nums text-text-secondary">
                      {formatShortRupiah(bucket.revenue)}
                    </span>
                    <div className="flex h-44 w-full items-end justify-center border-b border-app-border px-0.5">
                      {heightPct > 0 ? (
                        <div
                          className="w-full max-w-[44px] rounded-t-md bg-brand-blue transition-colors hover:bg-brand-blue-hover"
                          style={{ height: `${heightPct}%` }}
                        />
                      ) : (
                        <div className="h-[2px] w-full max-w-[36px] rounded-full bg-app-border" />
                      )}
                    </div>
                    <div className="flex flex-col items-center leading-tight">
                      <span className="whitespace-nowrap text-[11px] tabular-nums text-text-muted">
                        {bucket.label}
                      </span>
                      {bucket.sublabel && period === 'weekly' && (
                        <span className="mt-0.5 whitespace-nowrap text-[10px] tabular-nums text-text-muted/80">
                          {bucket.sublabel}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {maxRevenue === 0 && ordersLoadStatus === 'ready' && (
            <p className="mt-3 text-center text-xs text-text-muted">
              Belum ada transaksi non-batal pada periode {summary.periodLabel.toLowerCase()}.
            </p>
          )}
        </section>

        <section className="flex flex-col rounded-2xl border border-app-border bg-white p-5 lg:col-span-5">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold tracking-tight text-ink-deep">
                Antrean verifikasi QRIS
              </h2>
              <p className="mt-0.5 text-xs text-text-muted">
                Konfirmasi bukti transfer pelanggan yang masuk
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCurrentScreen('qris')}
              className="shrink-0 cursor-pointer text-xs font-semibold text-brand-blue transition-colors hover:text-brand-blue-hover"
            >
              Semua
            </button>
          </div>

          {pendingQris.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-app-border bg-app-canvas px-4 py-10 text-center">
              <p className="text-sm font-medium text-ink-deep">Tidak ada antrean QRIS</p>
              <p className="mt-1 text-xs text-text-muted">
                Semua bukti pembayaran yang masuk sudah diperiksa.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-app-border">
              {pendingQris.slice(0, 4).map((trx) => (
                <div
                  key={trx.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink-deep">
                      {trx.customerName}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-text-muted">
                      <span className="font-mono">{trx.orderId}</span>
                      {' · '}
                      {trx.tableNumber}
                      {' · '}
                      <span className="tabular-nums font-medium text-text-secondary">
                        {formatRupiah(trx.amount)}
                      </span>
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => verifyQrisPayment(trx.id)}
                      className="h-8 cursor-pointer rounded-lg bg-brand-blue px-3 text-xs font-semibold text-white transition-colors hover:bg-brand-blue-hover"
                    >
                      Terima
                    </button>
                    <button
                      type="button"
                      onClick={() => openQrisDetail(trx.id)}
                      className="h-8 cursor-pointer rounded-lg border border-app-border-strong bg-white px-2.5 text-xs font-medium text-ink-deep transition-colors hover:bg-app-canvas"
                    >
                      Cek
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Bottom row: recent orders + top menu */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="overflow-hidden rounded-2xl border border-app-border bg-white lg:col-span-7">
          <div className="flex items-start justify-between gap-3 border-b border-app-border px-5 py-4">
            <div>
              <h2 className="font-display text-base font-semibold tracking-tight text-ink-deep">
                Pesanan terbaru
              </h2>
              <p className="mt-0.5 text-xs text-text-muted">
                Ringkasan 6 pesanan terakhir dari QR meja
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCurrentScreen('orders')}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 text-xs font-semibold text-brand-blue transition-colors hover:text-brand-blue-hover"
            >
              <span>Kelola semua</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-app-border bg-app-canvas text-text-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Kode</th>
                  <th className="px-4 py-3 font-medium">Pelanggan</th>
                  <th className="px-4 py-3 font-medium">Meja</th>
                  <th className="px-4 py-3 font-medium">Pembayaran</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-app-border">
                {recentOrders.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-xs text-text-muted">
                      {ordersLoadStatus === 'loading'
                        ? 'Memuat pesanan terbaru...'
                        : 'Belum ada pesanan masuk.'}
                    </td>
                  </tr>
                )}
                {recentOrders.map((order) => {
                  const totalQty = order.items.reduce((sum, item) => sum + item.quantity, 0);
                  return (
                    <tr
                      key={order.id}
                      onClick={() => openOrderDetail(order.id)}
                      className="cursor-pointer transition-colors hover:bg-app-canvas"
                    >
                      <td className="px-5 py-3 align-top">
                        <span className="block font-mono font-semibold text-ink-deep">
                          {order.id}
                        </span>
                        <span className="mt-0.5 block whitespace-nowrap tabular-nums text-text-muted">
                          {formatDateTime(order.createdAt)}
                        </span>
                      </td>
                      <td className="px-4 py-3 align-top">
                        <span className="block max-w-[140px] truncate font-medium text-ink-deep">
                          {order.customerName}
                        </span>
                        <span className="mt-0.5 block tabular-nums text-text-muted">
                          {totalQty} item
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 align-top tabular-nums text-text-secondary">
                        {order.tableNumber.replace(/^Meja\s+/i, '')}
                      </td>
                      <td className="px-4 py-3 align-top">
                        <StatusBadge status={order.paymentStatus} size="sm" />
                      </td>
                      <td className="px-4 py-3 align-top">
                        <StatusBadge status={order.orderStatus} size="sm" />
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-right align-top font-semibold tabular-nums text-ink-deep">
                        {formatRupiah(order.total)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="flex flex-col rounded-2xl border border-app-border bg-white p-5 lg:col-span-5">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold tracking-tight text-ink-deep">
                Menu terlaris
              </h2>
              <p className="mt-0.5 text-xs text-text-muted">
                Berdasarkan jumlah porsi terjual · {summary.periodLabel.toLowerCase()}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCurrentScreen('menu')}
              className="shrink-0 cursor-pointer text-xs font-semibold text-brand-blue transition-colors hover:text-brand-blue-hover"
            >
              Atur menu
            </button>
          </div>

          {summary.topMenu.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-app-border bg-app-canvas px-4 py-10 text-center">
              <p className="text-sm font-medium text-ink-deep">Belum ada data penjualan</p>
              <p className="mt-1 text-xs text-text-muted">
                Peringkat menu akan terisi otomatis dari pesanan masuk.
              </p>
            </div>
          ) : (
            <ol className="divide-y divide-app-border">
              {summary.topMenu.map((item, idx) => (
                <li
                  key={item.key}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="w-6 shrink-0 text-xs font-medium tabular-nums text-text-muted">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink-deep">
                        {item.name}
                      </p>
                      <p className="mt-0.5 truncate text-xs tabular-nums text-text-muted">
                        {item.category} · {item.quantity} terjual
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-sm font-semibold tabular-nums text-ink-deep">
                    {formatRupiah(item.revenue)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
};
