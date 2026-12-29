import React, { useState, useEffect, useRef } from 'react';
import { useOrder } from '../context/OrderContext';
import { formatRupiah } from '../lib/format';
import { modifierSummary } from '../lib/menuOptions';
import { QRIS_QR_URL } from '../lib/brand';
import { MenuThumb } from '../components/MenuThumb';

export const PaymentView: React.FC = () => {
  const { tableLabel, activeOrder, refreshActiveOrder, uploadTransferProof, showToast } = useOrder();

  const [copied, setCopied] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const proofFileRef = useRef<File | null>(null);

  // Transfer proof upload states
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [proofPreview, setProofPreview] = useState<string | null>(
    activeOrder?.transferProofImage || null
  );
  const [proofFileName, setProofFileName] = useState<string>('');
  const [proofFileSize, setProofFileSize] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [pendingProof, setPendingProof] = useState(false);
  const [fullscreenPreview, setFullscreenPreview] = useState<string | null>(null);

  // Proof on record from the server. A locally chosen replacement photo stays
  // pending until "Kirim Bukti" succeeds and does not change this flag.
  const isUploaded = Boolean(activeOrder?.transferProofPath || activeOrder?.transferProofImage);

  const copiedTimerRef = useRef<number | null>(null);

  // Restore the server-side proof preview after a reload or when the active
  // order arrives asynchronously — unless the customer is currently holding a
  // new local file that has not been submitted yet.
  useEffect(() => {
    if (proofFileRef.current) return;
    const serverImage = activeOrder?.transferProofImage || null;
    if (!serverImage) return;
    setProofPreview(serverImage);
    setProofFileName('');
    setProofFileSize('');
  }, [activeOrder?.transferProofImage]);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!fullscreenPreview) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreenPreview(null);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [fullscreenPreview]);

  const orderId = activeOrder?.orderId;
  const totalAmount = activeOrder?.total ?? 0;
  const isPaid = activeOrder?.paymentStatus === 'terverifikasi' || activeOrder?.paymentStatus === 'tunai_lunas';
  const isRejected = activeOrder?.paymentStatus === 'ditolak';

  const handleCopyAmount = async () => {
    const text = String(totalAmount);
    let copiedOk = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        copiedOk = true;
      }
    } catch {
      copiedOk = false;
    }
    if (!copiedOk) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        copiedOk = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        copiedOk = false;
      }
    }
    if (!copiedOk) {
      showToast(`Gagal menyalin otomatis. Silakan salin manual: ${text}`);
      return;
    }
    setCopied(true);
    showToast(`Nominal ${totalAmount} berhasil disalin`);
    if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
    copiedTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      copiedTimerRef.current = null;
    }, 2000);
  };

  const handleCheckStatus = async () => {
    if (isChecking) return;
    setIsChecking(true);
    const refreshed = await refreshActiveOrder();
    setIsChecking(false);
    if (!refreshed) return;
    if (refreshed.paymentStatus === 'terverifikasi' || refreshed.paymentStatus === 'tunai_lunas') {
      window.location.assign('/order');
      return;
    }
    showToast(
      refreshed.paymentStatus === 'ditolak'
        ? 'Bukti pembayaran ditolak kasir. Silakan unggah bukti yang benar.'
        : 'Status masih menunggu verifikasi kasir.',
    );
  };

  const handleProcessFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      showToast('Mohon pilih file gambar (JPG, PNG, atau WEBP).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToast('Ukuran gambar maksimal 5 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      setProofPreview(result);
      setProofFileName(file.name);
      setProofFileSize(`${(file.size / 1024).toFixed(0)} KB`);
      setPendingProof(true);
      proofFileRef.current = file;
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset the input so picking the same file again still fires onChange.
    e.target.value = '';
    if (file) handleProcessFile(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleProcessFile(file);
  };

  const handleRemoveProof = () => {
    // Discard the local file and fall back to whatever proof is stored on the
    // server. When the bucket does not expose the image after reload, the
    // generic "proof submitted" card stays without a thumbnail.
    proofFileRef.current = null;
    setPendingProof(false);
    setProofFileName('');
    setProofFileSize('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    setProofPreview(activeOrder?.transferProofImage || null);
  };

  const handleSubmitProof = async () => {
    if (!proofFileRef.current) {
      showToast('Silakan pilih foto bukti transfer terlebih dahulu.');
      return;
    }

    setIsUploading(true);
    const uploaded = await uploadTransferProof(proofFileRef.current);
    setIsUploading(false);
    if (uploaded) {
      proofFileRef.current = null;
      setPendingProof(false);
    }
  };

  if (!activeOrder || !orderId) {
    return (
      <section className="mx-auto my-10 w-full max-w-sm px-4">
        <div className="flex flex-col items-center rounded-2xl border border-app-border bg-white p-6 text-center">
          <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-xl bg-app-tint text-brand-blue" aria-hidden="true">
            <span className="material-symbols-outlined text-[28px]">qr_code_2</span>
          </span>
          <h1 className="font-display text-lg font-bold tracking-tight text-ink-deep">
            Tidak ada pesanan untuk dibayar
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">
            Silakan buat pesanan terlebih dahulu dari menu.
          </p>
          <a
            href="/menu"
            className="mt-5 inline-flex h-11 items-center justify-center rounded-xl bg-brand-blue px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-hover"
          >
            Lihat menu
          </a>
        </div>
      </section>
    );
  }

  const isQris = activeOrder.paymentMethod === 'qris';
  // The order stays in "menunggu verifikasi" while a replacement photo is
  // still waiting to be sent; the pending photo is edited in its own card.
  const awaitingVerification = !isPaid && !isRejected && isUploaded;
  const showQrSteps = isQris && !isPaid && !awaitingVerification;
  const pageTitle = isPaid
    ? 'Pembayaran Terverifikasi'
    : isRejected
      ? 'Bukti Pembayaran Ditolak'
      : awaitingVerification
        ? 'Menunggu Verifikasi Kasir'
        : 'Selesaikan Pembayaran';
  const badgeLabel = isPaid
    ? 'Terverifikasi'
    : isRejected
      ? 'Ditolak'
      : awaitingVerification
        ? 'Menunggu Verifikasi'
        : 'Belum Bayar';
  const badgeClass = isPaid
    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
    : isRejected
      ? 'border-[#ffd0cc] bg-[#fff1f0] text-[#bb0016]'
      : 'border-[#ffe0a8] bg-[#fff8e8] text-[#8a5300]';
  const badgeDotClass = isPaid ? 'bg-emerald-500' : isRejected ? 'bg-[#bb0016]' : 'bg-amber-500';
  const statusLabel = isPaid
    ? 'Pembayaran telah dikonfirmasi kasir.'
    : isRejected
      ? 'Bukti sebelumnya ditolak. Silakan unggah bukti yang benar.'
      : awaitingVerification
        ? pendingProof
          ? 'Bukti transfer sudah terkirim dan menunggu verifikasi kasir. Foto pengganti belum dikirim.'
          : 'Bukti transfer sudah terkirim dan menunggu verifikasi kasir.'
        : isQris
          ? 'Menunggu pembayaran dan verifikasi kasir.'
          : 'Selesaikan pembayaran di kasir.';
  const statusToneClass = isPaid
    ? 'bg-emerald-50 text-emerald-800'
    : isRejected
      ? 'bg-rose-50 text-rose-700'
      : 'bg-[#f5f8ff] text-[#374151]';
  const statusDotClass = isPaid ? 'bg-emerald-500' : isRejected ? 'bg-rose-500' : 'bg-amber-500';

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 pb-6 pt-5 lg:px-6 lg:gap-5 lg:py-8">
      {/* Page heading */}
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold leading-tight tracking-tight text-ink-deep lg:text-3xl">
            {pageTitle}
          </h1>
          <p className="mt-1 text-xs font-normal tabular-nums text-text-secondary">
            Meja {tableLabel} · {orderId}
          </p>
        </div>
        <span
          className={`mt-0.5 inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1 text-xs font-medium ${badgeClass}`}
        >
          <span aria-hidden="true" className={`h-2 w-2 rounded-full ${badgeDotClass}`} />
          {badgeLabel}
        </span>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12 lg:gap-5">
        {/* Main payment column */}
        <div className="flex flex-col gap-4 lg:col-span-7">
          {/* Amount card */}
          <section className="rounded-2xl border border-app-border bg-white p-4 lg:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="block text-xs font-medium text-text-secondary">
                  Total tagihan Meja {tableLabel}
                </span>
                <span className="mt-0.5 block font-display text-[28px] font-bold leading-tight tabular-nums tracking-tight text-brand-blue lg:text-[32px]">
                  {formatRupiah(totalAmount)}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopyAmount}
                className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-app-border-strong bg-white px-3 text-xs font-semibold text-brand-blue transition-colors hover:bg-app-canvas active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-1"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  content_copy
                </span>
                <span>{copied ? 'Tersalin' : 'Salin nominal'}</span>
              </button>
            </div>
          </section>

          <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />

          {isPaid && (
            <section className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 lg:p-5">
              <div className="flex items-start gap-3">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700"
                  aria-hidden="true"
                >
                  <span className="material-symbols-outlined text-[22px]">verified</span>
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-base font-semibold text-ink-deep">
                    Pembayaran terverifikasi
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                    Kasir sudah mengonfirmasi pembayaranmu. Pesanan akan diracik dan diantar ke Meja{' '}
                    {tableLabel}.
                  </p>
                </div>
              </div>
              <a
                href="/order"
                className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-blue px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  receipt_long
                </span>
                <span>Pantau pesanan</span>
              </a>
            </section>
          )}

          {awaitingVerification && (
            <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 lg:p-5">
              <div className="flex items-start gap-3">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700"
                  aria-hidden="true"
                >
                  <span className="material-symbols-outlined text-[22px]">hourglass_top</span>
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-base font-semibold text-ink-deep">
                    Bukti transfer terkirim
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                    Kasir sedang memeriksa pembayaranmu. Kamu tidak perlu membayar ulang.
                  </p>
                </div>
              </div>

              {proofPreview ? (
                <div className="mt-3 flex items-start gap-3 rounded-xl border border-amber-200/80 bg-white p-3">
                  <button
                    type="button"
                    onClick={() => setFullscreenPreview(proofPreview)}
                    className="group relative h-20 w-16 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-app-border bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                    aria-label="Perbesar foto bukti transfer"
                  >
                    <img src={proofPreview} alt="Pratinjau bukti transfer" className="h-full w-full object-cover" />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/35 text-white opacity-0 transition-opacity group-hover:opacity-100">
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        zoom_in
                      </span>
                    </span>
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-ink-deep">
                        {proofFileName || 'Bukti_Transfer_QRIS.jpg'}
                      </span>
                      {proofFileSize && (
                        <span className="shrink-0 font-mono text-[11px] tabular-nums text-text-muted">{proofFileSize}</span>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                      {pendingProof
                        ? 'Foto pengganti belum dikirim. Tekan Kirim bukti untuk mengganti bukti yang sedang diverifikasi kasir.'
                        : 'Foto bukti terhubung ke pesanan ini. Ganti hanya bila foto yang diunggah salah.'}
                    </p>
                    {pendingProof ? (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleSubmitProof}
                          disabled={isUploading}
                          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-brand-blue px-3 text-xs font-semibold text-white transition-colors hover:bg-brand-blue-hover disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-1"
                        >
                          <span
                            className={`material-symbols-outlined text-[16px] ${isUploading ? 'animate-spin' : ''}`}
                            aria-hidden="true"
                          >
                            {isUploading ? 'progress_activity' : 'cloud_upload'}
                          </span>
                          <span>{isUploading ? 'Mengirim…' : 'Kirim bukti'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex h-9 cursor-pointer items-center rounded-lg bg-app-tint px-3 text-xs font-semibold text-brand-blue transition-colors hover:bg-app-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                        >
                          Ganti foto
                        </button>
                        <button
                          type="button"
                          onClick={handleRemoveProof}
                          className="ml-auto inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-rose-600 transition-colors hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                          title="Batalkan foto pengganti"
                          aria-label="Batalkan foto pengganti"
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                            delete
                          </span>
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="mt-2 inline-flex h-8 cursor-pointer items-center rounded-lg bg-app-tint px-3 text-xs font-medium text-brand-blue transition-colors hover:bg-app-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                      >
                        Ganti foto
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="mt-3 flex items-center gap-3 rounded-xl border border-amber-200/80 bg-white p-3">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700"
                    aria-hidden="true"
                  >
                    <span className="material-symbols-outlined text-[20px]">receipt_long</span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-ink-deep">Foto bukti tersimpan</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-text-secondary">
                      Ganti hanya bila foto yang diunggah salah.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex h-8 shrink-0 cursor-pointer items-center rounded-lg bg-app-tint px-3 text-xs font-medium text-brand-blue transition-colors hover:bg-app-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                  >
                    Ganti foto
                  </button>
                </div>
              )}

              <a
                href="/order"
                className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-blue px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  receipt_long
                </span>
                <span>Pantau pesanan</span>
              </a>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-amber-200/80 pt-3">
                <p className="text-xs text-text-secondary">
                  Diperbarui otomatis tiap 5 detik
                </p>
                <button
                  type="button"
                  onClick={handleCheckStatus}
                  disabled={isChecking}
                  className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-amber-200 bg-white px-2.5 text-xs font-medium text-brand-blue transition-colors hover:bg-app-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue disabled:cursor-not-allowed disabled:opacity-70"
                >
                  <span
                    className={`material-symbols-outlined text-[16px] ${isChecking ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  >
                    sync
                  </span>
                  <span>{isChecking ? 'Mengecek…' : 'Cek ulang'}</span>
                </button>
              </div>
            </section>
          )}

          {awaitingVerification && isQris && (
            <details className="group rounded-2xl border border-app-border bg-white p-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-ink-deep">
                <span className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-brand-blue" aria-hidden="true">
                    qr_code_2
                  </span>
                  Lihat QRIS &amp; nominal pembayaran
                </span>
                <span
                  className="material-symbols-outlined text-[20px] text-text-muted transition-transform group-open:rotate-180"
                  aria-hidden="true"
                >
                  expand_more
                </span>
              </summary>
              <div className="mt-3 flex flex-col items-center gap-1.5 text-center">
                <img
                  src={QRIS_QR_URL}
                  alt="Kode QRIS resmi Kedai Susu Segar Shi Boss"
                  width={200}
                  height={193}
                  loading="lazy"
                  className="h-auto w-[170px] rounded-xl border border-app-border bg-white p-2"
                />
                <span className="text-xs text-text-muted">Nominal tagihan</span>
                <span className="font-display text-lg font-bold tabular-nums text-brand-blue">
                  {formatRupiah(totalAmount)}
                </span>
                <span className="max-w-xs text-xs leading-relaxed text-text-secondary">
                  Merchant: <strong className="font-semibold text-ink-deep">Kedai Susu Segar Shi Boss</strong>
                </span>
              </div>
            </details>
          )}

          {showQrSteps && (
            <>
              {/* Step 1: scan QRIS */}
              <section className="rounded-2xl border border-app-border bg-white p-4 lg:p-5">
                <div className="mb-3 flex items-center gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-blue text-xs font-semibold tabular-nums text-white">
                    1
                  </span>
                  <h2 className="font-display text-base font-semibold tracking-tight text-ink-deep">
                    Scan QRIS Resmi Kedai Shi Boss
                  </h2>
                </div>

                <a
                  href={QRIS_QR_URL}
                  target="_blank"
                  rel="noreferrer"
                  title="Buka QRIS ukuran penuh"
                  className="mx-auto block w-max rounded-xl border border-app-border bg-white p-2 transition-colors hover:border-app-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                >
                  <img
                    src={QRIS_QR_URL}
                    alt="Kode QRIS resmi Kedai Susu Segar Shi Boss"
                    width={280}
                    height={270}
                    loading="lazy"
                    className="block h-auto w-[220px] rounded-lg sm:w-[260px]"
                  />
                </a>

                <div className="mt-3 flex flex-col items-center gap-1 text-center">
                  <span className="text-xs text-text-muted">Nominal yang harus dibayar</span>
                  <span className="font-display text-xl font-bold tabular-nums text-brand-blue">
                    {formatRupiah(totalAmount)}
                  </span>
                  <span className="mt-1 max-w-xs text-xs leading-relaxed text-text-secondary">
                    Pindai dengan aplikasi e-wallet atau m-banking. Pastikan nama merchant{' '}
                    <strong className="font-semibold text-ink-deep">Kedai Susu Segar Shi Boss</strong>.
                  </span>
                </div>
              </section>

              {/* Step 2: upload proof */}
              <section className="rounded-2xl border border-app-border bg-white p-4 lg:p-5">
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-blue text-xs font-semibold tabular-nums text-white">
                        2
                      </span>
                      <h2 className="font-display text-base font-semibold tracking-tight text-ink-deep">
                        {isRejected ? 'Unggah ulang bukti transfer' : 'Unggah bukti transfer'}
                      </h2>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                      {isRejected
                        ? 'Unggah screenshot transaksi yang benar agar kasir dapat memverifikasi ulang pesananmu.'
                        : 'Kirim screenshot transaksi berhasil agar kasir dapat memverifikasi pesananmu.'}
                    </p>
                  </div>
                  {isRejected && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700">
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        error
                      </span>
                      Ditolak
                    </span>
                  )}
                </div>

                {isRejected && isUploaded && !pendingProof ? (
                  <div className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50/70 p-4">
                    <div className="flex items-start gap-3">
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700"
                        aria-hidden="true"
                      >
                        <span className="material-symbols-outlined text-[22px]">error</span>
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-ink-deep">Bukti sebelumnya ditolak</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-text-secondary">
                          Silakan unggah bukti transfer yang benar agar kasir dapat memverifikasi ulang pesananmu.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-1 sm:w-auto sm:self-start"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        upload
                      </span>
                      <span>Unggah bukti baru</span>
                    </button>
                  </div>
                ) : pendingProof && proofPreview ? (
                  <div className="flex flex-col gap-3 rounded-xl border border-app-border bg-app-canvas p-3">
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => setFullscreenPreview(proofPreview)}
                        className="group relative h-24 w-20 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-app-border bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                        aria-label="Perbesar foto bukti transfer"
                      >
                        <img src={proofPreview} alt="Pratinjau bukti transfer" className="h-full w-full object-cover" />
                        <span className="absolute inset-0 flex items-center justify-center bg-black/35 text-white opacity-0 transition-opacity group-hover:opacity-100">
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                            zoom_in
                          </span>
                        </span>
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-semibold text-ink-deep">
                            {proofFileName || 'Bukti_Transfer_QRIS.jpg'}
                          </span>
                          {proofFileSize && (
                            <span className="shrink-0 font-mono text-[11px] tabular-nums text-text-muted">{proofFileSize}</span>
                          )}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                          Pastikan nama penerima dan nominal transfer sudah sesuai.
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={handleSubmitProof}
                            disabled={isUploading}
                            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-brand-blue px-3 text-xs font-semibold text-white transition-colors hover:bg-brand-blue-hover disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-1"
                          >
                            <span
                              className={`material-symbols-outlined text-[16px] ${isUploading ? 'animate-spin' : ''}`}
                              aria-hidden="true"
                            >
                              {isUploading ? 'progress_activity' : 'cloud_upload'}
                            </span>
                            <span>{isUploading ? 'Mengirim…' : 'Kirim bukti'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="inline-flex h-9 cursor-pointer items-center rounded-lg bg-app-tint px-3 text-xs font-semibold text-brand-blue transition-colors hover:bg-app-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                          >
                            Ganti foto
                          </button>
                          <button
                            type="button"
                            onClick={handleRemoveProof}
                            className="ml-auto inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-rose-600 transition-colors hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                            title={
                              activeOrder.transferProofImage || activeOrder.transferProofPath
                                ? 'Batalkan foto pengganti'
                                : 'Hapus foto ini'
                            }
                            aria-label="Hapus foto bukti transfer"
                          >
                            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                              delete
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`flex min-h-[148px] w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue ${
                      isDragging
                        ? 'border-brand-blue bg-app-tint'
                        : 'border-app-border-strong bg-app-canvas hover:border-brand-blue hover:bg-app-tint'
                    }`}
                  >
                    <span className="mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-app-tint text-brand-blue" aria-hidden="true">
                      <span className="material-symbols-outlined text-[24px]">add_photo_alternate</span>
                    </span>
                    <span className="text-sm font-semibold text-ink-deep">Pilih atau seret foto ke sini</span>
                    <span className="mt-1 text-xs text-text-muted">
                      JPG, PNG, atau screenshot e-wallet · maks. 5 MB
                    </span>
                  </button>
                )}
              </section>
            </>
          )}
          {/* Status + manual refresh (hidden when consolidated inside waiting/verified cards) */}
          {!awaitingVerification && !isPaid && (
            <section className="flex flex-col gap-3 rounded-2xl border border-app-border bg-white p-4">
              <div className={`flex items-center gap-2 rounded-xl px-3 py-2.5 ${statusToneClass}`}>
                <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${statusDotClass}`} />
                <span className="text-xs font-medium leading-snug">{statusLabel}</span>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="flex items-center gap-1.5 text-xs leading-snug text-text-muted">
                  <span className="material-symbols-outlined text-[16px] text-brand-blue" aria-hidden="true">
                    autorenew
                  </span>
                  Diperbarui otomatis tiap 5 detik
                </p>
                <button
                  type="button"
                  onClick={handleCheckStatus}
                  disabled={isChecking}
                  className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-app-border-strong bg-white px-4 text-xs font-semibold text-brand-blue transition-colors hover:bg-app-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  <span
                    className={`material-symbols-outlined text-[16px] ${isChecking ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  >
                    sync
                  </span>
                  <span>{isChecking ? 'Mengecek…' : 'Cek ulang'}</span>
                </button>
              </div>
            </section>
          )}
          {/* QRIS guide */}
          {showQrSteps && (
            <details className="group rounded-2xl border border-app-border bg-white p-4 open:bg-app-canvas">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-ink-deep">
                <span className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-brand-blue" aria-hidden="true">
                    help
                  </span>
                  Panduan bayar dengan QRIS
                </span>
                <span className="material-symbols-outlined text-[20px] text-text-muted transition-transform group-open:rotate-180" aria-hidden="true">
                  expand_more
                </span>
              </summary>
              <ol className="mt-3 flex list-decimal flex-col gap-1.5 pl-4 text-xs leading-relaxed text-text-secondary">
                <li>Buka aplikasi e-wallet atau m-banking (BCA, GoPay, OVO, ShopeePay, DANA, Livin&apos;, BRImo).</li>
                <li>
                  Pilih <strong className="font-semibold text-ink-deep">Scan QR</strong> atau <strong className="font-semibold text-ink-deep">Bayar</strong>.
                </li>
                <li>Pindai QRIS di langkah 1.</li>
                <li>
                  Pastikan merchant <strong className="font-semibold text-ink-deep">Kedai Susu Segar Shi Boss</strong> dan nominal{' '}
                  <strong className="font-semibold tabular-nums text-ink-deep">{formatRupiah(totalAmount)}</strong>.
                </li>
                <li>Screenshot bukti transaksi, lalu unggah di langkah 2.</li>
                <li>Kasir memverifikasi manual. Status pesanan berubah setelah dikonfirmasi.</li>
              </ol>
            </details>
          )}
        </div>

        {/* Order summary column */}
        <div className="flex flex-col gap-3 lg:sticky lg:top-24 lg:col-span-5">
          <section className="rounded-2xl border border-app-border bg-white p-4 lg:p-5">
            <div className="flex items-center justify-between gap-3 border-b border-app-border pb-3">
              <h2 className="font-display text-base font-semibold tracking-tight text-ink-deep">
                Rincian Meja {tableLabel}
              </h2>
              <span className="text-xs font-medium tabular-nums text-text-muted">
                {activeOrder.items.length} menu
              </span>
            </div>

            <div className="flex max-h-64 flex-col gap-3 overflow-y-auto py-3 pr-1">
              {activeOrder.items.map((ci) => (
                <div key={ci.cartItemId} className="flex items-center gap-3">
                  <MenuThumb
                    name={ci.item.name}
                    category={ci.item.category}
                    image={ci.item.image}
                    className="h-11 w-11 shrink-0 rounded-lg"
                  />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-medium text-ink-deep">{ci.item.name}</span>
                    <span className="truncate text-xs tabular-nums text-text-muted">
                      {ci.quantity}x{modifierSummary(ci.modifier) ? ` · ${modifierSummary(ci.modifier)}` : ''}
                    </span>
                  </div>
                  <span className="shrink-0 text-xs font-semibold tabular-nums text-ink-deep">
                    {formatRupiah(ci.unitPrice * ci.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-2 border-t border-app-border pt-3 text-xs">
              <div className="flex justify-between text-text-secondary">
                <span>Subtotal item</span>
                <span className="tabular-nums">{formatRupiah(activeOrder.subtotal)}</span>
              </div>
              <div className="flex justify-between text-text-secondary">
                <span>Biaya layanan meja</span>
                <span className="font-medium text-brand-blue">Gratis</span>
              </div>
              <div className="mt-1 flex items-center justify-between border-t border-app-border pt-3 text-sm font-semibold text-ink-deep">
                <span>Total tagihan</span>
                <span className="font-display text-base font-bold tabular-nums text-brand-blue">
                  {formatRupiah(totalAmount)}
                </span>
              </div>
            </div>
          </section>

          <div className="flex items-start gap-2 px-1 text-text-muted">
            <span className="material-symbols-outlined mt-0.5 text-[18px] text-brand-blue" aria-hidden="true">
              encrypted
            </span>
            <p className="text-xs leading-relaxed">
              Transaksi terlindungi enkripsi QRIS Bank Indonesia &amp; ASPI. Pembayaran diverifikasi
              manual oleh kasir kedai.
            </p>
          </div>
        </div>
      </div>

      {/* Fullscreen proof viewer */}
      {fullscreenPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau bukti transfer"
          className="animate-fade-in fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setFullscreenPreview(null)}
        >
          <div
            className="flex max-h-[88vh] w-full max-w-lg flex-col gap-3 rounded-2xl bg-white p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-app-border px-1 pb-2">
              <span className="text-sm font-semibold text-ink-deep">Pratinjau Bukti Transfer</span>
              <button
                type="button"
                onClick={() => setFullscreenPreview(null)}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-app-surface hover:text-ink-deep"
                aria-label="Tutup pratinjau"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto rounded-xl bg-app-canvas p-2">
              <img
                src={fullscreenPreview}
                alt="Bukti transfer ukuran penuh"
                className="max-h-[68vh] max-w-full rounded-lg object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
