import React, { useState, useEffect, useRef } from 'react';
import { useOrder } from '../context/OrderContext';
import { formatRupiah } from '../lib/format';
import { modifierSummary } from '../lib/menuOptions';
import { QRIS_QR_URL } from '../lib/brand';
import { MenuThumb } from '../components/MenuThumb';

export const PaymentView: React.FC = () => {
  const {
    tableLabel,
    activeOrder,
    refreshActiveOrder,
    uploadTransferProof,
    showToast,
  } = useOrder();

  const [copied, setCopied] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const proofFileRef = useRef<File | null>(null);

  // Transfer Proof Upload States
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [proofPreview, setProofPreview] = useState<string | null>(
    activeOrder?.transferProofImage || null
  );
  const [proofFileName, setProofFileName] = useState<string>('');
  const [proofFileSize, setProofFileSize] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isUploaded, setIsUploaded] = useState(Boolean(activeOrder?.transferProofPath || activeOrder?.transferProofImage));
  const [fullscreenPreview, setFullscreenPreview] = useState<string | null>(null);

  useEffect(() => {
    setIsUploaded(Boolean(activeOrder?.transferProofPath || activeOrder?.transferProofImage));
  }, [activeOrder?.transferProofPath, activeOrder?.transferProofImage]);

  const orderId = activeOrder?.orderId;
  const totalAmount = activeOrder?.total ?? 0;
  const isPaid = activeOrder?.paymentStatus === 'terverifikasi' || activeOrder?.paymentStatus === 'tunai_lunas';
  const isRejected = activeOrder?.paymentStatus === 'ditolak';

  const handleCopyAmount = () => {
    navigator.clipboard.writeText(totalAmount.toString());
    setCopied(true);
    showToast(`Nominal ${totalAmount} berhasil disalin!`);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCheckStatus = async () => {
    setIsChecking(true);
    const refreshed = await refreshActiveOrder();
    setIsChecking(false);
    if (refreshed?.paymentStatus === 'terverifikasi' || refreshed?.paymentStatus === 'tunai_lunas') {
      window.location.assign('/order');
    }
  };

  // Handle image file selection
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
      setIsUploaded(false);
      proofFileRef.current = file;
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleProcessFile(file);
    }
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
    if (file) {
      handleProcessFile(file);
    }
  };

  const handleRemoveProof = () => {
    setProofPreview(null);
    setProofFileName('');
    setProofFileSize('');
    setIsUploaded(false);
    proofFileRef.current = null;
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmitProof = async () => {
    if (!proofFileRef.current) {
      showToast('Silakan pilih foto bukti transfer terlebih dahulu.');
      return;
    }

    setIsUploading(true);
    const uploaded = await uploadTransferProof(proofFileRef.current);
    setIsUploading(false);
    if (uploaded) setIsUploaded(true);
  };

  if (!activeOrder || !orderId) {
    return (
      <section className="mx-auto my-12 max-w-xl rounded-2xl border border-[#D0E2FF] bg-white p-8 text-center">
        <h1 className="text-xl font-bold text-[#071747]">Tidak ada pesanan untuk dibayar</h1>
        <p className="mt-2 text-sm text-[#434654]">Silakan buat pesanan terlebih dahulu.</p>
        <a
          href="/menu"
          className="mt-5 inline-flex rounded-full bg-[#003d9b] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#0052cc]"
        >
          Lihat menu
        </a>
      </section>
    );
  }

  return (
    <div className="flex w-full flex-col gap-6 pb-16">
      {/* Top Banner */}
      <section className="w-full border-b border-[#D0E2FF] bg-[#f3f2ff] px-4 py-3.5 md:px-6">
        <div className="mx-auto flex max-w-4xl flex-col items-center justify-between gap-3 text-center sm:flex-row sm:text-left">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#003d9b] text-white">
              <span className="material-symbols-outlined text-[20px]">qr_code_2</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-[13px] font-bold text-[#071747]">
                Pembayaran Meja {tableLabel} · {orderId}
              </span>
              <span className="text-xs text-[#434654]">
                {activeOrder.paymentMethod === 'qris'
                  ? 'Pindai QRIS resmi kedai, lalu unggah bukti pembayaran untuk diverifikasi kasir.'
                  : 'Pembayaran tunai diselesaikan langsung kepada kasir.'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="w-full px-4 md:px-6">
        <div className="mx-auto grid max-w-4xl grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Payment card */}
          <div className="relative flex flex-col gap-5 overflow-hidden rounded-2xl border border-[#D0E2FF] bg-white p-5 shadow-sm md:p-7 lg:col-span-8">
            {/* Amount */}
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#dce1ff] bg-[#f3f2ff] p-4 sm:flex-row sm:items-center md:p-5">
              <div className="flex flex-col">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#434654]">
                  Total Tagihan Meja {tableLabel}
                </span>
                <span className="mt-1 text-3xl font-extrabold tracking-tight text-[#003d9b] md:text-4xl">
                  {formatRupiah(totalAmount)}
                </span>
              </div>

              <button
                onClick={handleCopyAmount}
                className="inline-flex items-center justify-center gap-1.5 self-start rounded-full border border-[#dce1ff] bg-white px-3.5 py-2 text-xs font-bold text-[#003d9b] shadow-sm transition-colors hover:bg-[#ebedff] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] sm:self-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">content_copy</span>
                <span>{copied ? 'Tersalin!' : 'Salin Nominal'}</span>
              </button>
            </div>

            {/* Step 1 — Scan */}
            {activeOrder.paymentMethod === 'qris' && (
              <div className="flex flex-col gap-3 rounded-2xl border border-[#D0E2FF] bg-[#faf8ff] p-4 md:p-5">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#003d9b] text-xs font-bold text-white">
                    1
                  </span>
                  <h2 className="text-sm font-bold text-[#071747] md:text-base">Scan QRIS Resmi Kedai Shi Boss</h2>
                </div>
                <a
                  href={QRIS_QR_URL}
                  target="_blank"
                  rel="noreferrer"
                  title="Buka QRIS ukuran penuh"
                  className="self-center rounded-2xl border border-[#D0E2FF] bg-white p-3 shadow-sm transition-transform hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc]"
                >
                  <img
                    src={QRIS_QR_URL}
                    alt="Kode QRIS resmi Kedai Susu Segar Shi Boss"
                    width={280}
                    height={270}
                    loading="lazy"
                    className="block h-auto w-[240px] rounded-xl md:w-[280px]"
                  />
                </a>
                <div className="flex flex-col items-center gap-0.5 text-center">
                  <span className="text-xs text-[#434654]">Nominal yang harus dibayar</span>
                  <span className="text-xl font-extrabold text-[#003d9b]">{formatRupiah(totalAmount)}</span>
                  <span className="max-w-sm text-xs leading-relaxed text-[#737685]">
                    Pindai dengan aplikasi e-wallet atau m-banking. Pastikan nama merchant
                    <strong className="text-[#434654]"> Kedai Susu Segar Shi Boss</strong>.
                  </span>
                </div>
              </div>
            )}

            {/* Step 2 — Proof upload (hidden once payment is confirmed) */}
            {activeOrder.paymentMethod === 'qris' && !isPaid && (
              <div className="flex w-full flex-col gap-4 rounded-2xl border border-[#D0E2FF] bg-white p-4 md:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#003d9b] text-xs font-bold text-white">
                        2
                      </span>
                      <h2 className="text-sm font-bold text-[#071747] md:text-base">Unggah bukti transfer</h2>
                    </div>
                    <p className="text-[13px] leading-relaxed text-[#434654]">
                      Kirim screenshot transaksi berhasil agar kasir dapat memverifikasi pesananmu.
                    </p>
                  </div>

                  {isUploaded && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800">
                      <span className="material-symbols-outlined text-[14px]">check_circle</span>
                      Terkirim
                    </span>
                  )}
                </div>

                {isRejected && (
                  <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[13px] text-rose-700">
                    Bukti sebelumnya ditolak kasir. Silakan unggah bukti yang benar.
                  </p>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />

                {!proofPreview ? (
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`flex w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors ${
                      isDragging
                        ? 'border-[#0052cc] bg-[#ebedff]'
                        : 'border-[#c3c6d6] bg-[#faf8ff] hover:border-[#0052cc] hover:bg-[#f3f2ff]'
                    }`}
                  >
                    <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-[#ebedff] text-[#0052cc]">
                      <span className="material-symbols-outlined text-[26px]">add_photo_alternate</span>
                    </div>
                    <span className="text-sm font-bold text-[#071747]">
                      Klik atau seret foto ke sini
                    </span>
                    <span className="mt-1 text-xs text-[#737685]">
                      JPG, PNG, atau screenshot e-wallet · maks. 5 MB
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-4 rounded-xl border border-[#D0E2FF] bg-white p-4 sm:flex-row">
                    <div
                      onClick={() => setFullscreenPreview(proofPreview)}
                      className="group relative h-28 w-24 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-[#e5d5c3] bg-slate-100"
                    >
                      <img
                        src={proofPreview}
                        alt="Pratinjau Bukti Transfer"
                        className="h-full w-full object-cover transition-transform group-hover:scale-105"
                      />
                      <div className="absolute inset-0 flex items-center justify-center gap-1 bg-black/40 text-xs font-bold text-white opacity-0 transition-opacity group-hover:opacity-100">
                        <span className="material-symbols-outlined text-[16px]">zoom_in</span>
                        <span>Perbesar</span>
                      </div>
                    </div>

                    <div className="flex w-full flex-1 flex-col justify-between gap-3 text-[13px]">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="max-w-[200px] truncate font-bold text-[#071747]">
                            {proofFileName || 'Bukti_Transfer_QRIS.jpg'}
                          </span>
                          {proofFileSize && (
                            <span className="font-mono text-xs text-[#737685]">{proofFileSize}</span>
                          )}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#434654]">
                          {isUploaded
                            ? 'Foto sudah terhubung ke transaksi dan menunggu verifikasi kasir.'
                            : 'Pastikan nama penerima dan nominal transfer sudah sesuai.'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 border-t border-[#ebedff] pt-3">
                        {!isUploaded ? (
                          <button
                            onClick={handleSubmitProof}
                            disabled={isUploading}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#003d9b] px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#0052cc] disabled:opacity-70 cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[16px]">
                              {isUploading ? 'sync' : 'cloud_upload'}
                            </span>
                            <span>{isUploading ? 'Mengirim…' : 'Kirim Bukti ke Admin'}</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => { window.location.assign('/order'); }}
                            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-emerald-700 cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[16px]">check_circle</span>
                            <span>Lihat Status Pesanan</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="rounded-full bg-[#ebedff] px-3 py-2 text-xs font-bold text-[#003d9b] transition-colors hover:bg-[#dce1ff] cursor-pointer"
                        >
                          Ganti Foto
                        </button>

                        <button
                          type="button"
                          onClick={handleRemoveProof}
                          className="ml-auto rounded-full p-2 text-rose-600 transition-colors hover:bg-rose-50 cursor-pointer"
                          title="Hapus foto ini"
                          aria-label="Hapus foto bukti transfer"
                        >
                          <span className="material-symbols-outlined text-[16px]">delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Payment status */}
            <div className="flex w-full items-center justify-center gap-2 rounded-full border border-[#dce1ff] bg-[#f3f2ff] px-4 py-2.5">
              <span
                aria-hidden="true"
                className={`inline-flex h-2.5 w-2.5 rounded-full ${
                  isPaid ? 'bg-emerald-500' : isRejected ? 'bg-rose-500' : 'bg-amber-500'
                }`}
              ></span>
              <span className="text-center text-xs font-semibold text-[#071747]">
                {isPaid
                  ? 'Pembayaran telah dikonfirmasi kasir.'
                  : activeOrder.paymentStatus === 'menunggu_tunai'
                    ? 'Belum dibayar. Serahkan uang tunai kepada kasir.'
                    : isRejected
                      ? 'Bukti sebelumnya ditolak. Silakan unggah bukti yang benar.'
                      : activeOrder.transferProofPath
                        ? 'Bukti diterima, menunggu verifikasi kasir.'
                        : 'Menunggu pembayaran dan verifikasi kasir.'}
              </span>
            </div>

            {/* Manual status refresh; payment is never auto-confirmed */}
            <button
              onClick={handleCheckStatus}
              disabled={isChecking}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#003d9b] px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#0052cc] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-2 cursor-pointer"
            >
              <span className={`material-symbols-outlined text-[18px] ${isChecking ? 'animate-spin' : ''}`}>
                sync
              </span>
              <span>{isChecking ? 'Memuat status pesanan…' : 'Perbarui Status Verifikasi'}</span>
            </button>

            {/* Guide */}
            {activeOrder.paymentMethod === 'qris' && (
              <div className="flex flex-col gap-2 rounded-2xl border border-[#dce1ff] bg-[#f3f2ff] p-4">
                <div className="flex items-center gap-1.5 text-sm font-bold text-[#071747]">
                  <span className="material-symbols-outlined text-[18px] text-[#003d9b]">help</span>
                  <span>Panduan bayar dengan QRIS</span>
                </div>
                <ol className="flex list-decimal flex-col gap-1 list-inside text-[13px] leading-relaxed text-[#434654]">
                  <li>Buka aplikasi e-wallet atau m-banking (BCA, GoPay, OVO, ShopeePay, DANA, Livin', BRImo).</li>
                  <li>Pilih <strong>Scan QR</strong> atau <strong>Bayar</strong>.</li>
                  <li>Pindai QRIS di langkah 1.</li>
                  <li>Pastikan merchant <strong>Kedai Susu Segar Shi Boss</strong> dan nominal <strong>{formatRupiah(totalAmount)}</strong>.</li>
                  <li>Setelah berhasil, screenshot bukti dan unggah di langkah 2.</li>
                  <li>Kasir memverifikasi manual. Status pesanan berubah setelah dikonfirmasi.</li>
                </ol>
              </div>
            )}
          </div>

          {/* Right Column: Order Summary */}
          <div className="flex flex-col gap-4 lg:col-span-4">
            <div className="flex flex-col gap-4 rounded-2xl border border-[#D0E2FF] bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between border-b border-[#ebedff] pb-2">
                <span className="text-sm font-bold text-[#071747]">Rincian Meja {tableLabel}</span>
                <span className="rounded-full bg-[#f3f2ff] px-2.5 py-0.5 text-xs font-bold text-[#003d9b]">
                  {activeOrder.items.length} menu
                </span>
              </div>

              {/* Item list */}
              <div className="flex max-h-56 flex-col gap-3 overflow-y-auto pr-1">
                {activeOrder.items.map((ci) => (
                  <div key={ci.cartItemId} className="flex items-center gap-2.5">
                    <MenuThumb
                      name={ci.item.name}
                      category={ci.item.category}
                      image={ci.item.image}
                      className="h-11 w-11 shrink-0 rounded-lg"
                    />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-[13px] font-bold text-[#071747]">
                        {ci.item.name}
                      </span>
                      <span className="truncate text-xs text-[#737685]">
                        {ci.quantity}x
                        {modifierSummary(ci.modifier) ? ` · ${modifierSummary(ci.modifier)}` : ''}
                      </span>
                    </div>
                    <span className="shrink-0 text-xs font-bold text-[#071747]">
                      {formatRupiah(ci.unitPrice * ci.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="h-px w-full bg-[#ebedff]"></div>

              {/* Totals */}
              <div className="flex flex-col gap-1.5 text-[13px]">
                <div className="flex justify-between text-[#434654]">
                  <span>Subtotal item</span>
                  <span>{formatRupiah(activeOrder.subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#434654]">
                  <span>Biaya layanan meja</span>
                  <span className="font-bold text-[#003d9b]">GRATIS</span>
                </div>
                <div className="flex justify-between border-t border-[#ebedff] pt-2 text-sm font-bold text-[#071747]">
                  <span>Total tagihan</span>
                  <span className="text-[#003d9b]">{formatRupiah(totalAmount)}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 px-1 text-[#737685]">
              <span className="material-symbols-outlined text-[18px]">encrypted</span>
              <span className="text-xs">
                Transaksi terlindungi enkripsi QRIS Bank Indonesia &amp; ASPI.
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Fullscreen Photo Viewer */}
      {fullscreenPreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
          onClick={() => setFullscreenPreview(null)}
        >
          <div
            className="relative flex w-full max-w-lg flex-col gap-3 rounded-2xl bg-white p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#ebedff] pb-2">
              <span className="text-sm font-bold text-[#071747]">Pratinjau Bukti Transfer</span>
              <button
                type="button"
                onClick={() => setFullscreenPreview(null)}
                className="rounded-lg p-1 text-[#737685] transition-colors hover:bg-[#f3f2ff] hover:text-[#071747] cursor-pointer"
                aria-label="Tutup pratinjau"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <div className="flex max-h-[70vh] w-full items-center justify-center overflow-auto rounded-xl bg-slate-100 p-2">
              <img
                src={fullscreenPreview}
                alt="Bukti Transfer Penuh"
                className="max-h-[65vh] max-w-full rounded-lg object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
