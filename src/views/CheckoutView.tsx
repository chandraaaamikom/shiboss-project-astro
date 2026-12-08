import React, { useState } from 'react';
import { useOrder } from '../context/OrderContext';
import { formatRupiah } from '../lib/format';
import { modifierSummary } from '../lib/menuOptions';
import { MenuThumb } from '../components/MenuThumb';

export const CheckoutView: React.FC = () => {
  const {
    setCurrentView,
    tableNumber,
    setTableNumber,
    tableLabel,
    diningTables,
    tablesLoadStatus,
    customerName,
    setCustomerName,
    kitchenNotes,
    setKitchenNotes,
    cartItems,
    cartCount,
    cartTotal,
    paymentMethod,
    setPaymentMethod,
    placeOrder,
    showToast,
  } = useOrder();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [nameError, setNameError] = useState(false);

  const handleConfirmOrder = async () => {
    if (!tableNumber.trim()) {
      showToast('Pilih nomor meja Anda dari daftar meja yang tersedia.');
      return;
    }
    if (!customerName.trim()) {
      setNameError(true);
      showToast('Nama pemesan wajib diisi sebelum lanjut bayar.');
      document.getElementById('name-input')?.focus();
      return;
    }

    setIsSubmitting(true);
    await placeOrder(paymentMethod);
    setIsSubmitting(false);
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 md:px-6 py-8">
      {/* Breadcrumb & Header Flow */}
      <div className="flex flex-col gap-1 mb-6">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[#434654] text-xs font-semibold">
          <button
            onClick={() => setCurrentView('menu')}
            className="hover:text-[#003d9b] transition-colors cursor-pointer"
          >
            Menu
          </button>
          <span className="material-symbols-outlined text-[#737685] text-[14px]">chevron_right</span>
          <button
            onClick={() => setCurrentView('keranjang')}
            className="hover:text-[#003d9b] transition-colors cursor-pointer"
          >
            Keranjang
          </button>
          <span className="material-symbols-outlined text-[#737685] text-[14px]">chevron_right</span>
          <span className="text-[#003d9b] font-bold">Checkout</span>
        </nav>

        <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#bb0016]">
              Langkah Terakhir Sebelum Diracik
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#071747] md:text-4xl">
              Checkout Pesanan
            </h1>
          </div>
          <div className="flex items-center gap-2 rounded-full bg-[#e4e7ff] px-3.5 py-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" aria-hidden="true"></span>
            <span className="text-xs font-semibold text-[#071747]">Terminal Dine-In Aktif</span>
          </div>
        </div>
      </div>

      {/* Dine-in Context Banner */}
      <div className="mb-8 flex flex-col justify-between gap-4 rounded-2xl border border-[#D0E2FF] bg-[#f8f7ff] p-4 md:flex-row md:items-center md:p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#003d9b] text-white">
            <span className="material-symbols-outlined text-[26px]">table_restaurant</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[18px] text-[#bb0016]">location_on</span>
              <span className="text-base font-bold text-[#071747] md:text-lg">
                Santap di Kedai Shi Boss · Meja {tableLabel}
              </span>
            </div>
            <p className="text-[13px] text-[#434654]">
              Pesanan disiapkan segar dan diantar langsung oleh kru ke meja Anda, tanpa antre kasir.
            </p>
          </div>
        </div>
        <div className="inline-flex items-center gap-1.5 self-start rounded-full border border-[#dce1ff] bg-white px-3.5 py-1.5 text-xs font-bold text-[#071747] sm:self-center">
          <span className="material-symbols-outlined text-[18px] text-[#003d9b]">bolt</span>
          <span>Estimasi antar 6–10 menit</span>
        </div>
      </div>

      {/* Main 2-Column Responsive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Forms & Interactive Payment Selection (7 cols on lg) */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* SECTION A: Table & Customer Identity */}
          <section className="flex flex-col gap-4 rounded-2xl border border-[#D0E2FF] bg-white p-5 shadow-sm md:p-6">
            <div className="flex items-center justify-between border-b border-[#ebedff] pb-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[22px] text-[#003d9b]">badge</span>
                <h2 className="text-base font-bold text-[#071747] md:text-lg">
                  Informasi Pemesan &amp; Meja
                </h2>
              </div>
              <span className="rounded-full bg-[#dae2ff] px-2.5 py-0.5 text-xs font-bold uppercase text-[#001848]">
                Wajib
              </span>
            </div>

            <div className="flex flex-col gap-4">
              {/* Table picker: active rows from dining_tables, shown as chips for one-tap selection */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-semibold text-[#071747]">Nomor Meja</span>
                  {tableNumber ? (
                    <span className="flex items-center gap-0.5 text-xs font-bold text-emerald-700">
                      <span className="material-symbols-outlined text-[14px]">verified</span> Meja aktif
                    </span>
                  ) : (
                    <span className="text-xs font-bold text-[#bb0016]">Wajib dipilih</span>
                  )}
                </div>

                {tablesLoadStatus === 'ready' && diningTables.length > 0 ? (
                  <div
                    role="radiogroup"
                    aria-label="Pilih nomor meja"
                    className="grid grid-cols-5 gap-2 sm:grid-cols-6 md:grid-cols-8"
                  >
                    {diningTables.map((table) => {
                      const isSelected = table.number === tableNumber;
                      return (
                        <button
                          key={table.id}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          onClick={() => setTableNumber(table.number)}
                          className={`flex h-11 items-center justify-center rounded-xl border text-sm font-bold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-2 cursor-pointer ${
                            isSelected
                              ? 'border-[#003d9b] bg-[#003d9b] text-white shadow-sm'
                              : 'border-[#c3c6d6] bg-[#f3f2ff] text-[#003d9b] hover:border-[#003d9b] hover:bg-white'
                          }`}
                        >
                          {table.number}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div
                    role={tablesLoadStatus === 'loading' ? 'status' : 'alert'}
                    className="rounded-xl border border-dashed border-[#c3c6d6] bg-[#faf8ff] px-4 py-3 text-[13px] text-[#434654]"
                  >
                    {tablesLoadStatus === 'loading' && 'Memuat daftar meja…'}
                    {tablesLoadStatus === 'error' && 'Daftar meja gagal dimuat. Muat ulang halaman lalu pilih meja sesuai stiker di meja Anda.'}
                    {tablesLoadStatus === 'ready' && 'Belum ada meja aktif di database. Hubungi kru kedai.'}
                  </div>
                )}

                <p className="text-xs leading-relaxed text-[#737685]">
                  Pilih sesuai nomor pada stiker di meja Anda. Daftar meja mengikuti data meja aktif di kedai.
                </p>
              </div>

              {/* Customer Nickname Input (required) */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="name-input"
                  className="flex items-center justify-between text-[13px] font-semibold text-[#071747]"
                >
                  <span>
                    Nama Pemesan
                    <span aria-hidden="true" className="ml-0.5 text-[#bb0016]">*</span>
                  </span>
                  <span className="text-xs font-bold text-[#bb0016]">Wajib</span>
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-3 material-symbols-outlined text-[18px] text-[#737685]">
                    person_outline
                  </span>
                  <input
                    id="name-input"
                    type="text"
                    required
                    aria-required="true"
                    aria-invalid={nameError && !customerName.trim()}
                    value={customerName}
                    maxLength={40}
                    onChange={(e) => {
                      setCustomerName(e.target.value);
                      if (nameError && e.target.value.trim()) setNameError(false);
                    }}
                    placeholder="cth: Dimas / Kak Tari"
                    className={`w-full rounded-xl border bg-[#f3f2ff] py-2.5 pl-9 pr-3 text-[13px] text-[#071747] transition-colors placeholder:text-[#737685] focus:bg-white focus:outline-none md:text-sm ${
                      nameError && !customerName.trim()
                        ? 'border-[#bb0016] focus:border-[#bb0016]'
                        : 'border-[#c3c6d6] focus:border-[#003d9b]'
                    }`}
                  />
                </div>
                {nameError && !customerName.trim() ? (
                  <p role="alert" className="flex items-center gap-1 text-xs font-semibold text-[#bb0016]">
                    <span className="material-symbols-outlined text-[14px]">error</span>
                    Nama pemesan wajib diisi.
                  </p>
                ) : (
                  <p className="text-xs text-[#737685]">
                    Memudahkan barista menyapa saat hidangan tiba.
                  </p>
                )}
              </div>
            </div>

            {/* Kitchen & Serving Note */}
            <div className="flex flex-col gap-1.5 pt-1">
              <label
                htmlFor="kitchen-notes"
                className="flex items-center justify-between text-[13px] font-semibold text-[#071747]"
              >
                <span className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-[#003d9b]">edit_note</span>
                  <span>Catatan Khusus Meja / Dapur</span>
                </span>
                <span className="text-xs text-[#737685]">Opsional</span>
              </label>
              <textarea
                id="kitchen-notes"
                rows={2}
                value={kitchenNotes}
                onChange={(e) => setKitchenNotes(e.target.value)}
                placeholder="cth: Susu dingin disajikan dahulu ya Mas, es batu dipisah."
                className="w-full resize-none rounded-xl border border-[#c3c6d6] bg-[#f3f2ff] p-3 text-[13px] text-[#071747] transition-colors placeholder:text-[#737685] focus:border-[#003d9b] focus:bg-white focus:outline-none md:text-sm"
              ></textarea>
            </div>
          </section>

          {/* SECTION B: In-Store Payment Methods */}
          <section className="flex flex-col gap-4 rounded-2xl border border-[#D0E2FF] bg-white p-5 shadow-sm md:p-6">
            <div className="flex items-center justify-between border-b border-[#ebedff] pb-3">
              <h2 className="flex items-center gap-2 text-base font-bold text-[#071747] md:text-lg">
                <span className="material-symbols-outlined text-[22px] text-[#003d9b]">payments</span>
                <span>Metode Pembayaran</span>
              </h2>
              <span className="text-xs font-bold text-[#003d9b]">100% AMAN</span>
            </div>
            <p className="-mt-2 text-[13px] text-[#434654]">
              Pilih cara pembayaran yang paling nyaman untuk Anda:
            </p>

            <div className="flex flex-col gap-3">
              {/* QRIS Instant Pay */}
              <label
                onClick={() => setPaymentMethod('qris')}
                className={`relative block cursor-pointer rounded-2xl border p-4 transition-colors ${
                  paymentMethod === 'qris'
                    ? 'border-[#0052cc] bg-[#ebedff] shadow-sm'
                    : 'border-[#dce1ff] bg-[#faf8ff] hover:bg-[#f3f2ff]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0052cc] text-xs font-black text-white">
                      QRIS
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[#071747]">
                          QRIS Instant (Semua Bank &amp; E-Wallet)
                        </span>
                        <span className="rounded-full bg-[#ffdad6] px-2 py-0.5 text-xs font-bold text-[#bb0016]">
                          TERCEPAT
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#434654]">
                        BCA, GoPay, OVO, Dana, ShopeePay, LinkAja, Livin', BRImo
                      </p>
                    </div>
                  </div>
                  <div
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                      paymentMethod === 'qris'
                        ? 'bg-[#003d9b] text-white'
                        : 'border border-[#c3c6d6] text-transparent'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]">check</span>
                  </div>
                </div>

                <p className="mt-3 rounded-xl border border-[#dce1ff] bg-white/80 p-2.5 text-[13px] leading-relaxed text-[#434654]">
                  Scan kode QR di halaman pembayaran, lalu unggah bukti transfer. Kasir memverifikasi manual sebelum pesanan diracik.
                </p>

                {/* Payment brand chips */}
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded border border-[#dce1ff] bg-white px-2 py-0.5 font-mono font-bold text-[#071747]">
                    QRIS
                  </span>
                  <span className="rounded border border-[#dce1ff] bg-white px-2 py-0.5 font-bold text-[#00A03C]">
                    GOPAY
                  </span>
                  <span className="rounded border border-[#dce1ff] bg-white px-2 py-0.5 font-bold text-[#4D2877]">
                    OVO
                  </span>
                  <span className="rounded border border-[#dce1ff] bg-white px-2 py-0.5 font-bold text-[#118EEA]">
                    DANA
                  </span>
                  <span className="rounded border border-[#dce1ff] bg-white px-2 py-0.5 font-bold text-[#EE4D2D]">
                    SHOPEEPAY
                  </span>
                </div>
              </label>
            </div>
          </section>

          {/* Navigation & Action Triggers */}
          <div className="flex flex-col-reverse items-center justify-between gap-3 pt-2 sm:flex-row">
            <button
              onClick={() => setCurrentView('keranjang')}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[#D0E2FF] bg-white px-6 py-3 text-[13px] font-bold text-[#003d9b] shadow-sm transition-colors hover:bg-[#f3f2ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] sm:w-auto md:text-sm cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">arrow_back</span>
              <span>Kembali ke Keranjang</span>
            </button>

            <button
              onClick={handleConfirmOrder}
              disabled={isSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#003d9b] px-8 py-3.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#0052cc] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-2 disabled:opacity-70 sm:w-auto cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <span className="material-symbols-outlined animate-spin text-[18px]">
                    progress_activity
                  </span>
                  <span>Menyiapkan Meja {tableLabel}…</span>
                </>
              ) : (
                <>
                  <span>Lanjut Bayar via QRIS</span>
                  <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs">
                    {formatRupiah(cartTotal)}
                  </span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Column: Sticky Dine-In Order Summary (5 cols on lg) */}
        <div className="sticky top-24 flex flex-col gap-4 lg:col-span-5">
          <div className="relative flex flex-col gap-4 overflow-hidden rounded-2xl border border-[#D0E2FF] bg-white p-5 shadow-sm md:p-6">
            {/* Header & Dine-In Badge */}
            <div className="flex items-start justify-between border-b border-[#ebedff] pb-3">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[20px] text-[#003d9b]">
                    receipt_long
                  </span>
                  <h2 className="text-base font-bold text-[#071747]">Ringkasan Pesanan</h2>
                </div>
                <span className="text-xs text-[#737685]">{cartCount} menu dipilih</span>
              </div>
              <div className="rounded-full bg-[#e4e7ff] px-3 py-1 text-right">
                <span className="block text-xs font-bold text-[#003d9b]">Meja {tableLabel}</span>
                <span className="text-xs font-medium text-[#434654]">Dine-in</span>
              </div>
            </div>

            {/* Items Review List */}
            <div className="flex max-h-60 flex-col gap-3 divide-y divide-[#ebedff] overflow-y-auto pr-1">
              {cartItems.map((ci) => (
                <div key={ci.cartItemId} className="flex items-center justify-between gap-3 pt-2 first:pt-0">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <MenuThumb
                      name={ci.item.name}
                      category={ci.item.category}
                      image={ci.item.image}
                      className="h-12 w-12 shrink-0 rounded-lg"
                    />
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate text-[13px] font-bold text-[#071747]">{ci.item.name}</span>
                      <span className="text-xs text-[#434654]">
                        {modifierSummary(ci.modifier) ? `${modifierSummary(ci.modifier)} · ` : ''}
                        {ci.quantity}x
                      </span>
                    </div>
                  </div>
                  <span className="shrink-0 text-[13px] font-bold text-[#003d9b]">
                    {formatRupiah(ci.unitPrice * ci.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {/* Financial Breakdown */}
            <div className="flex flex-col gap-1.5 pt-1 text-[13px]">
              <div className="flex justify-between text-[#434654]">
                <span>Total Menu ({cartCount} item)</span>
                <span className="font-semibold text-[#071747]">{formatRupiah(cartTotal)}</span>
              </div>
              <div className="flex justify-between text-[#434654]">
                <span>Biaya Layanan Meja</span>
                <span className="font-bold text-[#003d9b]">GRATIS</span>
              </div>

              {/* Final Total */}
              <div className="-mx-5 mt-2 flex items-baseline justify-between border-t border-[#ebedff] bg-[#f3f2ff] px-5 py-3 md:-mx-6 md:px-6">
                <div>
                  <span className="block text-xs font-bold uppercase tracking-wider text-[#737685]">
                    Total Pembayaran
                  </span>
                  <span className="text-xs text-[#434654]">Sesuai harga menu</span>
                </div>
                <span className="text-2xl font-extrabold leading-none text-[#003d9b]">
                  {formatRupiah(cartTotal)}
                </span>
              </div>
            </div>

            {/* Reassurance Banner */}
            <div className="flex items-start gap-2 pt-1 text-[13px] text-[#434654]">
              <span className="material-symbols-outlined mt-0.5 shrink-0 text-[18px] text-[#003d9b]">
                verified_user
              </span>
              <span>
                Pesanan diteruskan ke barista dan dapur setelah pembayaran diverifikasi kasir.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
