import React from 'react';
import { useOrder } from '../context/OrderContext';
import { formatRupiah } from '../lib/format';
import { modifierSummary } from '../lib/menuOptions';
import { MenuThumb } from '../components/MenuThumb';

export const CartView: React.FC = () => {
  const {
    setCurrentView,
    tableLabel,
    cartItems,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    cartTotal,
    cartCount,
    kitchenNotes,
    setKitchenNotes,
    showToast,
  } = useOrder();

  const handleAppendNote = (snippet: string) => {
    if (kitchenNotes.trim().length > 0) {
      if (!kitchenNotes.includes(snippet)) {
        setKitchenNotes(`${kitchenNotes}, ${snippet}`);
        showToast(`Catatan ditambahkan: ${snippet}`);
      }
    } else {
      setKitchenNotes(snippet);
      showToast(`Catatan ditambahkan: ${snippet}`);
    }
  };

  const handleClearCartConfirm = () => {
    if (window.confirm('Yakin ingin mengosongkan seluruh isi keranjang meja ini?')) {
      clearCart();
    }
  };

  if (cartItems.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-col items-center justify-center px-4 py-16 text-center md:px-6">
        <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-[#e4e7ff] text-[#003d9b]">
          <span className="material-symbols-outlined text-[40px]">shopping_cart_off</span>
        </div>
        <h1 className="text-xl font-bold text-[#071747] md:text-2xl">Keranjangmu Masih Kosong</h1>
        <p className="mt-1 mb-6 max-w-md text-[13px] leading-relaxed text-[#434654] md:text-sm">
          Belum ada susu segar atau camilan gurih yang kamu pilih untuk Meja {tableLabel}. Yuk, intip menu racikan juara kami!
        </p>
        <button
          onClick={() => setCurrentView('menu')}
          className="inline-flex items-center gap-2 rounded-full bg-[#003d9b] px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#0052cc] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-2 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px]">local_cafe</span>
          <span>Lihat Menu Shi Boss Sekarang</span>
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 md:px-6">
      {/* Header Block */}
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#dae2ff] px-3 py-1 text-xs font-bold text-[#001848]">
            <span className="material-symbols-outlined text-[16px]">table_restaurant</span>
            <span>Meja {tableLabel} · Santap di Kedai</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#071747] md:text-4xl">
            Keranjang Pesanan
          </h1>
          <p className="max-w-2xl text-[13px] text-[#434654] md:text-sm">
            Periksa kembali pesananmu sebelum lanjut. Pesanan diracik setelah kamu konfirmasi dan diantar langsung ke meja.
          </p>
        </div>
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN: Cart Items & Custom Note (7 cols on lg) */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* Cart Items Container */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between pb-1">
              <div className="flex items-center gap-2">
                <span className="text-base font-bold text-[#071747]">Daftar Menu Santap</span>
                <span className="bg-[#dce1ff] text-[#003d9b] text-xs px-2 py-0.5 rounded-full font-bold">
                  {cartCount} Menu
                </span>
              </div>
              <button
                onClick={handleClearCartConfirm}
                className="text-[#bb0016] hover:text-[#e32128] text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">delete_sweep</span>
                Kosongkan Keranjang
              </button>
            </div>

            {/* List of Cart Items */}
            {cartItems.map((ci) => (
              <div
                key={ci.cartItemId}
                className="group relative flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#D0E2FF] bg-white p-4 shadow-sm transition-colors hover:border-[#c3c6d6] sm:flex-row sm:items-center"
              >
                <div className="flex w-full min-w-0 items-center gap-3 sm:w-auto">
                  <MenuThumb
                    name={ci.item.name}
                    category={ci.item.category}
                    image={ci.item.image}
                    className="h-20 w-20 shrink-0 rounded-xl sm:h-24 sm:w-24"
                  />

                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    {ci.item.badge && (
                      <span className="w-max rounded-full bg-[#ebedff] px-2 py-0.5 text-xs font-semibold text-[#003d9b]">
                        {ci.item.badge}
                      </span>
                    )}
                    <h2 className="truncate text-sm font-bold text-[#071747] md:text-base">
                      {ci.item.name}
                    </h2>
                    {modifierSummary(ci.modifier) && (
                      <p className="line-clamp-1 text-xs font-medium text-[#003d9b]">
                        {modifierSummary(ci.modifier)}
                      </p>
                    )}
                    {ci.notes && (
                      <p className="flex items-center gap-1 text-xs text-[#434654] line-clamp-1">
                        <span className="material-symbols-outlined text-[14px] text-[#003d9b]">
                          edit_note
                        </span>
                        {ci.notes}
                      </p>
                    )}
                    <span className="text-[13px] font-bold text-[#003d9b]">
                      {formatRupiah(ci.unitPrice)}
                    </span>
                  </div>
                </div>

                <div className="flex w-full items-center justify-between gap-4 border-t border-[#ebedff] pt-3 sm:w-auto sm:justify-end sm:border-t-0 sm:pt-0">
                  {/* Stepper */}
                  <div className="flex items-center rounded-full bg-[#f3f2ff] p-1">
                    <button
                      onClick={() => updateCartQuantity(ci.cartItemId, -1)}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#003d9b] transition-colors hover:bg-[#003d9b] hover:text-white active:scale-95 cursor-pointer"
                      aria-label={`Kurangi jumlah ${ci.item.name}`}
                    >
                      <span className="material-symbols-outlined text-[16px]">remove</span>
                    </button>
                    <span className="w-8 text-center text-sm font-bold text-[#071747]">{ci.quantity}</span>
                    <button
                      onClick={() => updateCartQuantity(ci.cartItemId, 1)}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#003d9b] transition-colors hover:bg-[#003d9b] hover:text-white active:scale-95 cursor-pointer"
                      aria-label={`Tambah jumlah ${ci.item.name}`}
                    >
                      <span className="material-symbols-outlined text-[16px]">add</span>
                    </button>
                  </div>

                  {/* Subtotal & Trash */}
                  <div className="flex items-center gap-3">
                    <span className="w-20 text-right text-sm font-extrabold text-[#071747]">
                      {formatRupiah(ci.unitPrice * ci.quantity)}
                    </span>
                    <button
                      onClick={() => removeFromCart(ci.cartItemId)}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#ffdad6]/60 text-[#bb0016] transition-colors hover:bg-[#bb0016] hover:text-white cursor-pointer"
                      title="Hapus menu"
                      aria-label={`Hapus ${ci.item.name}`}
                    >
                      <span className="material-symbols-outlined text-[16px]">delete</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Add More Items CTA Button */}
          <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-[#D0E2FF] bg-white p-4 shadow-sm sm:flex-row">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e4e7ff] text-[#003d9b]">
                <span className="material-symbols-outlined text-[20px]">add_circle</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-bold text-[#071747]">
                  Masih mau camilan gurih atau roti bakar?
                </span>
                <span className="text-xs text-[#434654]">
                  Tambahkan menu lain sebelum menyelesaikan pesanan.
                </span>
              </div>
            </div>
            <button
              onClick={() => setCurrentView('menu')}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#f3f2ff] px-4 py-2 text-xs font-bold text-[#003d9b] transition-colors hover:bg-[#e4e7ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">arrow_back</span>
              <span>Tambah Menu Lainnya</span>
            </button>
          </div>

          {/* Order Notes Card */}
          <div className="flex flex-col gap-2 rounded-2xl border border-[#D0E2FF] bg-white p-5 shadow-sm">
            <div className="flex items-center gap-1.5 text-[#071747]">
              <span className="material-symbols-outlined text-[20px] text-[#003d9b]">
                edit_note
              </span>
              <label htmlFor="order-notes" className="text-sm font-bold">
                Catatan Pesanan Khusus (Opsional)
              </label>
            </div>
            <p className="text-[13px] leading-relaxed text-[#434654]">
              Instruksi khusus kepada barista atau kru dapur untuk santap di Meja {tableLabel}.
            </p>
            <div className="relative">
              <textarea
                id="order-notes"
                value={kitchenNotes}
                onChange={(e) => setKitchenNotes(e.target.value)}
                maxLength={150}
                rows={3}
                placeholder="Contoh: Susu cokelat jangan terlalu manis, sajikan roti bakar bersamaan dengan susu."
                className="w-full resize-none rounded-xl border border-[#c3c6d6] bg-[#f3f2ff] p-3 text-[13px] text-[#071747] transition-colors placeholder:text-[#737685] focus:border-[#003d9b] focus:bg-white focus:outline-none md:text-sm"
              ></textarea>
              <span className="absolute bottom-2.5 right-3 text-xs text-[#737685]">
                {kitchenNotes.length}/150
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-xs text-[#737685]">Saran cepat:</span>
              <button
                type="button"
                onClick={() => handleAppendNote('Es batu dipisah')}
                className="rounded-full bg-[#ebedff] px-2.5 py-1 text-xs font-semibold text-[#003d9b] transition-colors hover:bg-[#dce1ff] cursor-pointer"
              >
                + Es batu dipisah
              </button>
              <button
                type="button"
                onClick={() => handleAppendNote('Sajikan bersamaan')}
                className="rounded-full bg-[#ebedff] px-2.5 py-1 text-xs font-semibold text-[#003d9b] transition-colors hover:bg-[#dce1ff] cursor-pointer"
              >
                + Sajikan bersamaan
              </button>
              <button
                type="button"
                onClick={() => handleAppendNote('Tanpa sedotan plastik')}
                className="rounded-full bg-[#ebedff] px-2.5 py-1 text-xs font-semibold text-[#003d9b] transition-colors hover:bg-[#dce1ff] cursor-pointer"
              >
                + Tanpa sedotan
              </button>
            </div>
          </div>


        </div>

        {/* RIGHT COLUMN: Sticky Order Summary Card (5 cols on lg) */}
        <div className="flex flex-col gap-4 lg:sticky lg:top-24 lg:col-span-5">
          <div className="relative overflow-hidden rounded-2xl border border-[#D0E2FF] bg-white p-6 shadow-sm">
            {/* Card Header */}
            <div className="flex items-center justify-between border-b border-[#ebedff] pb-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-base font-bold text-[#071747]">Ringkasan Pesanan</span>
                <div className="flex items-center gap-1 text-xs font-semibold text-[#003d9b]">
                  <span className="material-symbols-outlined text-[16px]">storefront</span>
                  <span>Outlet Utama · Meja {tableLabel}</span>
                </div>
              </div>
              <span className="rounded-full bg-[#003d9b] px-2.5 py-1 text-xs font-bold text-white">
                Dine-in
              </span>
            </div>

            {/* Calculation Rows */}
            <div className="space-y-2 pt-3 text-[13px] md:text-sm">
              <div className="flex items-center justify-between text-[#434654]">
                <span>Total Menu ({cartCount} item)</span>
                <span className="font-bold text-[#071747]">{formatRupiah(cartTotal)}</span>
              </div>
              <div className="flex items-center justify-between text-[#434654]">
                <span>Biaya Pelayanan Meja</span>
                <span className="text-xs font-bold uppercase text-[#003d9b]">
                  Gratis
                </span>
              </div>
            </div>

            <div className="my-3 h-px w-full bg-[#ebedff]"></div>

            {/* Grand Total Row */}
            <div className="mb-4 flex items-baseline justify-between">
              <div className="flex flex-col">
                <span className="text-base font-extrabold text-[#071747]">Total Pembayaran</span>
                <span className="text-xs text-[#434654]">Sesuai harga menu</span>
              </div>
              <div className="flex flex-col items-end">
                <span className="text-2xl font-extrabold tracking-tight text-[#003d9b]">
                  {formatRupiah(cartTotal)}
                </span>
              </div>
            </div>

            {/* Primary CTA Button */}
            <button
              onClick={() => setCurrentView('checkout')}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#003d9b] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#0052cc] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-2 cursor-pointer md:text-base"
            >
              <span>Lanjut ke Checkout</span>
              <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
            </button>

            {/* Payment Reassurance */}
            <div className="mt-4 flex flex-col items-center gap-2 border-t border-[#ebedff] pt-3 text-center">
              <div className="flex items-center justify-center gap-2 text-xs text-[#434654]">
                <span className="rounded-full bg-[#ebedff] px-2.5 py-0.5 font-bold text-[#003d9b]">QRIS</span>
                <span aria-hidden="true">•</span>
                <span className="rounded-full bg-[#ebedff] px-2.5 py-0.5 font-bold text-[#071747]">E-Wallet</span>
                <span aria-hidden="true">•</span>
                <span className="rounded-full bg-[#ebedff] px-2.5 py-0.5 font-bold text-[#071747]">Tunai</span>
              </div>
              <p className="text-xs leading-relaxed text-[#737685]">
                Bayar lewat ponsel atau tunai saat pesanan diantar ke meja.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
