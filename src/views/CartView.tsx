import React, { useState } from 'react';
import { useOrder } from '../context/OrderContext';
import { formatRupiah } from '../lib/format';
import { modifierSummary } from '../lib/menuOptions';
import { MenuThumb } from '../components/MenuThumb';

export const CartView: React.FC = () => {
  const {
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
    updateCartQuantity,
    removeFromCart,
    clearCart,
    setPaymentMethod,
    placeOrder,
    showToast,
  } = useOrder();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [nameError, setNameError] = useState(false);
  const [showTablePicker, setShowTablePicker] = useState(() => !tableNumber);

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

  const focusFirstTable = () => {
    window.requestAnimationFrame(() => {
      document.querySelector<HTMLButtonElement>('#table-picker-panel [role="radio"]')?.focus();
    });
  };

  const handleTableToggle = () => {
    // Before a table is chosen the grid stays available so the guest can pick
    // right away; "Pilih Meja" focuses it instead of hiding it. Once a table is
    // chosen the same button becomes "Tutup" to collapse the picker.
    if (!tableNumber) {
      setShowTablePicker(true);
      focusFirstTable();
      return;
    }
    setShowTablePicker((open) => !open);
  };

  const handleSelectTable = (number: string) => {
    setTableNumber(number);
    // Keep the picker open after choosing so the confirmed number is visible
    // and the header button turns into "Tutup".
    setShowTablePicker(true);
  };

  const handleConfirmOrder = async () => {
    if (!tableNumber.trim()) {
      setShowTablePicker(true);
      showToast('Pilih nomor meja Anda dari daftar meja yang tersedia.');
      focusFirstTable();
      return;
    }
    if (!customerName.trim()) {
      setNameError(true);
      showToast('Nama pemesan wajib diisi sebelum lanjut bayar.');
      document.getElementById('name-input')?.focus();
      return;
    }

    setIsSubmitting(true);
    setPaymentMethod('qris');
    await placeOrder('qris');
    setIsSubmitting(false);
  };

  if (cartItems.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-col items-center justify-center px-4 py-14 text-center lg:py-20">
        <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-[26px] bg-[#eef3ff] text-[#003d9b]">
          <span className="material-symbols-outlined text-[40px]" aria-hidden="true">
            shopping_bag
          </span>
        </div>
        <h1 className="font-display text-xl font-extrabold tracking-tight text-[#071747] md:text-2xl">
          Keranjangmu Masih Kosong
        </h1>
        <p className="mt-1.5 mb-6 max-w-sm text-[13px] leading-relaxed text-[#6b7488]">
          Belum ada susu segar atau camilan gurih yang kamu pilih. Yuk, intip menu racikan juara Shi Boss!
        </p>
        <a
          href="/menu"
          className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#003d9b] px-6 text-sm font-bold text-white shadow-[0_10px_24px_rgba(0,61,155,0.24)] transition-colors hover:bg-[#0052cc] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-2"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            restaurant_menu
          </span>
          <span>Lihat Menu Shi Boss</span>
        </a>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-6 pt-4 lg:px-6 lg:py-8">
      {/* Page heading */}
      <div className="mb-4 flex flex-col gap-1 lg:mb-6">
        <span className="text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-[#bb0016]">
          Satu langkah lagi sebelum diracik
        </span>
        <h1 className="font-display text-[26px] font-extrabold leading-tight tracking-tight text-[#071747] lg:text-4xl">
          Keranjang
        </h1>
        <p className="max-w-xl text-[12.5px] leading-relaxed text-[#6b7488] lg:text-sm">
          Periksa pesananmu, isi nama pemesan, lalu lanjut bayar dengan QRIS atau e-wallet.
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12 lg:gap-8">
        {/* LEFT: table, items, customer form */}
        <div className="flex flex-col gap-4 lg:col-span-7 lg:gap-5">
          {/* Table card */}
          <section
            aria-label="Nomor meja"
            className="rounded-2xl border border-[#dbe5fb] bg-white p-3.5 shadow-[0_4px_16px_rgba(7,23,71,0.04)] lg:p-4"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                    tableNumber ? 'bg-[#003d9b] text-white' : 'bg-[#fff0ee] text-[#bb0016]'
                  }`}
                  aria-hidden="true"
                >
                  <span className="material-symbols-outlined text-[22px]">table_restaurant</span>
                </span>
                <div className="min-w-0">
                  <span className="block text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#7b8499]">
                    Meja Kamu
                  </span>
                  <span className="block text-[14px] font-extrabold leading-snug text-[#071747]">
                    {tableNumber ? (
                      <>
                        Meja {tableLabel} · <span className="whitespace-nowrap">Dine In</span>
                      </>
                    ) : (
                      'Pilih nomor meja'
                    )}
                  </span>
                  <span className="block text-[11px] leading-snug text-[#7b8499]">
                    {tableNumber
                      ? 'Pramusaji antar langsung ke meja'
                      : 'Wajib dipilih sesuai stiker meja'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleTableToggle}
                aria-expanded={showTablePicker}
                aria-controls="table-picker-panel"
                className={`inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full border px-2.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-1 min-[360px]:px-3.5 ${
                  tableNumber
                    ? 'border-[#cfddf7] bg-white text-[#003d9b] hover:bg-[#f1f5ff]'
                    : 'border-transparent bg-[#003d9b] text-white shadow-sm hover:bg-[#0052cc]'
                }`}
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  {!tableNumber ? 'touch_app' : showTablePicker ? 'expand_less' : 'edit'}
                </span>
                <span>{!tableNumber ? 'Pilih Meja' : showTablePicker ? 'Tutup' : 'Ubah'}</span>
              </button>
            </div>

            {showTablePicker && (
              <div id="table-picker-panel" className="mt-3 border-t border-[#edf1fb] pt-3">
                {tablesLoadStatus === 'ready' && diningTables.length > 0 ? (
                  <div
                    role="radiogroup"
                    aria-label="Pilih nomor meja"
                    className="grid grid-cols-5 gap-2 sm:grid-cols-8"
                  >
                    {diningTables.map((table) => {
                      const isSelected = table.number === tableNumber;
                      return (
                        <button
                          key={table.id}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          onClick={() => handleSelectTable(table.number)}
                          className={`flex h-11 cursor-pointer items-center justify-center rounded-xl border text-sm font-bold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-1 ${
                            isSelected
                              ? 'border-[#003d9b] bg-[#003d9b] text-white shadow-sm'
                              : 'border-[#d6e1f6] bg-[#f7f9ff] text-[#003d9b] hover:border-[#003d9b] hover:bg-white'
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
                    className="rounded-xl border border-dashed border-[#cfd9ee] bg-[#f8faff] px-4 py-3 text-[12.5px] text-[#5b6578]"
                  >
                    {tablesLoadStatus === 'loading' && 'Memuat daftar meja…'}
                    {tablesLoadStatus === 'error' &&
                      'Daftar meja gagal dimuat. Muat ulang halaman lalu pilih meja sesuai stiker di meja Anda.'}
                    {tablesLoadStatus === 'unavailable' &&
                      'Daftar meja belum tersedia. Hubungi kru kedai untuk bantuan.'}
                    {tablesLoadStatus === 'ready' && 'Belum ada meja aktif di database. Hubungi kru kedai.'}
                  </div>
                )}
                <p className="mt-2 text-[11px] leading-relaxed text-[#7b8499]">
                  Pilih sesuai nomor pada stiker di meja Anda. Daftar meja mengikuti data meja aktif di kedai.
                </p>
              </div>
            )}
          </section>

          {/* Item list */}
          <section className="flex flex-col gap-2.5" aria-label="Daftar pesanan">
            <div className="flex items-center justify-between gap-3 px-0.5">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-[15.5px] font-extrabold tracking-tight text-[#071747]">
                  Daftar Pesanan
                </h2>
                <span className="rounded-full bg-[#eef3ff] px-2.5 py-0.5 text-[11px] font-extrabold text-[#003d9b]">
                  {cartCount} item
                </span>
              </div>
              <button
                type="button"
                onClick={handleClearCartConfirm}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-1 text-[11.5px] font-bold text-[#bb0016] transition-colors hover:bg-[#fff0ee] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc]"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  delete_sweep
                </span>
                <span>Kosongkan</span>
              </button>
            </div>

            {cartItems.map((ci) => {
              const summary = modifierSummary(ci.modifier);
              const extraNote = ci.notes && ci.notes !== summary ? ci.notes : '';
              return (
                <article
                  key={ci.cartItemId}
                  className="flex items-start gap-3 rounded-2xl border border-[#e6ecfa] bg-white p-2.5 shadow-[0_2px_10px_rgba(7,23,71,0.035)]"
                >
                  <MenuThumb
                    name={ci.item.name}
                    category={ci.item.category}
                    image={ci.item.image}
                    className="h-[68px] w-[68px] shrink-0 rounded-xl"
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        {ci.item.badge && (
                          <span className="mb-0.5 inline-flex rounded-full bg-[#fff0ee] px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-[#bb0016]">
                            {ci.item.badge}
                          </span>
                        )}
                        <h3 className="line-clamp-2 text-[13px] font-bold leading-snug text-[#071747]">
                          {ci.item.name}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(ci.cartItemId)}
                        aria-label={`Hapus ${ci.item.name}`}
                        title="Hapus menu"
                        className="-mr-0.5 -mt-0.5 flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#fff3f1] text-[#bb0016] transition-colors hover:bg-[#bb0016] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc]"
                      >
                        <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                          delete
                        </span>
                      </button>
                    </div>

                    {summary && (
                      <p className="line-clamp-2 text-[11px] font-medium leading-relaxed text-[#003d9b]">
                        {summary}
                      </p>
                    )}
                    {extraNote && (
                      <p className="line-clamp-1 text-[11px] text-[#6b7488]">Catatan: {extraNote}</p>
                    )}

                    <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
                      <span className="text-[13px] font-extrabold text-[#003d9b]">
                        {formatRupiah(ci.unitPrice)}
                      </span>
                      <div className="flex items-center gap-0.5 rounded-full bg-[#f1f4ff] p-1">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(ci.cartItemId, -1)}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white text-[#003d9b] shadow-sm transition-colors hover:bg-[#003d9b] hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc]"
                          aria-label={`Kurangi jumlah ${ci.item.name}`}
                        >
                          <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                            remove
                          </span>
                        </button>
                        <span className="w-6 text-center text-xs font-extrabold tabular-nums text-[#071747]">
                          {ci.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(ci.cartItemId, 1)}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#003d9b] text-white shadow-sm transition-colors hover:bg-[#0052cc] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc]"
                          aria-label={`Tambah jumlah ${ci.item.name}`}
                        >
                          <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                            add
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}

            <a
              href="/menu"
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-2xl border border-dashed border-[#c7d5f4] bg-white/70 text-xs font-bold text-[#003d9b] transition-colors hover:border-[#003d9b] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc]"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                add_circle
              </span>
              <span>Tambah Menu Lain</span>
            </a>
          </section>

          {/* Customer name + notes */}
          <section
            aria-label="Data pemesan"
            className="flex flex-col gap-4 rounded-2xl border border-[#e6ecfa] bg-white p-4 shadow-[0_4px_16px_rgba(7,23,71,0.04)]"
          >
            <div className="flex items-center gap-2 border-b border-[#edf1fb] pb-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#eef3ff] text-[#003d9b]" aria-hidden="true">
                <span className="material-symbols-outlined text-[18px]">badge</span>
              </span>
              <h2 className="font-display text-[15px] font-extrabold tracking-tight text-[#071747]">
                Data Pemesan
              </h2>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="name-input" className="flex items-center justify-between gap-2 text-[12.5px] font-bold text-[#071747]">
                <span>
                  Nama Pemesan <span className="text-[#bb0016]" aria-hidden="true">*</span>
                </span>
                <span className="text-[10.5px] font-bold uppercase tracking-wide text-[#bb0016]">Wajib</span>
              </label>
              <div className="relative flex items-center">
                <span
                  className="material-symbols-outlined pointer-events-none absolute left-3 text-[19px] text-[#8a93a6]"
                  aria-hidden="true"
                >
                  person
                </span>
                <input
                  id="name-input"
                  type="text"
                  required
                  aria-required="true"
                  aria-invalid={nameError && !customerName.trim()}
                  value={customerName}
                  maxLength={40}
                  autoComplete="given-name"
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    if (nameError && e.target.value.trim()) setNameError(false);
                  }}
                  placeholder="cth: Dimas / Kak Tari"
                  className={`h-12 w-full rounded-xl border bg-[#f7f9ff] pl-10 pr-3 text-base text-[#071747] transition-colors placeholder:text-[#96a0b4] focus:bg-white focus:outline-none sm:text-[13.5px] ${
                    nameError && !customerName.trim()
                      ? 'border-[#bb0016] focus:border-[#bb0016]'
                      : 'border-[#dbe3f5] focus:border-[#003d9b]'
                  }`}
                />
              </div>
              {nameError && !customerName.trim() ? (
                <p role="alert" className="flex items-center gap-1 text-[11.5px] font-semibold text-[#bb0016]">
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    error
                  </span>
                  Nama pemesan wajib diisi.
                </p>
              ) : (
                <p className="text-[11px] text-[#7b8499]">
                  Memudahkan barista menyapa saat hidangan tiba di meja.
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="order-notes" className="flex items-center justify-between gap-2 text-[12.5px] font-bold text-[#071747]">
                <span className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[17px] text-[#003d9b]" aria-hidden="true">
                    edit_note
                  </span>
                  <span>Catatan Pesanan</span>
                </span>
                <span className="text-[10.5px] font-semibold text-[#7b8499]">Opsional</span>
              </label>
              <div className="relative">
                <textarea
                  id="order-notes"
                  value={kitchenNotes}
                  onChange={(e) => setKitchenNotes(e.target.value)}
                  maxLength={150}
                  rows={3}
                  placeholder="cth: Susu cokelat jangan terlalu manis, es batu dipisah."
                  className="w-full resize-none rounded-xl border border-[#dbe3f5] bg-[#f7f9ff] p-3 pb-6 text-base leading-relaxed text-[#071747] transition-colors placeholder:text-[#96a0b4] focus:border-[#003d9b] focus:bg-white focus:outline-none sm:text-[13.5px]"
                />
                <span className="pointer-events-none absolute bottom-2.5 right-3 text-[10.5px] font-medium text-[#8a93a6]">
                  {kitchenNotes.length}/150
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[11px] text-[#7b8499]">Saran cepat:</span>
                {['Es batu dipisah', 'Sajikan bersamaan', 'Tanpa sedotan plastik'].map((snippet) => (
                  <button
                    key={snippet}
                    type="button"
                    onClick={() => handleAppendNote(snippet)}
                    className="cursor-pointer rounded-full bg-[#eef3ff] px-3 py-1.5 text-[11px] font-semibold text-[#003d9b] transition-colors hover:bg-[#dde8ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc]"
                  >
                    + {snippet === 'Tanpa sedotan plastik' ? 'Tanpa sedotan' : snippet}
                  </button>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT: sticky cost summary + payment CTA */}
        <div className="flex flex-col gap-4 lg:sticky lg:top-24 lg:col-span-5">
          <section
            aria-label="Rincian biaya"
            className="rounded-2xl border border-[#dbe5fb] bg-white p-4 shadow-[0_6px_22px_rgba(7,23,71,0.06)] lg:p-5"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#edf1fb] pb-3">
              <div>
                <h2 className="font-display text-[15.5px] font-extrabold tracking-tight text-[#071747]">
                  Rincian Biaya
                </h2>
                <p className="mt-0.5 text-[11px] text-[#7b8499]">
                  {cartCount} item · {tableNumber ? `Meja ${tableLabel}` : 'Meja belum dipilih'}
                </p>
              </div>
              <span className="rounded-full bg-[#eef3ff] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-[#003d9b]">
                Dine In
              </span>
            </div>

            <div className="flex flex-col gap-2 py-3 text-[13px]">
              <div className="flex items-center justify-between text-[#5b6578]">
                <span>Subtotal ({cartCount} item)</span>
                <span className="font-bold text-[#071747]">{formatRupiah(cartTotal)}</span>
              </div>
              <div className="flex items-center justify-between text-[#5b6578]">
                <span>Biaya Layanan</span>
                <span className="font-bold text-[#003d9b]">Gratis</span>
              </div>
            </div>

            <div className="flex items-end justify-between gap-3 border-t border-[#edf1fb] pt-3">
              <div>
                <span className="block text-[11px] font-bold uppercase tracking-wider text-[#7b8499]">
                  Total Pembayaran
                </span>
                <span className="text-[11px] text-[#8a93a6]">Sesuai harga menu</span>
              </div>
              <span className="font-display text-2xl font-extrabold tracking-tight text-[#003d9b] lg:text-[28px]">
                {formatRupiah(cartTotal)}
              </span>
            </div>

            {/* Payment method: QRIS / e-wallet only */}
            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#dce6fb] bg-[#f5f8ff] p-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#003d9b] text-white" aria-hidden="true">
                <span className="material-symbols-outlined text-[20px]">qr_code_2</span>
              </span>
              <div className="min-w-0">
                <span className="block text-[12.5px] font-extrabold text-[#071747]">
                  QRIS / E-Wallet
                </span>
                <span className="mt-0.5 block text-[11px] leading-relaxed text-[#6b7488]">
                  GoPay, OVO, DANA, ShopeePay, BCA &amp; semua bank.
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleConfirmOrder}
              disabled={isSubmitting}
              className="mt-4 flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#003d9b] px-4 py-3 text-sm font-bold text-white shadow-[0_10px_24px_rgba(0,61,155,0.26)] transition-colors hover:bg-[#0052cc] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting ? (
                <>
                  <span className="material-symbols-outlined animate-spin text-[20px]" aria-hidden="true">
                    progress_activity
                  </span>
                  <span>Menyimpan pesanan…</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    qr_code_2
                  </span>
                  <span>Bayar dengan QRIS / E-Wallet</span>
                </>
              )}
            </button>

            <p className="mt-2.5 flex items-center justify-center gap-1 text-center text-[11px] leading-relaxed text-[#7b8499]">
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                lock
              </span>
              Kamu akan diarahkan ke halaman pembayaran QRIS.
            </p>
          </section>

          <div className="hidden items-start gap-2 px-1 text-[#7b8499] lg:flex">
            <span className="material-symbols-outlined mt-0.5 text-[17px] text-[#003d9b]" aria-hidden="true">
              info
            </span>
            <p className="text-[11.5px] leading-relaxed">
              Pesanan diteruskan ke barista dan dapur setelah pembayaran diverifikasi kasir. Simpan bukti bayar di
              halaman pesanan.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
