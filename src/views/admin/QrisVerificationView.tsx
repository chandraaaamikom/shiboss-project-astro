import React, { useState, useMemo } from 'react';
import {
  QrCode,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  ShieldCheck,
  Building,
  User,
  ArrowRight,
  Info,
  Calendar,
  Check,
  Search,
  Image as ImageIcon,
  ZoomIn,
  Maximize2,
} from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { QrisTransaction } from '../../types/admin';
import { REJECTION_REASONS } from '../../data/rejectionReasons';
import { StatusBadge } from '../../components/admin/Badge';
import { formatDateTime, formatRupiah } from '../../lib/format';
import { AdminModal } from '../../components/admin/AdminModal';

export const QrisVerificationView: React.FC = () => {
  const {
    qrisTransactions,
    verifyQrisPayment,
    rejectQrisPayment,
    currentUser,
    ordersLoadStatus,
  } = useAdmin();

  // Active Tab: Pending vs History
  const [activeTab, setActiveTab] = useState<'pending' | 'history'>('pending');
  const [selectedTransactionId, setSelectedTransactionId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return new URLSearchParams(window.location.search).get('trx');
  });

  // Reject Dialog State
  const [transactionToReject, setTransactionToReject] = useState<QrisTransaction | null>(null);
  const [selectedReason, setSelectedReason] = useState<string>(REJECTION_REASONS[0]);
  const [customReason, setCustomReason] = useState<string>('');
  const [rejectError, setRejectError] = useState<string | null>(null);

  const openRejectDialog = (transaction: QrisTransaction) => {
    setSelectedReason(REJECTION_REASONS[0]);
    setCustomReason('');
    setRejectError(null);
    setTransactionToReject(transaction);
  };

  const closeRejectDialog = () => {
    setTransactionToReject(null);
    setRejectError(null);
  };

  // Transfer Proof Modal Zoom State
  const [previewProofModal, setPreviewProofModal] = useState<string | null>(null);

  // Pending vs Verified
  const pendingTransactions = useMemo(() => {
    return qrisTransactions.filter((t) => t.status === 'menunggu_verifikasi');
  }, [qrisTransactions]);

  const historyTransactions = useMemo(() => {
    return qrisTransactions.filter((t) => t.status !== 'menunggu_verifikasi');
  }, [qrisTransactions]);

  const activeList = activeTab === 'pending' ? pendingTransactions : historyTransactions;

  // Selected Transaction for right panel — always resolve within the active
  // tab's list so a verified/rejected transaction never stays pinned while the
  // pending tab is open.
  const activeTransaction = useMemo(() => {
    if (selectedTransactionId) {
      const selected = activeList.find((t) => t.id === selectedTransactionId);
      if (selected) return selected;
    }
    return activeList[0] || null;
  }, [selectedTransactionId, activeList]);

  const handleConfirmReject = () => {
    if (!transactionToReject) return;
    const finalReason = selectedReason === 'Lainnya' ? customReason.trim() : selectedReason;
    if (!finalReason) {
      setRejectError('Tuliskan keterangan alasan penolakan terlebih dahulu.');
      return;
    }
    setRejectError(null);
    rejectQrisPayment(transactionToReject.id, finalReason);
    closeRejectDialog();
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink-deep">
            Verifikasi QRIS
          </h1>
          <span className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium tabular-nums text-amber-900">
            {pendingTransactions.length} menunggu
          </span>
        </div>
        <p className="mt-1 max-w-xl text-sm text-text-secondary">
          Verifikasi manual QRIS kasir Shi Boss. Cocokkan nominal dengan mutasi EDC atau mobile banking.
        </p>
      </div>

      {/* Manual Workflow Notice */}
      <div className="flex items-start gap-2.5 rounded-xl border border-app-border bg-app-tint/60 p-3.5 text-xs text-ink-deep">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" strokeWidth={1.75} />
        <div>
          <strong className="font-semibold">Verifikasi manual QRIS:</strong> Bukti gambar dari pelanggan hanya referensi. Cocokkan nominal dan waktu pada mutasi bank / aplikasi QRIS Merchant sebelum menyetujui.
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-app-border pb-2">
        <button
          type="button"
          onClick={() => {
            setActiveTab('pending');
            setSelectedTransactionId(null);
          }}
          className={`flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs transition-colors ${
            activeTab === 'pending'
              ? 'bg-app-tint font-semibold text-brand-blue'
              : 'font-medium text-text-secondary hover:bg-app-surface hover:text-ink-deep'
          }`}
        >
          <Clock className="h-4 w-4" strokeWidth={1.75} />
          <span className="tabular-nums">Perlu verifikasi ({pendingTransactions.length})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('history');
            setSelectedTransactionId(null);
          }}
          className={`flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs transition-colors ${
            activeTab === 'history'
              ? 'bg-app-tint font-semibold text-brand-blue'
              : 'font-medium text-text-secondary hover:bg-app-surface hover:text-ink-deep'
          }`}
        >
          <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
          <span className="tabular-nums">Riwayat ({historyTransactions.length})</span>
        </button>
      </div>

      {/* Main Split Layout: Transaction List & Focused Detail Panel */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Column (5 Cols on LG): List of Transactions */}
        <div className="space-y-3 lg:col-span-5">
          {ordersLoadStatus === 'loading' ? <div role="status" className="rounded-2xl border border-app-border bg-white p-10 text-center text-sm text-text-muted">Memuat transaksi QRIS...</div> : ordersLoadStatus === 'error' ? <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-10 text-center text-sm text-rose-700">Transaksi QRIS gagal dimuat dari Supabase.</div> : activeList.length === 0 ? (
            <div className="space-y-3 rounded-2xl border border-app-border bg-white p-10 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Check className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <h3 className="font-display text-sm font-semibold text-ink-deep">
                {activeTab === 'pending'
                  ? 'Semua pembayaran QRIS sudah diverifikasi'
                  : 'Belum ada riwayat transaksi'}
              </h3>
              <p className="mx-auto max-w-xs text-xs text-text-secondary">
                {activeTab === 'pending'
                  ? 'Tidak ada transaksi QRIS pending saat ini.'
                  : 'Riwayat verifikasi kasir akan muncul di sini.'}
              </p>
            </div>
          ) : (
            activeList.map((trx) => {
              const isSelected = activeTransaction?.id === trx.id;

              return (
                <div
                  key={trx.id}
                  onClick={() => setSelectedTransactionId(trx.id)}
                  className={`cursor-pointer rounded-2xl border bg-white p-4 transition-colors ${
                    isSelected
                      ? 'border-brand-blue bg-app-tint/30'
                      : 'border-app-border hover:border-app-border-strong'
                  }`}
                >
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-xs font-semibold text-ink-deep">
                          {trx.orderId}
                        </span>
                        <span className="rounded-md border border-app-border bg-app-tint/60 px-1.5 py-0.5 text-[11px] font-medium text-brand-blue">
                          {trx.tableNumber}
                        </span>
                        {trx.transferProofImage && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-800">
                            <ImageIcon className="h-3 w-3" strokeWidth={1.75} />
                            <span>Bukti TF</span>
                          </span>
                        )}
                      </div>
                      <span className="mt-1 block truncate text-xs font-medium text-text-secondary">
                        {trx.customerName}
                      </span>
                    </div>

                    <StatusBadge status={trx.status} size="sm" />
                  </div>

                  <div className="mt-3 flex items-baseline justify-between border-t border-app-border pt-2.5">
                    <span className="flex items-center gap-1 text-xs tabular-nums text-text-muted">
                      <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>{formatDateTime(trx.createdAt)}</span>
                    </span>
                    <span className="text-sm font-semibold tabular-nums text-ink-deep">
                      {formatRupiah(trx.amount)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right Column (7 Cols on LG): Focused Detail & Verification Panel */}
        <div className="lg:col-span-7">
          {activeTransaction ? (
            <div className="overflow-hidden rounded-2xl border border-app-border bg-white">
              {/* Panel Header */}
              <div className="flex items-center justify-between gap-3 border-b border-app-border bg-app-canvas px-5 py-4">
                <div>
                  <span className="block text-xs font-medium text-text-muted">
                    Detail transaksi QRIS
                  </span>
                  <div className="mt-0.5 flex items-center gap-2">
                    <h3 className="font-mono text-base font-bold text-ink-deep">
                      {activeTransaction.orderId}
                    </h3>
                    <span className="text-xs font-medium text-brand-blue">
                      ({activeTransaction.tableNumber})
                    </span>
                  </div>
                </div>

                <StatusBadge status={activeTransaction.status} size="md" />
              </div>

              {/* Panel Content */}
              <div className="space-y-5 p-5 sm:p-6">
                {/* Nominal Display Card */}
                <div className="rounded-xl border border-app-border bg-app-canvas p-4 text-center">
                  <span className="mb-1 block text-xs font-medium text-text-secondary">
                    Nominal tagihan yang harus diterima
                  </span>
                  <span className="font-display text-3xl font-bold tabular-nums text-brand-blue">
                    {formatRupiah(activeTransaction.amount)}
                  </span>
                  <span className="mt-1 block text-xs text-text-muted">
                    Terminal ID: <span className="font-mono">{activeTransaction.terminalId}</span>
                  </span>
                </div>

                {/* Bukti Transfer Upload Card */}
                <div className="overflow-hidden rounded-xl border border-app-border bg-white">
                  <div className="flex items-center justify-between border-b border-app-border bg-app-canvas px-4 py-2.5">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-ink-deep">
                      <ImageIcon className="h-4 w-4 text-brand-blue" strokeWidth={1.75} />
                      <span>Foto bukti transfer pelanggan</span>
                    </span>
                    {activeTransaction.transferProofImage ? (
                      <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">
                        Terlampir
                      </span>
                    ) : (
                      <span className="rounded-lg border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
                        Belum diunggah
                      </span>
                    )}
                  </div>

                  <div className="p-4">
                    {activeTransaction.transferProofImage ? (
                      <div className="flex flex-col items-center gap-4 sm:flex-row">
                        <button
                          type="button"
                          onClick={() => setPreviewProofModal(activeTransaction.transferProofImage!)}
                          className="group relative flex h-36 w-28 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-app-border bg-app-surface"
                          aria-label="Perbesar foto bukti transfer"
                        >
                          <img
                            src={activeTransaction.transferProofImage}
                            alt="Bukti Transfer Pelanggan"
                            className="h-full w-full object-contain"
                          />
                          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/45 text-xs font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">
                            <ZoomIn className="h-5 w-5" strokeWidth={1.75} />
                            <span>Perbesar</span>
                          </div>
                        </button>

                        <div className="flex flex-1 flex-col justify-between gap-2 text-xs text-text-secondary">
                          <div>
                            <span className="block text-sm font-semibold text-ink-deep">
                              Screenshot transfer QRIS
                            </span>
                            <span className="text-xs text-text-muted">
                              Diunggah oleh {activeTransaction.customerName} ({activeTransaction.tableNumber})
                            </span>
                          </div>
                          <p className="text-xs leading-relaxed text-text-secondary">
                            Pastikan jam transfer, nominal <strong className="tabular-nums text-ink-deep">{formatRupiah(activeTransaction.amount)}</strong>, dan nama merchant <strong className="text-ink-deep">Kedai Susu Segar Shi Boss</strong> sesuai dengan mutasi EDC/m-banking.
                          </p>
                          <button
                            type="button"
                            onClick={() => setPreviewProofModal(activeTransaction.transferProofImage!)}
                            className="flex cursor-pointer items-center gap-1.5 self-start text-xs font-semibold text-brand-blue hover:underline"
                          >
                            <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                            <span>Buka foto ukuran penuh</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-1.5 py-4 text-center text-xs text-text-muted">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-app-surface text-text-muted">
                          <ImageIcon className="h-5 w-5" strokeWidth={1.75} />
                        </div>
                        <span className="font-medium text-text-secondary">Pelanggan belum mengunggah foto bukti transfer.</span>
                        <span className="text-xs text-text-muted">
                          Pelanggan dapat mengunggah bukti melalui halaman pembayaran di mejanya.
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Audit & Transaction Parameters */}
                <div className="divide-y divide-app-border overflow-hidden rounded-xl border border-app-border text-xs">
                  <div className="flex justify-between p-3">
                    <span className="text-text-secondary">Nomor referensi (RRN)</span>
                    <span className="font-mono font-medium text-ink-deep">
                      {activeTransaction.rrn}
                    </span>
                  </div>

                  <div className="flex justify-between p-3">
                    <span className="text-text-secondary">Penyedia / sumber QRIS</span>
                    <span className="font-medium text-ink-deep">
                      {activeTransaction.issuer}
                    </span>
                  </div>

                  <div className="flex justify-between p-3">
                    <span className="text-text-secondary">Nama pelanggan</span>
                    <span className="font-medium text-ink-deep">
                      {activeTransaction.customerName}
                    </span>
                  </div>

                  <div className="flex justify-between p-3">
                    <span className="text-text-secondary">Waktu transaksi masuk</span>
                    <span className="tabular-nums text-ink-deep">
                      {formatDateTime(activeTransaction.createdAt)}
                    </span>
                  </div>

                  {activeTransaction.verifiedBy && (
                    <div className="flex justify-between bg-emerald-50/60 p-3">
                      <span className="font-medium text-emerald-800">Diverifikasi oleh</span>
                      <span className="font-semibold tabular-nums text-emerald-900">
                        {activeTransaction.verifiedBy} ({formatDateTime(activeTransaction.verifiedAt)})
                      </span>
                    </div>
                  )}

                  {activeTransaction.rejectionReason && (
                    <div className="bg-rose-50 p-3 text-rose-900">
                      <span className="mb-0.5 block font-semibold">Alasan penolakan:</span>
                      <p>{activeTransaction.rejectionReason}</p>
                    </div>
                  )}
                </div>

                {/* Action Buttons for Pending Status */}
                {activeTransaction.status === 'menunggu_verifikasi' ? (
                  <div className="flex flex-col items-center gap-3 border-t border-app-border pt-3 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => verifyQrisPayment(activeTransaction.id)}
                      className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 sm:flex-1"
                    >
                      <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                      <span>Verifikasi pembayaran cocok</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openRejectDialog(activeTransaction)}
                      className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 sm:w-auto"
                    >
                      <XCircle className="h-4 w-4" strokeWidth={1.75} />
                      <span>Tolak pembayaran</span>
                    </button>
                  </div>
                ) : (
                  <div className="rounded-xl border border-app-border bg-app-canvas p-3 text-center text-xs text-text-muted">
                    Transaksi ini telah diproses dan statusnya terkunci untuk menjaga integritas pembukuan.
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-app-border bg-white p-12 text-center text-xs text-text-muted">
              Pilih salah satu transaksi di sebelah kiri untuk melihat rincian pembayaran.
            </div>
          )}
        </div>
      </div>

      {/* Reject Payment Dialog with Required Reason Field */}
      <AdminModal
        isOpen={!!transactionToReject}
        onClose={closeRejectDialog}
        title="Tolak pembayaran QRIS"
        description={`Pesanan ${transactionToReject?.orderId} (${transactionToReject?.tableNumber})`}
        maxWidth="md"
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs leading-relaxed text-rose-900">
            Pembayaran akan ditandai <strong>Ditolak</strong> dan pesanan pelanggan di meja akan otomatis dibatalkan.
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-deep">
              Pilih alasan penolakan <span className="text-rose-500">*</span>
            </label>
            <div className="space-y-2">
              {REJECTION_REASONS.map((reason) => (
                <label
                  key={reason}
                  className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 text-xs transition-colors ${
                    selectedReason === reason
                      ? 'border-brand-blue bg-app-tint/50 font-medium text-ink-deep'
                      : 'border-app-border text-text-secondary hover:bg-app-canvas'
                  }`}
                >
                  <input
                    type="radio"
                    name="rejection-reason"
                    checked={selectedReason === reason}
                    onChange={() => {
                      setSelectedReason(reason);
                      setRejectError(null);
                    }}
                    className="mt-0.5 accent-brand-blue"
                  />
                  <span>{reason}</span>
                </label>
              ))}

              <label
                className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 text-xs transition-colors ${
                  selectedReason === 'Lainnya'
                    ? 'border-brand-blue bg-app-tint/50 font-medium text-ink-deep'
                    : 'border-app-border text-text-secondary hover:bg-app-canvas'
                }`}
              >
                <input
                  type="radio"
                  name="rejection-reason"
                  checked={selectedReason === 'Lainnya'}
                  onChange={() => {
                    setSelectedReason('Lainnya');
                    setRejectError(null);
                  }}
                  className="mt-0.5 accent-brand-blue"
                />
                <span>Alasan lainnya (ketik sendiri)</span>
              </label>
            </div>
          </div>

          {selectedReason === 'Lainnya' && (
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-deep" htmlFor="custom-reason">
                Keterangan alasan
              </label>
              <textarea
                id="custom-reason"
                rows={2}
                value={customReason}
                onChange={(e) => {
                  setCustomReason(e.target.value);
                  if (e.target.value.trim()) setRejectError(null);
                }}
                placeholder="Tuliskan alasan penolakan secara spesifik"
                aria-invalid={!!rejectError}
                aria-describedby={rejectError ? 'custom-reason-error' : undefined}
                className={`w-full rounded-xl border px-3 py-2 text-xs text-ink-deep placeholder:text-text-muted focus:outline-none ${
                  rejectError
                    ? 'border-rose-400 focus:border-rose-500'
                    : 'border-app-border-strong focus:border-rose-500'
                }`}
              />
              {rejectError && (
                <p id="custom-reason-error" role="alert" className="mt-1.5 text-xs font-medium text-rose-600">
                  {rejectError}
                </p>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-app-border pt-3">
            <button
              type="button"
              onClick={closeRejectDialog}
              className="cursor-pointer rounded-xl bg-app-surface px-3.5 py-2 text-xs font-medium text-text-secondary transition-colors hover:bg-app-tint hover:text-ink-deep"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleConfirmReject}
              className="cursor-pointer rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-700"
            >
              Konfirmasi tolak pembayaran
            </button>
          </div>
        </div>
      </AdminModal>

      {/* Fullscreen Photo Zoom Modal */}
      {previewProofModal && (
        <AdminModal
          isOpen={!!previewProofModal}
          onClose={() => setPreviewProofModal(null)}
          title="Pratinjau foto bukti transfer"
          description="Pastikan nominal, jam, dan nama merchant sesuai dengan riwayat mutasi rekening."
          maxWidth="md"
        >
          <div className="space-y-4">
            <div className="flex max-h-[65vh] w-full items-center justify-center overflow-auto rounded-xl border border-app-border bg-app-surface p-3">
              <img
                src={previewProofModal}
                alt="Bukti Transfer Penuh"
                className="max-h-[60vh] max-w-full rounded-lg object-contain"
              />
            </div>
            <div className="flex justify-end border-t border-app-border pt-2">
              <button
                type="button"
                onClick={() => setPreviewProofModal(null)}
                className="cursor-pointer rounded-xl bg-app-surface px-4 py-2 text-xs font-medium text-text-secondary transition-colors hover:bg-app-tint hover:text-ink-deep"
              >
                Tutup pratinjau
              </button>
            </div>
          </div>
        </AdminModal>
      )}
    </div>
  );
};
