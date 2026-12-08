import React, { useEffect, useRef, useState } from 'react';
import { useOrder } from '../context/OrderContext';
import { formatRupiah, formatDateTime } from '../lib/format';
import { modifierSummary } from '../lib/menuOptions';
import { MenuThumb } from '../components/MenuThumb';

const AUTO_RETURN_SECONDS = 20;

export const OrderStatusView: React.FC = () => {
  const { setCurrentView, tableLabel, activeOrder, finishOrder } = useOrder();
  const [secondsLeft, setSecondsLeft] = useState(AUTO_RETURN_SECONDS);
  const [keepOpen, setKeepOpen] = useState(false);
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
      <section className="mx-auto my-12 max-w-xl rounded-2xl border border-[#D0E2FF] bg-white p-8 text-center">
        <h1 className="text-xl font-bold text-[#071747]">Belum ada pesanan aktif</h1>
        <p className="mt-2 text-sm text-[#434654]">
          Sesi pesanan sebelumnya sudah ditutup. Silakan buat pesanan baru dari menu.
        </p>
        <a
          href="/menu"
          className="mt-5 inline-flex rounded-full bg-[#003d9b] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#0052cc]"
        >
          Mulai Pesan
        </a>
      </section>
    );
  }

  const order = activeOrder;
  const isCancelled = order.status === 'dibatalkan';
  const isServed = order.status === 'selesai';
  const isPreparing = order.status === 'diracik' || order.status === 'dikonfirmasi';
  // 0 = dibatalkan, 1 = baru diterima, 2 = sedang diracik, 3 = sudah diantar.
  const statusStep = isCancelled ? 0 : isServed ? 3 : isPreparing ? 2 : 1;
  const progressWidth = statusStep === 0 ? 'w-0' : statusStep === 1 ? 'w-1/3' : statusStep === 2 ? 'w-2/3' : 'w-full';
  const statusHeadline = isCancelled
    ? 'Pesanan dibatalkan'
    : isServed
      ? 'Pesanan sudah diantar'
      : isPreparing
        ? 'Pesanan sedang diracik'
        : 'Pesanan diterima';

  return (
    <div className="flex w-full flex-col">
      <div className="relative w-full overflow-hidden pb-12">
        <div className="mx-auto flex w-full max-w-3xl flex-col items-center px-4 pt-4 sm:pt-6 md:px-6">
          {/* Status + table banner */}
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#dce1ff] bg-[#f3f2ff] px-4 py-1.5">
            <span
              aria-hidden="true"
              className={`h-2.5 w-2.5 rounded-full ${
                isServed ? 'bg-emerald-500' : isCancelled ? 'bg-rose-500' : 'bg-amber-500'
              }`}
            ></span>
            <span className="text-xs font-bold uppercase tracking-wider text-[#003d9b]">
              {statusHeadline} · Meja {tableLabel}
            </span>
          </div>

          {/* Main status card */}
          <div className="relative flex w-full flex-col items-center overflow-hidden rounded-2xl border border-[#D0E2FF] bg-white p-5 text-center shadow-sm sm:p-8">
            {/* Status icon */}
            <div className="relative mb-4 mt-2 flex items-center justify-center">
              <svg className="h-24 w-24 text-[#e4e7ff] sm:h-32 sm:w-32" fill="currentColor" viewBox="0 0 200 200">
                <path
                  d="M42.7,-62.9C54.9,-54.6,64.1,-42.7,69.5,-29.4C74.9,-16.1,76.5,-1.3,73.4,12.7C70.3,26.7,62.5,39.9,51.8,49.8C41.1,59.8,27.5,66.5,12.9,69.7C-1.8,72.9,-17.5,72.7,-31.6,66.8C-45.7,60.9,-58.2,49.3,-66.1,35.3C-74,21.3,-77.3,4.9,-74.6,-10.5C-71.9,-25.9,-63.2,-40.3,-51.2,-48.8C-39.2,-57.3,-23.9,-59.9,-9,-57.7C5.9,-55.6,30.5,-71.2,42.7,-62.9Z"
                  transform="translate(100 100)"
                ></path>
              </svg>

              <div className="absolute inset-0 flex items-center justify-center">
                <div className={`flex h-16 w-16 items-center justify-center rounded-full sm:h-20 sm:w-20 ${isCancelled ? 'bg-rose-500' : isServed ? 'bg-emerald-600' : 'bg-[#003d9b]'}`}>
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-inner sm:h-16 sm:w-16">
                    <span className={`material-symbols-outlined text-[28px] font-bold sm:text-[34px] ${isCancelled ? 'text-rose-500' : isServed ? 'text-emerald-600' : 'text-[#003d9b]'}`}>
                      {isCancelled ? 'close' : isServed ? 'check_circle' : isPreparing ? 'blender' : 'receipt_long'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Headlines */}
            <span className="mb-1 text-xs font-extrabold uppercase tracking-widest text-[#bb0016]">
              {isCancelled
                ? 'Pesanan dibatalkan'
                : order.paymentStatus === 'terverifikasi' || order.paymentStatus === 'tunai_lunas'
                  ? 'Pembayaran terkonfirmasi'
                  : 'Menunggu verifikasi pembayaran'}
            </span>
            <h1 className="mb-2 max-w-lg text-center text-2xl font-extrabold tracking-tight text-[#071747] md:text-3xl">
              {statusHeadline}
            </h1>
            <p className="mx-auto mb-6 max-w-lg text-[13px] leading-relaxed text-[#434654] md:text-sm">
              {isCancelled ? (
                <>Pesanan ini dibatalkan. {order.cancellationReason ?? 'Hubungi kasir untuk informasi lebih lanjut.'}</>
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
                        : ' Status pesanan diperbarui langsung oleh tim kedai.'}
                </>
              )}
            </p>

            {/* Estimated Serving Time */}
            <div className="mb-6 flex w-full flex-col items-center justify-between gap-3 rounded-2xl border border-[#dce1ff] bg-[#f3f2ff] p-4 sm:flex-row">
              <div className="flex items-center gap-3 text-left">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#dae2ff] text-[#003d9b]">
                  <span className="material-symbols-outlined text-[24px]">timer</span>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#434654]">
                    Estimasi waktu saji
                  </p>
                  <p className="text-sm font-bold text-[#003d9b] md:text-base">8–12 menit</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 rounded-full border border-[#dce1ff] bg-white px-3.5 py-1.5 text-[#071747]">
                <span className="material-symbols-outlined text-[18px] text-[#bb0016]">restaurant</span>
                <span className="text-xs font-bold">Dine-in · Meja {tableLabel}</span>
              </div>
            </div>

            {/* Status tracker */}
            <div className="mb-6 w-full rounded-2xl border border-[#D0E2FF] bg-[#faf8ff] p-4 text-left sm:p-5">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-sm font-bold text-[#071747]">Status pesanan</span>
                <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60"></span>
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-600"></span>
                  </span>
                  Diperbarui otomatis
                </span>
              </div>

              <div className="relative grid grid-cols-1 gap-4 sm:grid-cols-3">
                {/* Step 1 */}
                <div className="relative z-10 flex items-center gap-3 sm:flex-col sm:text-center">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${isCancelled ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-white'}`}>
                    <span className="material-symbols-outlined text-[20px]">{isCancelled ? 'close' : 'done'}</span>
                  </div>
                  <div>
                    <p className="text-[13px] font-bold text-[#071747]">{isCancelled ? 'Pesanan dibatalkan' : 'Diterima & terbayar'}</p>
                    <p className="text-xs leading-relaxed text-[#434654]">
                      {isCancelled
                        ? (order.cancellationReason ?? 'Hubungi kasir untuk informasi lebih lanjut.')
                        : order.paymentStatus === 'terverifikasi' || order.paymentStatus === 'tunai_lunas'
                          ? 'Pembayaran terkonfirmasi'
                          : order.paymentStatus === 'menunggu_tunai'
                            ? 'Tunai belum dibayar'
                            : 'Menunggu verifikasi pembayaran'}
                    </p>
                  </div>
                </div>

                {/* Step 2 */}
                <div className={`relative z-10 flex items-center gap-3 sm:flex-col sm:text-center ${statusStep >= 2 ? '' : 'opacity-60'}`}>
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${statusStep > 2 ? 'bg-emerald-500 text-white' : statusStep === 2 ? 'bg-[#0052cc] text-white ring-4 ring-[#dae2ff]' : 'bg-[#e4e7ff] text-[#434654]'}`}>
                    <span className="material-symbols-outlined text-[20px]">{statusStep > 2 ? 'done' : 'blender'}</span>
                  </div>
                  <div>
                    <p className={`text-[13px] font-bold ${statusStep === 2 ? 'text-[#0052cc]' : 'text-[#071747]'}`}>Sedang diracik</p>
                    <p className={`text-xs leading-relaxed ${statusStep === 2 ? 'font-semibold text-[#003d9b]' : 'text-[#434654]'}`}>
                      {isCancelled ? 'Tidak dilanjutkan' : statusStep > 2 ? 'Racikan selesai' : statusStep === 2 ? 'Barista sedang menyiapkan' : 'Menunggu konfirmasi kedai'}
                    </p>
                  </div>
                </div>

                {/* Step 3 */}
                <div className={`relative z-10 flex items-center gap-3 sm:flex-col sm:text-center ${statusStep >= 3 ? '' : 'opacity-60'}`}>
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${statusStep >= 3 ? 'bg-emerald-500 text-white' : 'bg-[#e4e7ff] text-[#434654]'}`}>
                    <span className="material-symbols-outlined text-[20px]">{statusStep >= 3 ? 'done' : 'table_restaurant'}</span>
                  </div>
                  <div>
                    <p className="text-[13px] font-bold text-[#071747]">Diantar ke meja</p>
                    <p className="text-xs leading-relaxed text-[#434654]">
                      {statusStep >= 3 ? `Sudah diantar ke Meja ${tableLabel}` : `Pramusaji menuju Meja ${tableLabel}`}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 hidden h-1.5 w-full overflow-hidden rounded-full bg-[#e4e7ff] sm:block">
                <div className={`h-full rounded-full transition-all duration-700 ${isCancelled ? 'bg-rose-400' : 'bg-[#0052cc]'} ${progressWidth}`}></div>
              </div>
            </div>

            {/* Order Detail Box */}
            <div className="mb-6 w-full rounded-2xl border border-[#D0E2FF] bg-white p-4 text-left shadow-sm sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-[#dce1ff] bg-[#f3f2ff] p-3">
                <div>
                  <span className="block text-xs font-bold uppercase tracking-wider text-[#434654]">
                    Kode transaksi
                  </span>
                  <span className="font-mono text-base font-extrabold tracking-tight text-[#003d9b]">
                    {order.orderId}
                  </span>
                </div>
                <div className="text-right">
                  <span className="block text-xs font-bold uppercase tracking-wider text-[#434654]">
                    Waktu pesan
                  </span>
                  <span className="text-[13px] font-semibold text-[#071747]">{formatDateTime(order.createdAt)}</span>
                </div>
              </div>

              {/* Metadata */}
              <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="rounded-xl border border-[#ebedff] bg-[#f3f2ff]/60 p-2.5">
                  <span className="block text-xs text-[#737685]">Lokasi meja</span>
                  <span className="mt-0.5 flex items-center gap-1 text-[13px] font-bold text-[#071747]">
                    <span className="material-symbols-outlined text-[16px] text-[#003d9b]">pin_drop</span>
                    Outlet Utama · Meja {tableLabel}
                  </span>
                </div>
                <div className="rounded-xl border border-[#ebedff] bg-[#f3f2ff]/60 p-2.5">
                  <span className="block text-xs text-[#737685]">Metode pembayaran</span>
                  <span className="mt-0.5 flex items-center gap-1 text-[13px] font-bold text-emerald-700">
                    <span className="material-symbols-outlined text-[16px]">qr_code_2</span>
                    {order.paymentMethod === 'cash' ? 'Tunai di kasir' : 'QRIS (verifikasi manual)'}
                  </span>
                </div>
              </div>

              {/* Items */}
              <div className="mb-3 space-y-2">
                <span className="block text-xs font-bold uppercase tracking-wider text-[#737685]">
                  Rincian menu
                </span>

                {(order.items.length > 0 ? order.items : []).map((ci) => (
                  <div
                    key={ci.cartItemId}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#ebedff] bg-[#faf8ff] p-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <MenuThumb
                        name={ci.item.name}
                        category={ci.item.category}
                        image={ci.item.image}
                        className="h-11 w-11 shrink-0 rounded-lg"
                      />
                      <div className="min-w-0">
                        <h4 className="truncate text-[13px] font-bold text-[#071747]">{ci.item.name}</h4>
                        <p className="truncate text-xs text-[#434654]">
                          {ci.quantity} porsi
                          {modifierSummary(ci.modifier) ? ` · ${modifierSummary(ci.modifier)}` : ''}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-xs font-bold text-[#003d9b]">
                      {formatRupiah(ci.unitPrice * ci.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Kitchen Note */}
              {order.kitchenNotes && (
                <div className="mb-3 flex items-start gap-2 rounded-xl border border-[#dce1ff] bg-[#ebedff] p-3 text-[#071747]">
                  <span className="material-symbols-outlined mt-0.5 shrink-0 text-[18px] text-[#bb0016]">edit_note</span>
                  <div className="text-left">
                    <span className="block text-xs font-bold uppercase text-[#bb0016]">
                      Catatan khusus
                    </span>
                    <p className="text-[13px] font-medium text-[#434654]">{order.kitchenNotes}</p>
                  </div>
                </div>
              )}

              {/* Total */}
              <div className="flex items-center justify-between border-t border-[#ebedff] pt-3">
                <div className="flex flex-col">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#737685]">
                    Total pembayaran
                  </span>
                  <span className={`text-xs font-semibold ${order.isPaid ? 'text-emerald-600' : 'text-amber-600'}`}>
                    {order.isPaid ? 'Pembayaran terverifikasi' : 'Menunggu pembayaran/verifikasi'}
                  </span>
                </div>
                <span className="text-xl font-extrabold text-[#003d9b]">
                  {formatRupiah(order.total)}
                </span>
              </div>
            </div>

            {/* Upsell */}
            <div className="mb-6 flex w-full items-center gap-3 rounded-2xl border border-[#ffb4ac] bg-[#ffdad6]/40 p-4 text-left">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#bb0016] text-white">
                <span className="material-symbols-outlined text-[20px]">cookie</span>
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-[#410003]">Mau tambah camilan?</p>
                <p className="mt-0.5 text-xs leading-relaxed text-[#93000f]">
                  Kamu bisa memesan lagi dari Meja {tableLabel} tanpa checkout ulang.
                </p>
              </div>
            </div>

            {/* Auto-return notice */}
            {isServed && (
              <div className="mb-5 flex w-full flex-col items-center gap-3 rounded-2xl border border-[#b9d5ff] bg-[#eef5ff] p-4 text-center sm:flex-row sm:justify-between sm:text-left">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#003d9b] text-white">
                    <span className="material-symbols-outlined text-[20px]">
                      {keepOpen ? 'receipt_long' : 'timer'}
                    </span>
                  </div>
                  <div>
                    <p className="text-[13px] font-bold text-[#071747]">
                      {keepOpen ? 'Struk tetap terbuka' : `Kembali ke menu dalam ${secondsLeft} dtk`}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#434654]">
                      {keepOpen
                        ? 'Kamu bisa pesan lagi kapan saja dari meja ini.'
                        : 'Pesananmu sudah diantar. Kami arahkan ke menu untuk pesanan berikutnya.'}
                    </p>
                  </div>
                </div>
                {!keepOpen && (
                  <button
                    onClick={() => setKeepOpen(true)}
                    type="button"
                    className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#003d9b] bg-white px-4 py-2 text-xs font-bold text-[#003d9b] transition-colors hover:bg-[#f3f2ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-2"
                  >
                    <span className="material-symbols-outlined text-[18px]">pause_circle</span>
                    <span>Tetap di sini</span>
                  </button>
                )}
              </div>
            )}

            {/* Actions */}
            <div className="flex w-full flex-col items-center justify-center gap-3 sm:flex-row">
              {isServed ? (
                <>
                  <button
                    onClick={startNewOrder}
                    className="inline-flex w-full flex-1 items-center justify-center gap-1.5 rounded-full bg-[#003d9b] px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#0052cc] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-2 sm:w-auto cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">add_shopping_cart</span>
                    <span>Pesan Lagi</span>
                  </button>
                  <button
                    onClick={() => setCurrentView('beranda')}
                    className="inline-flex w-full flex-1 items-center justify-center gap-1.5 rounded-full border-2 border-[#003d9b] bg-white px-6 py-3 text-sm font-bold text-[#003d9b] transition-colors hover:bg-[#f3f2ff] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] sm:w-auto cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">home</span>
                    <span>Kembali ke Beranda</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => setCurrentView('beranda')}
                    className="inline-flex w-full flex-1 items-center justify-center gap-1.5 rounded-full bg-[#003d9b] px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#0052cc] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-2 sm:w-auto cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">home</span>
                    <span>Kembali ke Beranda</span>
                  </button>
                  <button
                    onClick={() => setCurrentView('menu')}
                    className="inline-flex w-full flex-1 items-center justify-center gap-1.5 rounded-full border-2 border-[#003d9b] bg-white px-6 py-3 text-sm font-bold text-[#003d9b] transition-colors hover:bg-[#f3f2ff] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] sm:w-auto cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">menu_book</span>
                    <span>Lihat Menu Lagi</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Tips */}
          <div className="mt-6 grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex items-start gap-3 rounded-2xl border border-[#D0E2FF] bg-white p-4 shadow-sm">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#e4e7ff] text-[#003d9b]">
                <span className="material-symbols-outlined text-[18px]">wifi</span>
              </div>
              <div>
                <h2 className="text-[13px] font-bold text-[#071747]">WiFi gratis</h2>
                <p className="mt-0.5 text-xs leading-relaxed text-[#434654]">
                  SSID: <strong>ShiBoss_Guest</strong> · Sandi: <strong>sususegarjuara</strong>
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-[#D0E2FF] bg-white p-4 shadow-sm">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#ffdad6] text-[#bb0016]">
                <span className="material-symbols-outlined text-[18px]">receipt_long</span>
              </div>
              <div>
                <h2 className="text-[13px] font-bold text-[#071747]">Struk digital tersimpan</h2>
                <p className="mt-0.5 text-xs leading-relaxed text-[#434654]">
                  Bukti bayar bisa dilihat kapan saja di halaman ini.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
