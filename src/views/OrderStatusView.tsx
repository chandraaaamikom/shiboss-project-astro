import React, { useEffect, useRef, useState } from 'react';
import { useOrder } from '../context/OrderContext';
import { formatRupiah, formatDateTime } from '../lib/format';
import { modifierSummary } from '../lib/menuOptions';
import { QRIS_QR_URL } from '../lib/brand';
import { MenuThumb } from '../components/MenuThumb';

const AUTO_RETURN_SECONDS = 20;

export const OrderStatusView: React.FC = () => {
  const { setCurrentView, tableLabel, activeOrder, finishOrder, setIsWaiterModalOpen, refreshActiveOrder, showToast } = useOrder();
  const [secondsLeft, setSecondsLeft] = useState(AUTO_RETURN_SECONDS);
  const [keepOpen, setKeepOpen] = useState(false);
  const [showQrisGuide, setShowQrisGuide] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const didReturnRef = useRef(false);

  // Only a finished order sends the customer back to the menu by itself; cancelled
  // or still-processing orders stay put so the reason and progress remain visible.
  const isCountingDown = activeOrder?.status === 'selesai' && !keepOpen;

  // Closing the bill forgets the order and replaces this entry in browser history,
  // so Back/refresh cannot reopen the receipt and a new order has to be created.
  const startNewOrder = React.useCallback(() => {
    finishOrder();
    window.location.replace('/menu');
  }, [finishOrder]);

  useEffect(() => {
    if (!isCountingDown) return;
    setSecondsLeft(AUTO_RETURN_SECONDS);
    const timer = window.setInterval(() => {
      // Do not run the clock while the tab is in the background.
      if (document.hidden) return;
      setSecondsLeft((value) => Math.max(0, value - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isCountingDown]);

  useEffect(() => {
    if (!isCountingDown || secondsLeft > 0 || didReturnRef.current) return;
    didReturnRef.current = true;
    startNewOrder();
  }, [secondsLeft, isCountingDown, startNewOrder]);

  if (!activeOrder) {
    return (
      <section className="mx-auto my-10 w-full max-w-sm px-4">
        <div className="flex flex-col items-center rounded-2xl border border-app-border bg-white p-6 text-center">
          <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-xl bg-app-tint text-brand-blue" aria-hidden="true">
            <span className="material-symbols-outlined text-[28px]">receipt_long</span>
          </span>
          <h1 className="font-display text-lg font-bold tracking-tight text-ink-deep">
            Belum ada pesanan aktif
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">
            Sesi pesanan sebelumnya sudah ditutup. Silakan buat pesanan baru dari menu.
          </p>
          <a
            href="/menu"
            className="mt-5 inline-flex h-11 items-center justify-center rounded-xl bg-brand-blue px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-hover"
          >
            Mulai pesan
          </a>
        </div>
      </section>
    );
  }

  const handleRefreshStatus = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    const refreshed = await refreshActiveOrder();
    setIsRefreshing(false);
    if (refreshed) showToast('Status pesanan diperbarui.');
  };

  const order = activeOrder;
  const isCancelled = order.status === 'dibatalkan';
  const isServed = order.status === 'selesai';
  const isPreparing = order.status === 'diracik' || order.status === 'dikonfirmasi';
  const isPaidOrder =
    order.paymentStatus === 'terverifikasi' || order.paymentStatus === 'tunai_lunas' || order.isPaid;
  const isRejected = order.paymentStatus === 'ditolak';
  const hasProof = Boolean(order.transferProofPath || order.transferProofImage);
  // An order that is already being prepared or has been served counts as
  // accepted even if the payment status lags behind in the database.
  const isApproved = isPaidOrder || isPreparing || isServed;
  const awaitingVerification = !isCancelled && !isApproved && !isRejected && hasProof;
  const awaitingPayment =
    !isCancelled && !isApproved && !isRejected && !hasProof && order.paymentMethod === 'qris';
  const showQrisGuideButton =
    (awaitingPayment || isRejected) && order.paymentMethod === 'qris' && !isCancelled && !isServed;
  // 0 = dibatalkan, 1 = baru diterima, 2 = sedang diracik, 3 = sudah diantar.
  const statusStep = isCancelled ? 0 : isServed ? 3 : isPreparing ? 2 : 1;
  const progressWidth =
    statusStep === 0 ? 'w-0' : statusStep === 1 ? 'w-1/3' : statusStep === 2 ? 'w-2/3' : 'w-full';
  const statusHeadline = isCancelled
    ? 'Pesanan dibatalkan'
    : isRejected
      ? 'Bukti pembayaran ditolak'
      : isServed
        ? 'Pesanan sudah diantar'
        : isPreparing
          ? 'Pesanan sedang diracik'
          : awaitingVerification
            ? 'Menunggu verifikasi kasir'
            : 'Pesanan diterima';
  const statusIcon = isCancelled
    ? 'close'
    : isRejected
      ? 'error'
      : isServed
        ? 'check_circle'
        : isPreparing
          ? 'blender'
          : awaitingVerification
            ? 'hourglass_top'
            : 'receipt_long';
  const accentBg = isCancelled || isRejected ? 'bg-[#bb0016]' : isServed ? 'bg-emerald-600' : 'bg-[#003d9b]';
  const statusEyebrow = isCancelled
    ? 'Pesanan dibatalkan'
    : isRejected
      ? 'Pembayaran ditolak'
      : isApproved
        ? 'Pembayaran terkonfirmasi'
        : awaitingVerification
          ? 'Menunggu verifikasi pembayaran'
          : 'Menunggu pembayaran';
  const step1Icon = isCancelled
    ? 'close'
    : isRejected
      ? 'error'
      : isApproved
        ? 'done'
        : awaitingVerification
          ? 'hourglass_top'
          : 'qr_code_2';
  const step1Title = isCancelled
    ? 'Pesanan dibatalkan'
    : isRejected
      ? 'Pembayaran ditolak'
      : isApproved
        ? 'Diterima & terbayar'
        : awaitingVerification
          ? 'Menunggu verifikasi kasir'
          : 'Menunggu pembayaran';
  const step1Sub = isCancelled
    ? (order.cancellationReason ?? 'Hubungi kasir untuk info lanjut.')
    : isRejected
      ? 'Unggah bukti transfer yang benar'
      : isApproved
        ? 'Pembayaran terkonfirmasi'
        : awaitingVerification
          ? 'Bukti transfer sudah terkirim'
          : 'Selesaikan pembayaran QRIS';
  const step2Title = isCancelled
    ? 'Tidak diracik'
    : statusStep > 2
      ? 'Selesai diracik'
      : statusStep === 2
        ? 'Sedang diracik'
        : 'Diracik setelah bayar';
  const step2Icon = statusStep > 2 ? 'done' : 'blender';
  const step2Sub = isCancelled
    ? 'Tidak dilanjutkan'
    : statusStep > 2
      ? 'Racikan selesai'
      : statusStep === 2
        ? 'Barista sedang menyiapkan'
        : isRejected
          ? 'Menunggu bukti pembayaran baru'
          : awaitingVerification
            ? 'Dimulai setelah pembayaran diverifikasi'
            : awaitingPayment
              ? 'Dimulai setelah pembayaran terverifikasi'
              : 'Menunggu konfirmasi kedai';

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 pb-8 pt-5 lg:px-6 lg:py-8">
      {/* Main status card */}
      <section className="rounded-2xl border border-app-border bg-white p-4 lg:p-6">
        <div className="flex flex-col items-center text-center">
          <div className={`mt-1 flex h-16 w-16 items-center justify-center rounded-2xl ${accentBg} text-white`}>
            <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
              {statusIcon}
            </span>
          </div>

          <span className="mt-3 block text-xs font-medium text-brand-red">
            {statusEyebrow}
          </span>
          <h1 className="mt-1 font-display text-2xl font-bold leading-tight tracking-tight text-ink-deep lg:text-[28px]">
            {statusHeadline}
          </h1>
          <p className="mt-2 max-w-lg text-sm leading-relaxed text-text-secondary">
            {isCancelled ? (
              <>
                Pesanan ini dibatalkan.{' '}
                {order.cancellationReason ?? 'Hubungi kasir untuk informasi lebih lanjut.'}
              </>
            ) : isRejected ? (
              <>
                Bukti transfer yang kamu unggah belum dapat diverifikasi kasir. Unggah ulang bukti transfer
                yang benar agar pesanan di{' '}
                <span className="font-semibold text-brand-blue">Kedai Susu Segar Shi Boss</span> dapat diproses.
              </>
            ) : isServed ? (
              <>
                Terima kasih sudah memesan di{' '}
                <span className="font-semibold text-brand-blue">Kedai Susu Segar Shi Boss</span>. Hidangan sudah
                diantar ke mejamu. Selamat menikmati.
              </>
            ) : isPreparing ? (
              <>
                Terima kasih sudah memesan di{' '}
                <span className="font-semibold text-brand-blue">Kedai Susu Segar Shi Boss</span>. Kru sedang
                meracik pesananmu. Mohon tunggu sebentar di meja.
              </>
            ) : awaitingVerification ? (
              <>
                Terima kasih sudah memesan di{' '}
                <span className="font-semibold text-brand-blue">Kedai Susu Segar Shi Boss</span>. Bukti transfer
                sudah terkirim dan sedang diperiksa kasir. Pesanan akan diracik setelah pembayaran
                diverifikasi.
              </>
            ) : isApproved ? (
              <>
                Terima kasih sudah memesan di{' '}
                <span className="font-semibold text-brand-blue">Kedai Susu Segar Shi Boss</span>. Pembayaran
                sudah terverifikasi. Kru kedai akan segera meracik pesananmu.
              </>
            ) : (
              <>
                Terima kasih sudah memesan di{' '}
                <span className="font-semibold text-brand-blue">Kedai Susu Segar Shi Boss</span>. Selesaikan
                pembayaran QRIS dan unggah bukti transfer agar pesananmu segera diracik.
              </>
            )}
          </p>

          {/* ETA + dine-in */}
          <div className="mt-4 flex w-full flex-col items-stretch justify-between gap-3 rounded-xl border border-app-border bg-app-canvas p-3 text-left sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-app-tint text-brand-blue" aria-hidden="true">
                <span className="material-symbols-outlined text-[20px]">timer</span>
              </span>
              <div>
                <p className="text-xs font-medium text-text-muted">
                  Estimasi waktu saji
                </p>
                <p className="text-sm font-semibold tabular-nums text-brand-blue">8–12 menit</p>
              </div>
            </div>
            <div className="inline-flex w-max items-center gap-1.5 rounded-lg border border-app-border bg-white px-3 py-1.5 text-xs font-medium text-ink-deep">
              <span className="material-symbols-outlined text-[16px] text-brand-red" aria-hidden="true">
                restaurant
              </span>
              <span>Dine-in · Meja {tableLabel}</span>
            </div>
          </div>

          {/* Primary actions */}
          <div className="mt-4 flex w-full flex-col gap-2">
            {awaitingPayment && (
              <a
                href="/payment"
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-blue px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  qr_code_2
                </span>
                <span>Bayar sekarang</span>
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  arrow_forward
                </span>
              </a>
            )}

            {isRejected && !isCancelled && !isServed && (
              <a
                href="/payment"
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-blue px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  upload
                </span>
                <span>Unggah bukti baru</span>
              </a>
            )}

            {awaitingVerification && (
              <div
                role="status"
                className="flex w-full items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-left"
              >
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700"
                  aria-hidden="true"
                >
                  <span className="material-symbols-outlined text-[20px]">hourglass_top</span>
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#7a4b00]">Bukti transfer sudah terkirim</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#7a5a1f]">
                    Kasir sedang memeriksa pembayaranmu. Halaman ini diperbarui otomatis sampai pembayaran
                    terverifikasi.
                  </p>
                </div>
              </div>
            )}

            {isServed ? (
              <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={startNewOrder}
                  className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-blue px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    add_shopping_cart
                  </span>
                  <span>Pesan lagi</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentView('beranda')}
                  className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-app-border-strong bg-white px-5 text-sm font-semibold text-brand-blue transition-colors hover:bg-app-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    home
                  </span>
                  <span>Kembali ke beranda</span>
                </button>
              </div>
            ) : (
              <div className="grid w-full grid-cols-1 gap-2 min-[390px]:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setIsWaiterModalOpen(true)}
                  className="flex h-12 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-app-border-strong bg-white px-2.5 text-xs font-semibold text-brand-blue transition-colors hover:bg-app-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue sm:text-sm"
                >
                  <span className="material-symbols-outlined shrink-0 text-[18px]" aria-hidden="true">
                    room_service
                  </span>
                  <span>Panggil pelayan</span>
                </button>
                {awaitingVerification ? (
                  <a
                    href="/payment"
                    aria-label="Detail pembayaran"
                    className="flex h-12 items-center justify-center gap-1.5 rounded-xl border border-app-border-strong bg-white px-2.5 text-xs font-semibold text-brand-blue transition-colors hover:bg-app-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue sm:text-sm"
                  >
                    <span className="material-symbols-outlined shrink-0 text-[18px]" aria-hidden="true">
                      receipt_long
                    </span>
                    <span>Detail bayar</span>
                  </a>
                ) : showQrisGuideButton ? (
                  <button
                    type="button"
                    onClick={() => setShowQrisGuide((open) => !open)}
                    aria-expanded={showQrisGuide}
                    className="flex h-12 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-app-border-strong bg-white px-2.5 text-xs font-semibold text-brand-blue transition-colors hover:bg-app-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue sm:text-sm"
                  >
                    <span className="material-symbols-outlined shrink-0 text-[18px]" aria-hidden="true">
                      help
                    </span>
                    <span>Panduan QRIS</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCurrentView('menu')}
                    className="flex h-12 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-app-border-strong bg-white px-2.5 text-xs font-semibold text-brand-blue transition-colors hover:bg-app-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue sm:text-sm"
                  >
                    <span className="material-symbols-outlined shrink-0 text-[18px]" aria-hidden="true">
                      menu_book
                    </span>
                    <span>Lihat menu</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Inline QRIS guide */}
          {showQrisGuide && showQrisGuideButton && (
            <div className="mt-3 w-full rounded-xl border border-app-border bg-app-canvas p-4 text-left">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-sm font-semibold text-ink-deep">Panduan bayar QRIS</h2>
                  <ol className="mt-2 flex list-decimal flex-col gap-1 pl-4 text-xs leading-relaxed text-text-secondary">
                    <li>Buka aplikasi e-wallet atau m-banking (GoPay, OVO, DANA, ShopeePay, BCA, dll).</li>
                    <li>
                      Pilih <strong className="font-semibold text-ink-deep">Scan QR</strong> lalu pindai QRIS resmi Shi Boss.
                    </li>
                    <li>
                      Pastikan nominal <strong className="font-semibold tabular-nums text-ink-deep">{formatRupiah(order.total)}</strong> dan merchant{' '}
                      <strong className="font-semibold text-ink-deep">Kedai Susu Segar Shi Boss</strong>.
                    </li>
                    <li>Unggah screenshot bukti transfer di halaman pembayaran, tunggu verifikasi kasir.</li>
                  </ol>
                </div>
                <a
                  href={QRIS_QR_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 rounded-xl border border-app-border bg-white p-1.5 transition-colors hover:border-app-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                  title="Buka QRIS ukuran penuh"
                >
                  <img
                    src={QRIS_QR_URL}
                    alt="QRIS resmi Shi Boss"
                    width={96}
                    height={92}
                    loading="lazy"
                    className="h-auto w-20 rounded-lg sm:w-24"
                  />
                </a>
              </div>
              <a
                href="/payment"
                className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-lg bg-app-tint px-3 text-xs font-semibold text-brand-blue transition-colors hover:bg-app-surface"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  open_in_new
                </span>
                Buka halaman pembayaran
              </a>
            </div>
          )}
        </div>
      </section>

      {/* Status tracker */}
      <section className="rounded-2xl border border-app-border bg-white p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold tracking-tight text-ink-deep">
            Status pesanan
          </h2>
          <button
            type="button"
            onClick={handleRefreshStatus}
            disabled={isRefreshing}
            title="Cek status pesanan sekarang"
            aria-label="Perbarui status pesanan sekarang"
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-app-border-strong bg-white px-2.5 text-xs font-medium text-brand-blue transition-colors hover:bg-app-canvas disabled:cursor-wait disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-1"
          >
            <span
              className={`material-symbols-outlined text-[16px] ${isRefreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            >
              sync
            </span>
            <span>{isRefreshing ? 'Memuat…' : 'Cek status'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
          {/* Step 1 */}
          <div className="relative flex items-center gap-3 rounded-xl bg-app-canvas p-3 sm:flex-col sm:bg-transparent sm:p-0 sm:text-center">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                isCancelled || isRejected
                  ? 'bg-brand-red text-white'
                  : isApproved
                    ? 'bg-emerald-500 text-white'
                    : 'bg-amber-100 text-amber-800 ring-2 ring-amber-200'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {step1Icon}
              </span>
            </div>
            <div className="min-w-0 text-left sm:text-center">
              <p className="text-xs font-semibold text-ink-deep">{step1Title}</p>
              <p
                className={`text-xs leading-snug ${
                  isRejected ? 'font-medium text-rose-700' : 'text-text-secondary'
                }`}
              >
                {step1Sub}
              </p>
            </div>
          </div>

          {/* Step 2 */}
          <div className={`relative flex items-center gap-3 rounded-xl p-3 sm:flex-col sm:bg-transparent sm:p-0 sm:text-center ${statusStep >= 2 ? '' : 'opacity-50'}`}>
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                statusStep > 2
                  ? 'bg-emerald-500 text-white'
                  : statusStep === 2
                    ? 'bg-brand-blue text-white ring-4 ring-app-tint'
                    : 'bg-app-surface text-text-muted'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {step2Icon}
              </span>
            </div>
            <div className="min-w-0 text-left sm:text-center">
              <p className={`text-xs font-semibold ${statusStep === 2 ? 'text-brand-blue' : 'text-ink-deep'}`}>
                {step2Title}
              </p>
              <p className={`text-xs leading-snug ${statusStep === 2 ? 'font-medium text-brand-blue' : 'text-text-secondary'}`}>
                {step2Sub}
              </p>
            </div>
          </div>

          {/* Step 3 */}
          <div className={`relative flex items-center gap-3 rounded-xl p-3 sm:flex-col sm:bg-transparent sm:p-0 sm:text-center ${statusStep >= 3 ? '' : 'opacity-50'}`}>
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                statusStep >= 3 ? 'bg-emerald-500 text-white' : 'bg-app-surface text-text-muted'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {statusStep >= 3 ? 'done' : 'table_restaurant'}
              </span>
            </div>
            <div className="min-w-0 text-left sm:text-center">
              <p className="text-xs font-semibold text-ink-deep">Diantar ke meja</p>
              <p className="text-xs leading-snug text-text-secondary">
                {statusStep >= 3 ? `Sudah diantar ke Meja ${tableLabel}` : 'Setelah pesanan diracik'}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-3 hidden h-1.5 w-full overflow-hidden rounded-full bg-app-surface sm:block">
          <div
            className={`h-full rounded-full transition-all duration-700 ${isCancelled ? 'bg-rose-400' : isApproved ? 'bg-emerald-500' : 'bg-amber-400'} ${progressWidth}`}
          />
        </div>
      </section>

      {/* Auto-return notice for served orders */}
      {isServed && (
        <div className="flex flex-col gap-3 rounded-2xl border border-app-border-strong bg-app-tint p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-blue text-white" aria-hidden="true">
              <span className="material-symbols-outlined text-[20px]">
                {keepOpen ? 'receipt_long' : 'timer'}
              </span>
            </span>
            <div>
              <p className="text-sm font-semibold tabular-nums text-ink-deep">
                {keepOpen ? 'Struk tetap terbuka' : `Kembali ke menu dalam ${secondsLeft} dtk`}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-text-secondary">
                {keepOpen
                  ? 'Kamu bisa pesan lagi kapan saja dari meja ini.'
                  : 'Pesananmu sudah diantar. Kami arahkan ke menu untuk pesanan berikutnya.'}
              </p>
            </div>
          </div>
          {!keepOpen && (
            <button
              type="button"
              onClick={() => setKeepOpen(true)}
              className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-brand-blue bg-white px-4 text-xs font-semibold text-brand-blue transition-colors hover:bg-app-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                pause_circle
              </span>
              <span>Tetap di sini</span>
            </button>
          )}
        </div>
      )}

      {/* Order detail */}
      <section className="rounded-2xl border border-app-border bg-white p-4">
        <div className="mb-3 flex flex-col gap-2 rounded-xl border border-app-border bg-app-canvas p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <span className="block text-xs font-medium text-text-muted">
              Kode transaksi
            </span>
            <span className="block truncate font-mono text-sm font-semibold tabular-nums text-brand-blue">
              {order.orderId}
            </span>
          </div>
          <div className="sm:text-right">
            <span className="block text-xs font-medium text-text-muted">
              Waktu pesan
            </span>
            <span className="text-xs font-medium tabular-nums text-ink-deep">{formatDateTime(order.createdAt)}</span>
          </div>
        </div>

        {/* Metadata */}
        <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="rounded-xl border border-app-border bg-app-canvas p-3">
            <span className="block text-xs text-text-muted">Lokasi meja</span>
            <span className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-ink-deep">
              <span className="material-symbols-outlined text-[16px] text-brand-blue" aria-hidden="true">
                pin_drop
              </span>
              Outlet Utama · Meja {tableLabel}
            </span>
          </div>
          <div className="rounded-xl border border-app-border bg-app-canvas p-3">
            <span className="block text-xs text-text-muted">Metode pembayaran</span>
            <span className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {order.paymentMethod === 'qris' ? 'qr_code_2' : 'payments'}
              </span>
              {order.paymentMethod === 'qris' ? 'QRIS (verifikasi manual)' : 'Pembayaran di kasir'}
            </span>
          </div>
        </div>

        {/* Items */}
        <div className="mb-3 flex flex-col gap-2">
          <span className="block text-xs font-medium text-text-muted">
            Rincian menu
          </span>
          {order.items.map((ci) => (
            <div
              key={ci.cartItemId}
              className="flex items-center justify-between gap-3 rounded-xl border border-app-border bg-white p-2"
            >
              <div className="flex min-w-0 items-center gap-3">
                <MenuThumb
                  name={ci.item.name}
                  category={ci.item.category}
                  image={ci.item.image}
                  className="h-10 w-10 shrink-0 rounded-lg"
                />
                <div className="min-w-0">
                  <h3 className="truncate text-xs font-semibold text-ink-deep">{ci.item.name}</h3>
                  <p className="truncate text-xs tabular-nums text-text-secondary">
                    {ci.quantity} porsi
                    {modifierSummary(ci.modifier) ? ` · ${modifierSummary(ci.modifier)}` : ''}
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-xs font-semibold tabular-nums text-brand-blue">
                {formatRupiah(ci.unitPrice * ci.quantity)}
              </span>
            </div>
          ))}
        </div>

        {order.kitchenNotes && (
          <div className="mb-3 flex items-start gap-2 rounded-xl border border-app-border bg-app-canvas p-3">
            <span className="material-symbols-outlined mt-0.5 shrink-0 text-[18px] text-brand-red" aria-hidden="true">
              edit_note
            </span>
            <div className="min-w-0">
              <span className="block text-xs font-medium text-brand-red">
                Catatan khusus
              </span>
              <p className="text-xs font-normal leading-relaxed text-text-secondary">{order.kitchenNotes}</p>
            </div>
          </div>
        )}

        {/* Cost breakdown */}
        <div className="border-t border-app-border pt-3">
          <div className="flex flex-col gap-2 text-xs">
            <div className="flex justify-between text-text-secondary">
              <span>Subtotal item</span>
              <span className="tabular-nums">{formatRupiah(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-text-secondary">
              <span>Biaya layanan meja</span>
              <span className="font-medium text-brand-blue">Gratis</span>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-app-border pt-3">
            <div className="flex flex-col">
              <span className="text-xs font-medium text-text-secondary">
                Total pembayaran
              </span>
              <span
                className={`text-xs font-medium ${
                  isCancelled || isRejected
                    ? 'text-rose-600'
                    : isApproved
                      ? 'text-emerald-600'
                      : 'text-amber-600'
                }`}
              >
                {isCancelled
                  ? 'Pesanan dibatalkan'
                  : isRejected
                    ? 'Bukti pembayaran ditolak'
                    : isApproved
                      ? 'Pembayaran terverifikasi'
                      : awaitingVerification
                        ? 'Bukti terkirim, menunggu verifikasi'
                        : 'Menunggu pembayaran/verifikasi'}
              </span>
            </div>
            <span className="font-display text-xl font-bold tabular-nums tracking-tight text-brand-blue">
              {formatRupiah(order.total)}
            </span>
          </div>
        </div>
      </section>

      {/* Upsell */}
      <a
        href="/menu"
        className="flex items-center gap-3 rounded-2xl border border-[#ffd0cc] bg-[#fff5f4] p-4 transition-colors hover:bg-[#ffecea]"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-red text-white" aria-hidden="true">
          <span className="material-symbols-outlined text-[20px]">cookie</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-[#410003]">Mau tambah camilan?</span>
          <span className="mt-0.5 block text-xs leading-relaxed text-[#93000f]">
            Kamu bisa memesan lagi dari Meja {tableLabel} kapan saja.
          </span>
        </span>
        <span className="material-symbols-outlined shrink-0 text-[20px] text-brand-red" aria-hidden="true">
          chevron_right
        </span>
      </a>

      {/* Tips */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex items-start gap-3 rounded-2xl border border-app-border bg-white p-4">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-app-tint text-brand-blue" aria-hidden="true">
            <span className="material-symbols-outlined text-[18px]">wifi</span>
          </span>
          <div className="min-w-0">
            <h2 className="text-xs font-semibold text-ink-deep">WiFi gratis</h2>
            <p className="mt-0.5 text-xs leading-relaxed text-text-secondary">
              SSID: <strong className="font-semibold text-ink-deep">shiboss</strong> · Sandi:{' '}
              <strong className="font-semibold text-ink-deep">susumurni</strong>
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-2xl border border-app-border bg-white p-4">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#fff0ee] text-brand-red" aria-hidden="true">
            <span className="material-symbols-outlined text-[18px]">receipt_long</span>
          </span>
          <div className="min-w-0">
            <h2 className="text-xs font-semibold text-ink-deep">Struk digital tersimpan</h2>
            <p className="mt-0.5 text-xs leading-relaxed text-text-secondary">
              Bukti bayar bisa dilihat kapan saja di halaman ini.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

