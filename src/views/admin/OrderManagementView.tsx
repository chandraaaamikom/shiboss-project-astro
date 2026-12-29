import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  Search,
  Receipt,
  Clock,
  CheckCircle2,
  XCircle,
  ChefHat,
  Filter,
  Eye,
  AlertCircle,
  X,
  ArrowRight,
  ShieldAlert,
  Calendar,
  Image as ImageIcon,
} from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { AdminOrder, OrderStatus } from '../../types/admin';
import { StatusBadge } from '../../components/admin/Badge';
import { formatDateTime, formatRupiah } from '../../lib/format';
import { AdminModal } from '../../components/admin/AdminModal';

/** Day key in the shop's timezone so "Hari Ini" means today in Jakarta, not UTC. */
const jakartaDayKey = (value: string | Date): string => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
};

export const OrderManagementView: React.FC = () => {
  const {
    orders,
    selectedOrder,
    setSelectedOrder,
    updateOrderStatus,
    markCashPaymentPaid,
    ordersLoadStatus,
  } = useAdmin();

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<'today' | 'week' | 'all'>('today');

  // Status Change Confirmation Modal
  const [pendingStatusChange, setPendingStatusChange] = useState<{
    orderId: string;
    targetStatus: OrderStatus;
    reasonRequired?: boolean;
  } | null>(null);
  const [cancellationReasonInput, setCancellationReasonInput] = useState('');
  const [reasonError, setReasonError] = useState('');
  const didAutoSelectRef = useRef(false);

  // Open an order linked from the dashboard (`/admin/orders?order=...`).
  useEffect(() => {
    if (didAutoSelectRef.current || ordersLoadStatus !== 'ready' || orders.length === 0) return;
    if (typeof window === 'undefined') return;
    const orderParam = new URLSearchParams(window.location.search).get('order');
    if (!orderParam) return;
    didAutoSelectRef.current = true;
    const matched = orders.find((order) => order.id === orderParam);
    if (matched) setSelectedOrder(matched);
  }, [orders, ordersLoadStatus, setSelectedOrder]);

  // Filtering
  const filteredOrders = useMemo(() => {
    const todayKey = jakartaDayKey(new Date());
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

    return orders.filter((order) => {
      const matchSearch =
        order.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.tableNumber.toLowerCase().includes(searchQuery.toLowerCase());

      const matchStatus = statusFilter === 'all' || order.orderStatus === statusFilter;

      const created = new Date(order.createdAt);
      const hasDate = !Number.isNaN(created.getTime());
      const matchDate =
        dateFilter === 'all' ||
        !hasDate ||
        (dateFilter === 'today'
          ? jakartaDayKey(created) === todayKey
          : created.getTime() >= weekAgo);

      return matchSearch && matchStatus && matchDate;
    });
  }, [orders, searchQuery, statusFilter, dateFilter]);

  const handleOpenStatusConfirm = (orderId: string, targetStatus: OrderStatus) => {
    setPendingStatusChange({
      orderId,
      targetStatus,
      reasonRequired: targetStatus === 'dibatalkan',
    });
    setCancellationReasonInput('');
    setReasonError('');
  };

  const handleConfirmStatusChange = () => {
    if (!pendingStatusChange) return;

    if (pendingStatusChange.targetStatus === 'dibatalkan' && !cancellationReasonInput.trim()) {
      setReasonError('Mohon berikan alasan pembatalan pesanan untuk arsip kasir.');
      return;
    }

    updateOrderStatus(
      pendingStatusChange.orderId,
      pendingStatusChange.targetStatus,
      cancellationReasonInput.trim()
    );
    setPendingStatusChange(null);
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink-deep">
            Manajemen pesanan
          </h1>
          <span className="rounded-lg border border-app-border bg-white px-2.5 py-0.5 text-xs font-medium tabular-nums text-brand-blue">
            {filteredOrders.length} pesanan
          </span>
        </div>
        <p className="mt-1 text-sm text-text-secondary">
          Antrean pesanan dine-in, status pemrosesan barista &amp; dapur, serta catatan pelanggan.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="space-y-3 rounded-2xl border border-app-border bg-white p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" strokeWidth={1.75} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari ID (#SB-2026-000001), meja, atau nama pemesan"
              className="w-full rounded-xl border border-app-border-strong py-2.5 pl-9 pr-9 text-sm text-ink-deep placeholder:text-text-muted focus:border-brand-blue focus:outline-none focus:ring-1 focus:ring-brand-blue"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-text-muted hover:text-ink-deep"
                aria-label="Hapus pencarian"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            )}
          </div>

          {/* Date Range Tabs */}
          <div className="flex shrink-0 items-center rounded-xl border border-app-border bg-app-canvas p-0.5">
            <button
              type="button"
              onClick={() => setDateFilter('today')}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs transition-colors ${
                dateFilter === 'today'
                  ? 'bg-white font-semibold text-ink-deep'
                  : 'font-medium text-text-secondary hover:text-ink-deep'
              }`}
            >
              Hari ini
            </button>
            <button
              type="button"
              onClick={() => setDateFilter('week')}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs transition-colors ${
                dateFilter === 'week'
                  ? 'bg-white font-semibold text-ink-deep'
                  : 'font-medium text-text-secondary hover:text-ink-deep'
              }`}
            >
              7 hari terakhir
            </button>
            <button
              type="button"
              onClick={() => setDateFilter('all')}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs transition-colors ${
                dateFilter === 'all'
                  ? 'bg-white font-semibold text-ink-deep'
                  : 'font-medium text-text-secondary hover:text-ink-deep'
              }`}
            >
              Semua
            </button>
          </div>
        </div>

        {/* Status Filter Segmented Buttons */}
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pt-0.5">
          {[
            { id: 'all', label: 'Semua status' },
            { id: 'menunggu', label: 'Menunggu' },
            { id: 'dikonfirmasi', label: 'Dikonfirmasi' },
            { id: 'diracik', label: 'Sedang diracik' },
            { id: 'selesai', label: 'Selesai' },
            { id: 'dibatalkan', label: 'Dibatalkan' },
          ].map((tab) => {
            const isActive = statusFilter === tab.id;
            const count =
              tab.id === 'all'
                ? orders.length
                : orders.filter((o) => o.orderStatus === tab.id).length;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs transition-colors ${
                  isActive
                    ? 'border-brand-blue/20 bg-app-tint font-semibold text-brand-blue'
                    : 'border-app-border bg-white font-medium text-text-secondary hover:bg-app-canvas hover:text-ink-deep'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[11px] tabular-nums ${
                    isActive ? 'bg-white text-brand-blue' : 'bg-app-surface text-text-muted'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Orders Table Container */}
      <div className="overflow-hidden rounded-2xl border border-app-border bg-white">
        {ordersLoadStatus === 'loading' ? <p role="status" className="p-10 text-center text-sm text-text-muted">Memuat pesanan...</p> : ordersLoadStatus === 'error' ? <p role="alert" className="p-10 text-center text-sm text-rose-700">Data pesanan gagal dimuat dari Supabase.</p> : filteredOrders.length === 0 ? (
          <div className="space-y-3 px-4 py-16 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-app-surface text-text-muted">
              <Receipt className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <h3 className="font-display text-base font-semibold text-ink-deep">Belum ada pesanan masuk</h3>
            <p className="mx-auto max-w-sm text-xs text-text-secondary">
              Tidak ada data pesanan yang sesuai dengan filter atau kata kunci pencarian.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-app-border bg-app-canvas text-text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">No. pesanan</th>
                  <th className="px-4 py-3 font-medium">Waktu</th>
                  <th className="px-4 py-3 font-medium">Pelanggan</th>
                  <th className="px-4 py-3 font-medium">Meja</th>
                  <th className="px-4 py-3 font-medium">Ringkasan item</th>
                  <th className="px-4 py-3 text-right font-medium">Total</th>
                  <th className="px-4 py-3 font-medium">Pembayaran</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-center font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-app-border">
                {filteredOrders.map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => setSelectedOrder(order)}
                    className="cursor-pointer transition-colors hover:bg-app-canvas"
                  >
                    <td className="px-4 py-3 font-mono font-semibold text-ink-deep">
                      {order.id}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 tabular-nums text-text-muted">
                      {formatDateTime(order.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-ink-deep">
                      {order.customerName}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="rounded-lg border border-app-border bg-app-tint/60 px-2 py-0.5 text-xs font-medium tabular-nums text-brand-blue">
                        {order.tableNumber}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-text-secondary">
                      <div className="line-clamp-1 max-w-[200px]">
                        {order.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-sm font-semibold tabular-nums text-ink-deep">
                      {formatRupiah(order.total)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={order.paymentStatus} size="sm" />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={order.orderStatus} size="sm" />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedOrder(order);
                        }}
                        className="cursor-pointer rounded-lg border border-app-border-strong bg-white px-3 py-1.5 text-xs font-medium text-brand-blue transition-colors hover:bg-app-tint"
                      >
                        Rincian
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Slide-out Order Detail Drawer (Modal) */}
      {selectedOrder && (
        <AdminModal
          isOpen={!!selectedOrder}
          onClose={() => setSelectedOrder(null)}
          title={`Detail pesanan: ${selectedOrder.id}`}
          description={`Dine-in · ${selectedOrder.tableNumber} · Dipesan pada ${formatDateTime(selectedOrder.createdAt)}`}
          maxWidth="2xl"
        >
          <div className="space-y-5">
            {/* Customer & Status Header Summary */}
            <div className="flex flex-col justify-between gap-3 rounded-xl border border-app-border bg-app-canvas p-4 sm:flex-row sm:items-center">
              <div>
                <span className="block text-xs text-text-muted">Pemesan</span>
                <span className="text-sm font-semibold text-ink-deep">
                  {selectedOrder.customerName}
                </span>
                <div className="mt-1 flex items-center gap-2">
                  <span className="text-xs font-semibold text-brand-blue">{selectedOrder.tableNumber}</span>
                  <span className="text-app-border-strong">·</span>
                  <span className="text-xs text-text-secondary">
                    Metode: {selectedOrder.paymentMethod.toUpperCase()}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-1.5 sm:items-end">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-text-muted">Pembayaran:</span>
                  <StatusBadge status={selectedOrder.paymentStatus} size="sm" />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-text-muted">Status pesanan:</span>
                  <StatusBadge status={selectedOrder.orderStatus} size="sm" />
                </div>
              </div>
            </div>

            {selectedOrder.paymentMethod === 'cash' && selectedOrder.paymentStatus === 'menunggu_tunai' && selectedOrder.databaseId && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
                <p className="text-xs text-amber-950">Konfirmasikan hanya setelah kasir menerima uang tunai.</p>
                <button type="button" onClick={() => {
                  if (window.confirm(`Konfirmasi penerimaan tunai ${formatRupiah(selectedOrder.total)} untuk ${selectedOrder.id}?`)) {
                    markCashPaymentPaid(selectedOrder.databaseId!);
                  }
                }} className="shrink-0 cursor-pointer rounded-xl bg-amber-700 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-amber-800">Tandai tunai diterima</button>
              </div>
            )}

            {/* Customer Notes */}
            {selectedOrder.customerNotes && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs">
                <span className="mb-0.5 block font-semibold text-amber-900">Catatan pelanggan:</span>
                <p className="text-amber-800">&ldquo;{selectedOrder.customerNotes}&rdquo;</p>
              </div>
            )}

            {/* Cancellation Reason if cancelled */}
            {selectedOrder.orderStatus === 'dibatalkan' && selectedOrder.cancellationReason && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs">
                <span className="mb-0.5 block font-semibold text-rose-900">Alasan pembatalan:</span>
                <p className="text-rose-800">{selectedOrder.cancellationReason}</p>
              </div>
            )}

            {/* Itemized Breakdown Table */}
            <div>
              <h4 className="mb-2 text-xs font-semibold text-text-secondary">
                Rincian menu ({selectedOrder.items.length} macam)
              </h4>
              <div className="divide-y divide-app-border overflow-hidden rounded-xl border border-app-border">
                {selectedOrder.items.map((item, idx) => (
                  <div key={idx} className="flex items-start justify-between gap-3 bg-white p-3.5 text-xs">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="text-sm font-semibold text-ink-deep">
                          {item.quantity}x {item.name}
                        </span>
                        <span className="text-xs tabular-nums text-text-muted">
                          (@ {formatRupiah(item.unitPrice)})
                        </span>
                      </div>

                      {/* Selected menu options */}
                      {(item.modifier?.selections?.length ?? 0) > 0 && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-text-secondary">
                          {item.modifier?.selections.map((selection) => (
                            <span
                              key={`${selection.groupId}-${selection.optionId}`}
                              className="rounded-md bg-app-surface px-1.5 py-0.5 text-text-secondary"
                            >
                              {selection.optionName}
                              {selection.priceDelta > 0 ? ` +${formatRupiah(selection.priceDelta)}` : ''}
                            </span>
                          ))}
                        </div>
                      )}

                      {item.notes && (
                        <p className="mt-1 text-xs text-text-muted">
                          Ket: {item.notes}
                        </p>
                      )}
                    </div>

                    <div className="shrink-0 text-right text-sm font-semibold tabular-nums text-ink-deep">
                      {formatRupiah(item.subtotal)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Total Calculation */}
            <div className="space-y-1.5 rounded-xl border border-app-border bg-app-canvas p-4 text-xs">
              <div className="flex justify-between text-text-secondary">
                <span>Subtotal pesanan</span>
                <span className="tabular-nums">{formatRupiah(selectedOrder.subtotal)}</span>
              </div>
              <div className="flex justify-between text-text-secondary">
                <span>Pajak resto (10%)</span>
                <span className="tabular-nums">{formatRupiah(selectedOrder.tax)}</span>
              </div>
              <div className="flex justify-between border-t border-app-border pt-2 text-sm font-semibold text-ink-deep">
                <span>Total pembayaran</span>
                <span className="font-display text-base font-bold tabular-nums text-brand-blue">
                  {formatRupiah(selectedOrder.total)}
                </span>
              </div>
            </div>

            {/* Foto Bukti Transfer jika ada */}
            {selectedOrder.transferProofImage && (
              <div className="flex flex-col gap-3 rounded-xl border border-app-border bg-app-tint/40 p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <a
                    href={selectedOrder.transferProofImage}
                    target="_blank"
                    rel="noreferrer"
                    title="Buka bukti transfer ukuran penuh"
                    className="block h-16 w-14 shrink-0 overflow-hidden rounded-lg border border-app-border bg-white"
                  >
                    <img
                      src={selectedOrder.transferProofImage}
                      alt="Bukti Transfer"
                      className="h-full w-full object-cover"
                    />
                  </a>
                  <div>
                    <span className="flex items-center gap-1.5 text-sm font-semibold text-ink-deep">
                      <ImageIcon className="h-4 w-4 text-brand-blue" strokeWidth={1.75} />
                      <span>Bukti transfer QRIS terlampir</span>
                    </span>
                    <span className="mt-0.5 block text-xs text-text-secondary">
                      Diunggah pelanggan {selectedOrder.tableNumber}. Cocokkan nominal dengan mutasi bank sebelum verifikasi.
                    </span>
                  </div>
                </div>
                <a
                  href={selectedOrder.transferProofImage}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex shrink-0 items-center justify-center rounded-xl border border-app-border-strong bg-white px-3.5 py-2 text-xs font-semibold text-brand-blue transition-colors hover:bg-app-tint"
                >
                  Lihat foto
                </a>
              </div>
            )}

            {/* Status Transition Action Controls */}
            <div className="border-t border-app-border pt-3">
              <span className="mb-2.5 block text-xs font-semibold text-text-secondary">
                Kontrol status pesanan
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {selectedOrder.orderStatus === 'menunggu' && (
                  <button
                    type="button"
                    onClick={() => handleOpenStatusConfirm(selectedOrder.id, 'dikonfirmasi')}
                    className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-brand-blue px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-blue-hover"
                  >
                    <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                    <span>Konfirmasi pesanan</span>
                  </button>
                )}

                {(selectedOrder.orderStatus === 'menunggu' ||
                  selectedOrder.orderStatus === 'dikonfirmasi') && (
                  <button
                    type="button"
                    onClick={() => handleOpenStatusConfirm(selectedOrder.id, 'diracik')}
                    className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-700"
                  >
                    <ChefHat className="h-4 w-4" strokeWidth={1.75} />
                    <span>Mulai diracik</span>
                  </button>
                )}

                {selectedOrder.orderStatus === 'diracik' && (
                  <button
                    type="button"
                    onClick={() => handleOpenStatusConfirm(selectedOrder.id, 'selesai')}
                    className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                    <span>Tandai selesai &amp; diantar</span>
                  </button>
                )}

                {selectedOrder.orderStatus !== 'selesai' &&
                  selectedOrder.orderStatus !== 'dibatalkan' && (
                    <button
                      type="button"
                      onClick={() => handleOpenStatusConfirm(selectedOrder.id, 'dibatalkan')}
                      className="ml-auto cursor-pointer rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100"
                    >
                      Batalkan pesanan
                    </button>
                  )}
              </div>
            </div>
          </div>
        </AdminModal>
      )}

      {/* Confirmation Dialog before critical status change */}
      <AdminModal
        isOpen={!!pendingStatusChange}
        onClose={() => setPendingStatusChange(null)}
        title={
          pendingStatusChange?.targetStatus === 'dibatalkan'
            ? 'Konfirmasi pembatalan pesanan'
            : 'Perbarui status pesanan'
        }
        description="Perubahan akan langsung diperbarui ke layar dapur dan status pelanggan."
        maxWidth="sm"
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            Status pesanan <strong className="font-mono">{pendingStatusChange?.orderId}</strong> akan diubah menjadi{' '}
            <strong className="font-semibold">{pendingStatusChange?.targetStatus}</strong>.
          </div>

          {pendingStatusChange?.reasonRequired && (
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-deep" htmlFor="cancel-reason">
                Alasan pembatalan <span className="text-rose-500">*</span>
              </label>
              <textarea
                id="cancel-reason"
                rows={2}
                value={cancellationReasonInput}
                onChange={(e) => {
                  setCancellationReasonInput(e.target.value);
                  if (reasonError) setReasonError('');
                }}
                placeholder="Contoh: pelanggan membatalkan pesanan di meja"
                className="w-full rounded-xl border border-app-border-strong px-3 py-2 text-xs text-ink-deep placeholder:text-text-muted focus:border-rose-500 focus:outline-none"
              />
              {reasonError && (
                <p className="mt-1 text-xs text-rose-600">{reasonError}</p>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setPendingStatusChange(null)}
              className="cursor-pointer rounded-xl bg-app-surface px-3.5 py-2 text-xs font-medium text-text-secondary transition-colors hover:bg-app-tint hover:text-ink-deep"
            >
              Kembali
            </button>
            <button
              type="button"
              onClick={handleConfirmStatusChange}
              className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold text-white transition-colors ${
                pendingStatusChange?.targetStatus === 'dibatalkan'
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-brand-blue hover:bg-brand-blue-hover'
              }`}
            >
              Ya, perbarui status
            </button>
          </div>
        </div>
      </AdminModal>
    </div>
  );
};
