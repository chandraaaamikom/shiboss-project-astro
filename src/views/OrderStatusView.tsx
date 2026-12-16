import React, { useEffect, useRef, useState } from 'react';
import { useOrder } from '../context/OrderContext';
import { formatRupiah, formatDateTime } from '../lib/format';
import { modifierSummary } from '../lib/menuOptions';
import { QRIS_QR_URL } from '../lib/brand';
import { MenuThumb } from '../components/MenuThumb';

const AUTO_RETURN_SECONDS = 20;

export const OrderStatusView: React.FC = () => {
  const { setCurrentView, tableLabel, activeOrder, finishOrder, setIsWaiterModalOpen } = useOrder();
  const [secondsLeft, setSecondsLeft] = useState(AUTO_RETURN_SECONDS);
  const [keepOpen, setKeepOpen] = useState(false);
  const [showQrisGuide, setShowQrisGuide] = useState(false);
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
        <div className="flex flex-col items-center rounded-3xl border border-[#e6ecfa] bg-white p-7 text-center shadow-[0_6px_22px_rgba(7,23,71,0.05)]">
          <span className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#eef3ff] text-[#003d9b]" aria-hidden="true">
            <span className="material-symbols-outlined text-[32px]">receipt_long</span>
          </span>
          <h1 className="font-display text-xl font-extrabold tracking-tight text-[#071747]">
            Belum ada pesanan aktif
          </h1>
          <p className="mt-1.5 text-[13px] leading-relaxed text-[#6b7488]">
            Sesi pesanan sebelumnya sudah ditutup. Silakan buat pesanan baru dari menu.
          </p>
          <a
            href="/menu"
            className="mt-5 inline-flex h-11 items-center justify-center rounded-2xl bg-[#003d9b] px-6 text-sm font-bold text-white transition-colors hover:bg-[#0052cc]"
          >
            Mulai Pesan
          </a>
        </div>
      </section>
    );
  }

  const order = activeOrder;
  const isCancelled = order.status === 'dibatalkan';
  const isServed = order.status === 'selesai';
  const isPreparing = order.status === 'diracik' || order.status === 'dikonfirmasi';
  const isPaidOrder =
    order.paymentStatus === 'terverifikasi' || order.paymentStatus === 'tunai_lunas' || order.isPaid;
  // 0 = dibatalkan, 1 = baru diterima, 2 = sedang diracik, 3 = sudah diantar.
  const statusStep = isCancelled ? 0 : isServed ? 3 : isPreparing ? 2 : 1;
  const progressWidth =
    statusStep === 0 ? 'w-0' : statusStep === 1 ? 'w-1/3' : statusStep === 2 ? 'w-2/3' : 'w-full';
  const statusHeadline = isCancelled
    ? 'Pesanan dibatalkan'
    : isServed
      ? 'Pesanan sudah diantar'
      : isPreparing
        ? 'Pesanan sedang diracik'
        : 'Pesanan diterima';
  const statusIcon = isCancelled ? 'close' : isServed ? 'check_circle' : isPreparing ? 'blender' : 'receipt_long';
  const accentBg = isCancelled ? 'bg-[#bb0016]' : isServed ? 'bg-emerald-600' : 'bg-[#003d9b]';

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 pb-8 pt-4 lg:px-6 lg:py-8">
      {/* Status pill */}
      <div className="flex justify-center">
        <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#dbe5fb] bg-white px-3.5 py-1.5 shadow-[0_2px_10px_rgba(7,23,71,0.04)]">
          <span
            aria-hidden="true"
            className={`h-2 w-2 shrink-0 rounded-full ${
              isServed ? 'bg-emerald-500' : isCancelled ? 'bg-rose-500' : 'bg-amber-500'
            }`}
          />
          <span className="truncate text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-[#003d9b]">
            {statusHeadline} · Meja {tableLabel}
          </span>
        </div>
      </div>

      {/* Main status card */}
      <section className="rounded-3xl border border-[#dbe5fb] bg-white p-4 shadow-[0_6px_24px_rgba(7,23,71,0.05)] lg:p-6">
        <div className="flex flex-col items-center text-center">
          <div className={`relative mt-1 flex h-[72px] w-[72px] items-center justify-center rounded-[24px] ${accentBg} text-white shadow-[0_10px_24px_rgba(0,61,155,0.2)]`}>
            <span className="material-symbols-outlined text-[36px]" aria-hidden="true">
              {statusIcon}
            </span>
            {!isCancelled && !isServed && (
              <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-amber-400">
                <span className="material-symbols-outlined text-[12px] text-[#071747]" aria-hidden="true">
                  more_horiz
                </span>
              </span>
            )}
          </div>

          <span className="mt-3 block text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-[#bb0016]">
            {isCancelled
              ? 'Pesanan dibatalkan'
              : isPaidOrder
                ? 'Pembayaran terkonfirmasi'
                : 'Menunggu verifikasi pembayaran'}
          </span>
          <h1 className="mt-1 font-display text-[24px] font-extrabold leading-tight tracking-tight text-[#071747] lg:text-[28px]">
            {statusHeadline}
          </h1>
          <p className="mt-2 max-w-lg text-[12.5px] leading-relaxed text-[#6b7488] lg:text-sm">
            {isCancelled ? (
              <>
                Pesanan ini dibatalkan.{' '}
                {order.cancellationReason ?? 'Hubungi kasir untuk informasi lebih lanjut.'}
              </>
            ) : (
              <>
                Terima kasih sudah memesan di{' '}
                <span className="font-bold text-[#003d9b]">Kedai Susu Segar Shi Boss</span>.
                {order.paymentStatus === 'menunggu_verifikasi'
                  ? ' Pesanan tersimpan dan akan diracik setelah pembayaran diverifikasi kasir.'
                  : isServed
                    ? ' Hidangan sudah diantar ke mejamu. Selamat menikmati!'
                    : isPreparing
                      ? ' Kru sedang meracik pesananmu. Mohon tunggu sebentar di meja.'
                      : isPaidOrder
                        ? ' Status pesanan diperbarui langsung oleh tim kedai.'
                        : ' Selesaikan pembayaran QRIS agar pesananmu segera diracik.'}
              </>
            )}
          </p>

          {/* ETA + dine-in */}
          <div className="mt-4 flex w-full flex-col items-stretch justify-between gap-2.5 rounded-2xl border border-[#e1e9fa] bg-[#f7f9ff] p-3 text-left sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#e2ecff] text-[#003d9b]" aria-hidden="true">
                <span className="material-symbols-outlined text-[20px]">timer</span>
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#7b8499]">
                  Estimasi waktu saji
                </p>
                <p className="text-[13.5px] font-extrabold text-[#003d9b]">8–12 menit</p>
              </div>
            </div>
            <div className="inline-flex w-max items-center gap-1.5 rounded-full border border-[#dbe5fb] bg-white px-3 py-1.5 text-[11.5px] font-bold text-[#071747]">
              <span className="material-symbols-outlined text-[16px] text-[#bb0016]" aria-hidden="true">
                restaurant
              </span>
              <span>Dine-in · Meja {tableLabel}</span>
            </div>
          </div>

          {/* Primary actions */}
          <div className="mt-4 flex w-full flex-col gap-2.5">
            {showPayNow(order, isCancelled, isPaidOrder, isServed) && (
              <a
                href="/payment"
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#003d9b] px-5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(0,61,155,0.24)] transition-colors hover:bg-[#0052cc] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-2"
              >
                <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                  qr_code_2
                </span>
                <span>Bayar Sekarang</span>
                <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                  arrow_forward
                </span>
              </a>
            )}

            {isServed ? (
              <div className="grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={startNewOrder}
                  className="flex h-12 cursor-pointer items-center justify-center gap-1.5 rounded-2xl bg-[#003d9b] px-5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#0052cc] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-2"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    add_shopping_cart
                  </span>
                  <span>Pesan Lagi</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentView('beranda')}
                  className="flex h-12 cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-[#cfddf7] bg-white px-5 text-sm font-bold text-[#003d9b] transition-colors hover:bg-[#f3f7ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc]"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    home
                  </span>
                  <span>Kembali ke Beranda</span>
                </button>
              </div>
            ) : (
              <div className="grid w-full grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsWaiterModalOpen(true)}
                  className="flex h-12 cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-[#cfddf7] bg-white px-3 text-[12px] font-bold text-[#003d9b] transition-colors hover:bg-[#f3f7ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] sm:text-[13px]"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    room_service
                  </span>
                  <span>Panggil Pelayan</span>
                </button>
                {order.paymentMethod === 'qris' && !isPaidOrder ? (
                  <button
                    type="button"
                    onClick={() => setShowQrisGuide((open) => !open)}
                    aria-expanded={showQrisGuide}
                    className="flex h-12 cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-[#cfddf7] bg-white px-3 text-[12px] font-bold text-[#003d9b] transition-colors hover:bg-[#f3f7ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] sm:text-[13px]"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      help
                    </span>
                    <span>Panduan QRIS</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCurrentView('menu')}
                    className="flex h-12 cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-[#cfddf7] bg-white px-3 text-[12px] font-bold text-[#003d9b] transition-colors hover:bg-[#f3f7ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] sm:text-[13px]"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      menu_book
                    </span>
                    <span>Lihat Menu</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Inline QRIS guide */}
          {showQrisGuide && order.paymentMethod === 'qris' && !isPaidOrder && (
            <div className="mt-3 w-full rounded-2xl border border-[#dbe5fb] bg-[#f8faff] p-4 text-left">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-[14px] font-extrabold text-[#071747]">Panduan Bayar QRIS</h2>
                  <ol className="mt-2 flex list-decimal flex-col gap-1 pl-4 text-[11.5px] leading-relaxed text-[#5b6578]">
                    <li>Buka aplikasi e-wallet atau m-banking (GoPay, OVO, DANA, ShopeePay, BCA, dll).</li>
                    <li>
                      Pilih <strong>Scan QR</strong> lalu pindai QRIS resmi Shi Boss.
                    </li>
                    <li>
                      Pastikan nominal <strong>{formatRupiah(order.total)}</strong> dan merchant{' '}
                      <strong>Kedai Susu Segar Shi Boss</strong>.
                    </li>
                    <li>Unggah screenshot bukti transfer di halaman pembayaran, tunggu verifikasi kasir.</li>
                  </ol>
                </div>
                <a
                  href={QRIS_QR_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 rounded-xl border border-[#dbe5fb] bg-white p-1.5 shadow-sm transition-transform hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc]"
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
                className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-full bg-[#e8f0ff] px-3.5 text-[11.5px] font-bold text-[#003d9b] transition-colors hover:bg-[#dbe8ff]"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  open_in_new
                </span>
                Buka Halaman Pembayaran
              </a>
            </div>
          )}
        </div>
      </section>

      {/* Status tracker */}
      <section className="rounded-2xl border border-[#dbe5fb] bg-white p-4 shadow-[0_4px_16px_rgba(7,23,71,0.04)]">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-display text-[14.5px] font-extrabold tracking-tight text-[#071747]">
            Status Pesanan
          </h2>
          <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
            <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-600" />
            </span>
            Diperbarui otomatis
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
          {/* Step 1 */}
          <div className="relative flex items-center gap-2.5 rounded-xl bg-[#f7f9ff] p-2.5 sm:flex-col sm:bg-transparent sm:p-0 sm:text-center">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white ${
                isCancelled ? 'bg-[#bb0016]' : 'bg-emerald-500'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {isCancelled ? 'close' : 'done'}
              </span>
            </div>
            <div className="min-w-0 text-left sm:text-center">
              <p className="text-[12.5px] font-bold text-[#071747]">
                {isCancelled ? 'Pesanan dibatalkan' : 'Diterima & terbayar'}
              </p>
              <p className="text-[11px] leading-snug text-[#6b7488]">
                {isCancelled
                  ? (order.cancellationReason ?? 'Hubungi kasir untuk info lanjut.')
                  : isPaidOrder
                    ? 'Pembayaran terkonfirmasi'
                    : 'Menunggu verifikasi pembayaran'}
              </p>
            </div>
          </div>

          {/* Step 2 */}
          <div className={`relative flex items-center gap-2.5 rounded-xl p-2.5 sm:flex-col sm:bg-transparent sm:p-0 sm:text-center ${statusStep >= 2 ? '' : 'opacity-50'}`}>
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                statusStep > 2
                  ? 'bg-emerald-500 text-white'
                  : statusStep === 2
                    ? 'bg-[#003d9b] text-white ring-4 ring-[#dbe7ff]'
                    : 'bg-[#eef2fb] text-[#6b7488]'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {statusStep > 2 ? 'done' : 'blender'}
              </span>
            </div>
            <div className="min-w-0 text-left sm:text-center">
              <p className={`text-[12.5px] font-bold ${statusStep === 2 ? 'text-[#003d9b]' : 'text-[#071747]'}`}>
                Sedang diracik
              </p>
              <p className={`text-[11px] leading-snug ${statusStep === 2 ? 'font-semibold text-[#003d9b]' : 'text-[#6b7488]'}`}>
                {isCancelled
                  ? 'Tidak dilanjutkan'
                  : statusStep > 2
                    ? 'Racikan selesai'
                    : statusStep === 2
                      ? 'Barista sedang menyiapkan'
                      : 'Menunggu konfirmasi kedai'}
              </p>
            </div>
          </div>

          {/* Step 3 */}
          <div className={`relative flex items-center gap-2.5 rounded-xl p-2.5 sm:flex-col sm:bg-transparent sm:p-0 sm:text-center ${statusStep >= 3 ? '' : 'opacity-50'}`}>
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                statusStep >= 3 ? 'bg-emerald-500 text-white' : 'bg-[#eef2fb] text-[#6b7488]'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {statusStep >= 3 ? 'done' : 'table_restaurant'}
              </span>
            </div>
            <div className="min-w-0 text-left sm:text-center">
              <p className="text-[12.5px] font-bold text-[#071747]">Diantar ke meja</p>
              <p className="text-[11px] leading-snug text-[#6b7488]">
                {statusStep >= 3 ? `Sudah diantar ke Meja ${tableLabel}` : `Pramusaji menuju Meja ${tableLabel}`}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-3 hidden h-1.5 w-full overflow-hidden rounded-full bg-[#edf1fb] sm:block">
          <div
            className={`h-full rounded-full transition-all duration-700 ${isCancelled ? 'bg-rose-400' : 'bg-[#003d9b]'} ${progressWidth}`}
          />
        </div>
      </section>

      {/* Auto-return notice for served orders */}
      {isServed && (
        <div className="flex flex-col gap-3 rounded-2xl border border-[#c9dbfa] bg-[#eef5ff] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#003d9b] text-white" aria-hidden="true">
              <span className="material-symbols-outlined text-[20px]">
                {keepOpen ? 'receipt_long' : 'timer'}
              </span>
            </span>
            <div>
              <p className="text-[12.5px] font-bold text-[#071747]">
                {keepOpen ? 'Struk tetap terbuka' : `Kembali ke menu dalam ${secondsLeft} dtk`}
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-[#5b6578]">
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
              className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#003d9b] bg-white px-4 text-[11.5px] font-bold text-[#003d9b] transition-colors hover:bg-[#f3f7ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-2"
            >
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                pause_circle
              </span>
              <span>Tetap di sini</span>
            </button>
          )}
        </div>
      )}

      {/* Order detail */}
      <section className="rounded-2xl border border-[#dbe5fb] bg-white p-4 shadow-[0_4px_16px_rgba(7,23,71,0.04)]">
        <div className="mb-3 flex flex-col gap-2 rounded-xl border border-[#e1e9fa] bg-[#f7f9ff] p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#7b8499]">
              Kode transaksi
            </span>
            <span className="block truncate font-mono text-[15px] font-extrabold tracking-tight text-[#003d9b]">
              {order.orderId}
            </span>
          </div>
          <div className="sm:text-right">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#7b8499]">
              Waktu pesan
            </span>
            <span className="text-[12px] font-semibold text-[#071747]">{formatDateTime(order.createdAt)}</span>
          </div>
        </div>

        {/* Metadata */}
        <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="rounded-xl border border-[#e9eefb] bg-[#fafbff] p-2.5">
            <span className="block text-[10.5px] text-[#7b8499]">Lokasi meja</span>
            <span className="mt-0.5 flex items-center gap-1 text-[12.5px] font-bold text-[#071747]">
              <span className="material-symbols-outlined text-[16px] text-[#003d9b]" aria-hidden="true">
                pin_drop
              </span>
              Outlet Utama · Meja {tableLabel}
            </span>
          </div>
          <div className="rounded-xl border border-[#e9eefb] bg-[#fafbff] p-2.5">
            <span className="block text-[10.5px] text-[#7b8499]">Metode pembayaran</span>
            <span className="mt-0.5 flex items-center gap-1 text-[12.5px] font-bold text-emerald-700">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {order.paymentMethod === 'qris' ? 'qr_code_2' : 'payments'}
              </span>
              {order.paymentMethod === 'qris' ? 'QRIS (verifikasi manual)' : 'Pembayaran di kasir'}
            </span>
          </div>
        </div>

        {/* Items */}
        <div className="mb-3 flex flex-col gap-2">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-[#7b8499]">
            Rincian menu
          </span>
          {order.items.map((ci) => (
            <div
              key={ci.cartItemId}
              className="flex items-center justify-between gap-3 rounded-xl border border-[#e9eefb] bg-white p-2"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <MenuThumb
                  name={ci.item.name}
                  category={ci.item.category}
                  image={ci.item.image}
                  className="h-10 w-10 shrink-0 rounded-lg"
                />
                <div className="min-w-0">
                  <h3 className="truncate text-[12.5px] font-bold text-[#071747]">{ci.item.name}</h3>
                  <p className="truncate text-[11px] text-[#6b7488]">
                    {ci.quantity} porsi
                    {modifierSummary(ci.modifier) ? ` · ${modifierSummary(ci.modifier)}` : ''}
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-[11.5px] font-bold text-[#003d9b]">
                {formatRupiah(ci.unitPrice * ci.quantity)}
              </span>
            </div>
          ))}
        </div>

        {order.kitchenNotes && (
          <div className="mb-3 flex items-start gap-2 rounded-xl border border-[#dbe5fb] bg-[#f1f5ff] p-3">
            <span className="material-symbols-outlined mt-0.5 shrink-0 text-[17px] text-[#bb0016]" aria-hidden="true">
              edit_note
            </span>
            <div className="min-w-0">
              <span className="block text-[10px] font-bold uppercase tracking-wide text-[#bb0016]">
                Catatan khusus
              </span>
              <p className="text-[12px] font-medium leading-relaxed text-[#434654]">{order.kitchenNotes}</p>
            </div>
          </div>
        )}

        {/* Cost breakdown */}
        <div className="border-t border-[#edf1fb] pt-3">
          <div className="flex flex-col gap-1.5 text-[12px]">
            <div className="flex justify-between text-[#5b6578]">
              <span>Subtotal item</span>
              <span>{formatRupiah(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#5b6578]">
              <span>Biaya layanan meja</span>
              <span className="font-bold text-[#003d9b]">Gratis</span>
            </div>
          </div>
          <div className="mt-2.5 flex items-center justify-between border-t border-[#edf1fb] pt-2.5">
            <div className="flex flex-col">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#7b8499]">
                Total pembayaran
              </span>
              <span className={`text-[11px] font-semibold ${isPaidOrder ? 'text-emerald-600' : 'text-amber-600'}`}>
                {isPaidOrder ? 'Pembayaran terverifikasi' : 'Menunggu pembayaran/verifikasi'}
              </span>
            </div>
            <span className="font-display text-xl font-extrabold tracking-tight text-[#003d9b]">
              {formatRupiah(order.total)}
            </span>
          </div>
        </div>
      </section>

      {/* Upsell */}
      <a
        href="/menu"
        className="flex items-center gap-3 rounded-2xl border border-[#ffd0cc] bg-[#fff5f4] p-3.5 transition-colors hover:bg-[#fff0ee]"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#bb0016] text-white" aria-hidden="true">
          <span className="material-symbols-outlined text-[20px]">cookie</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[12.5px] font-bold text-[#410003]">Mau tambah camilan?</span>
          <span className="mt-0.5 block text-[11px] leading-relaxed text-[#93000f]">
            Kamu bisa memesan lagi dari Meja {tableLabel} kapan saja.
          </span>
        </span>
        <span className="material-symbols-outlined shrink-0 text-[20px] text-[#bb0016]" aria-hidden="true">
          chevron_right
        </span>
      </a>

      {/* Tips */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#e6ecfa] bg-white p-3.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#eef3ff] text-[#003d9b]" aria-hidden="true">
            <span className="material-symbols-outlined text-[18px]">wifi</span>
          </span>
          <div className="min-w-0">
            <h2 className="text-[12px] font-bold text-[#071747]">WiFi gratis</h2>
            <p className="mt-0.5 text-[11px] leading-relaxed text-[#6b7488]">
              SSID: <strong className="text-[#434654]">shiboss</strong> · Sandi:{' '}
              <strong className="text-[#434654]">susumurni</strong>
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-2xl border border-[#e6ecfa] bg-white p-3.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#fff0ee] text-[#bb0016]" aria-hidden="true">
            <span className="material-symbols-outlined text-[18px]">receipt_long</span>
          </span>
          <div className="min-w-0">
            <h2 className="text-[12px] font-bold text-[#071747]">Struk digital tersimpan</h2>
            <p className="mt-0.5 text-[11px] leading-relaxed text-[#6b7488]">
              Bukti bayar bisa dilihat kapan saja di halaman ini.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

function showPayNow(
  order: NonNullable<ReturnType<typeof useOrder>['activeOrder']>,
  isCancelled: boolean,
  isPaidOrder: boolean,
  isServed: boolean,
): boolean {
  if (isCancelled || isPaidOrder || isServed) return false;
  return order.paymentMethod === 'qris';
}
