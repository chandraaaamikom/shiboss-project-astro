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
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-app-tint text-brand-blue">
          <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
            shopping_bag
          </span>
        </div>
        <h1 className="font-display text-xl font-bold tracking-tight text-ink-deep md:text-2xl">
          Keranjang masih kosong
        </h1>
        <p className="mt-2 mb-6 max-w-sm text-sm leading-relaxed text-text-secondary">
          Belum ada susu segar atau camilan yang dipilih. Silakan lihat menu Shi Boss.
        </p>
        <a
          href="/menu"
          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-blue px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            restaurant_menu
          </span>
          <span>Lihat menu</span>
        </a>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-6 pt-5 lg:px-6 lg:py-8">
      {/* Page heading */}
      <div className="mb-4 flex flex-col gap-1 lg:mb-6">
        <h1 className="font-display text-2xl font-bold leading-tight tracking-tight text-ink-deep lg:text-3xl">
          Keranjang
        </h1>
        <p className="max-w-xl text-xs leading-relaxed text-text-secondary lg:text-sm">
          Periksa pesananmu, isi nama pemesan, lalu lanjut bayar dengan QRIS atau e-wallet.
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12 lg:gap-6">
        {/* LEFT: table, items, customer form */}
        <div className="flex flex-col gap-4 lg:col-span-7">
          {/* Table card */}
          <section
            aria-label="Nomor meja"
            className="rounded-2xl border border-app-border bg-white p-4"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                    tableNumber ? 'bg-brand-blue text-white' : 'bg-[#fff0ee] text-brand-red'
                  }`}
                  aria-hidden="true"
                >
                  <span className="material-symbols-outlined text-[20px]">table_restaurant</span>
                </span>
                <div className="min-w-0">
                  <span className="block text-xs font-medium text-text-muted">
                    Meja kamu
                  </span>
                  <span className="block text-sm font-semibold leading-snug text-ink-deep">
                    {tableNumber ? (
                      <>
                        Meja <span className="tabular-nums">{tableLabel}</span> · <span className="whitespace-nowrap">Dine-in</span>
                      </>
                    ) : (
                      'Pilih nomor meja'
                    )}
                  </span>
                  <span className="block text-xs leading-snug text-text-muted">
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
                className={`inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-1 ${
                  tableNumber
                    ? 'border-app-border-strong bg-white text-brand-blue hover:bg-app-canvas'
                    : 'border-transparent bg-brand-blue text-white hover:bg-brand-blue-hover'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  {!tableNumber ? 'touch_app' : showTablePicker ? 'expand_less' : 'edit'}
                </span>
                <span>{!tableNumber ? 'Pilih meja' : showTablePicker ? 'Tutup' : 'Ubah'}</span>
              </button>
            </div>

            {showTablePicker && (
              <div id="table-picker-panel" className="mt-3 border-t border-app-border pt-3">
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
                          className={`flex h-11 cursor-pointer items-center justify-center rounded-xl border text-sm font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-1 ${
                            isSelected
                              ? 'border-brand-blue bg-brand-blue text-white'
                              : 'border-app-border bg-app-canvas text-brand-blue hover:border-brand-blue hover:bg-white'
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
                    className="rounded-xl border border-dashed border-app-border-strong bg-app-canvas px-4 py-3 text-xs text-text-secondary"
                  >
                    {tablesLoadStatus === 'loading' && 'Memuat daftar meja…'}
                    {tablesLoadStatus === 'error' &&
                      'Daftar meja gagal dimuat. Muat ulang halaman lalu pilih meja sesuai stiker di meja Anda.'}
                    {tablesLoadStatus === 'unavailable' &&
                      'Daftar meja belum tersedia. Hubungi kru kedai untuk bantuan.'}
                    {tablesLoadStatus === 'ready' && 'Belum ada meja aktif di database. Hubungi kru kedai.'}
                  </div>
                )}
                <p className="mt-2 text-xs leading-relaxed text-text-muted">
                  Pilih sesuai nomor pada stiker di meja Anda. Daftar meja mengikuti data meja aktif di kedai.
                </p>
              </div>
            )}
          </section>

          {/* Item list */}
          <section className="flex flex-col gap-3" aria-label="Daftar pesanan">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-base font-semibold tracking-tight text-ink-deep">
                  Daftar pesanan
                </h2>
                <span className="text-xs font-medium tabular-nums text-text-muted">
                  · {cartCount} item
                </span>
              </div>
              <button
                type="button"
                onClick={handleClearCartConfirm}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-brand-red transition-colors hover:bg-[#fff0ee] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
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
                  className="flex items-start gap-3 rounded-2xl border border-app-border bg-white p-3"
                >
                  <MenuThumb
                    name={ci.item.name}
                    category={ci.item.category}
                    image={ci.item.image}
                    className="h-[72px] w-[72px] shrink-0 rounded-xl"
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        {ci.item.badge && (
                          <span className="mb-1 inline-flex rounded-md bg-[#fff0ee] px-2 py-0.5 text-[11px] font-medium text-brand-red">
                            {ci.item.badge}
                          </span>
                        )}
                        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-ink-deep">
                          {ci.item.name}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(ci.cartItemId)}
                        aria-label={`Hapus ${ci.item.name}`}
                        title="Hapus menu"
                        className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-[#fff3f1] text-brand-red transition-colors hover:bg-brand-red hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          delete
                        </span>
                      </button>
                    </div>

                    {summary && (
                      <p className="line-clamp-2 text-xs font-medium leading-relaxed text-brand-blue">
                        {summary}
                      </p>
                    )}
                    {extraNote && (
                      <p className="line-clamp-1 text-xs text-text-secondary">Catatan: {extraNote}</p>
                    )}

                    <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold tabular-nums text-brand-blue">
                        {formatRupiah(ci.unitPrice)}
                      </span>
                      <div className="flex items-center gap-1 rounded-xl bg-app-surface p-1">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(ci.cartItemId, -1)}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-app-border bg-white text-brand-blue transition-colors hover:bg-brand-blue hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                          aria-label={`Kurangi jumlah ${ci.item.name}`}
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                            remove
                          </span>
                        </button>
                        <span className="w-6 text-center text-xs font-semibold tabular-nums text-ink-deep">
                          {ci.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(ci.cartItemId, 1)}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-brand-blue text-white transition-colors hover:bg-brand-blue-hover active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                          aria-label={`Tambah jumlah ${ci.item.name}`}
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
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
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-dashed border-app-border-strong bg-white text-xs font-semibold text-brand-blue transition-colors hover:border-brand-blue hover:bg-app-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                add_circle
              </span>
              <span>Tambah menu lain</span>
            </a>
          </section>

          {/* Customer name + notes */}
          <section
            aria-label="Data pemesan"
            className="flex flex-col gap-4 rounded-2xl border border-app-border bg-white p-4"
          >
            <div className="flex items-center gap-2 border-b border-app-border pb-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-app-tint text-brand-blue" aria-hidden="true">
                <span className="material-symbols-outlined text-[18px]">badge</span>
              </span>
              <h2 className="font-display text-base font-semibold tracking-tight text-ink-deep">
                Data pemesan
              </h2>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="name-input" className="flex items-center justify-between gap-2 text-sm font-medium text-ink-deep">
                <span>
                  Nama pemesan <span className="text-brand-red" aria-hidden="true">*</span>
                </span>
                <span className="text-xs font-medium text-brand-red">Wajib</span>
              </label>
              <div className="relative flex items-center">
                <span
                  className="material-symbols-outlined pointer-events-none absolute left-3 text-[18px] text-text-muted"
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
                  placeholder="Contoh: Dimas / Kak Tari"
                  className={`h-12 w-full rounded-xl border bg-app-canvas pl-10 pr-3 text-base text-ink-deep transition-colors placeholder:text-text-muted focus:bg-white focus:outline-none sm:text-sm ${
                    nameError && !customerName.trim()
                      ? 'border-brand-red focus:border-brand-red'
                      : 'border-app-border focus:border-brand-blue'
                  }`}
                />
              </div>
              {nameError && !customerName.trim() ? (
                <p role="alert" className="flex items-center gap-1 text-xs font-medium text-brand-red">
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    error
                  </span>
                  Nama pemesan wajib diisi.
                </p>
              ) : (
                <p className="text-xs text-text-muted">
                  Memudahkan barista menyapa saat hidangan tiba di meja.
                </p>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="order-notes" className="flex items-center justify-between gap-2 text-sm font-medium text-ink-deep">
                <span className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-brand-blue" aria-hidden="true">
                    edit_note
                  </span>
                  <span>Catatan pesanan</span>
                </span>
                <span className="text-xs font-normal text-text-muted">Opsional</span>
              </label>
              <div className="relative">
                <textarea
                  id="order-notes"
                  value={kitchenNotes}
                  onChange={(e) => setKitchenNotes(e.target.value)}
                  maxLength={150}
                  rows={3}
                  placeholder="Contoh: es batu dipisah, kurang manis"
                  className="w-full resize-none rounded-xl border border-app-border bg-app-canvas p-3 pb-7 text-base leading-relaxed text-ink-deep transition-colors placeholder:text-text-muted focus:border-brand-blue focus:bg-white focus:outline-none sm:text-sm"
                />
                <span className="pointer-events-none absolute bottom-2 right-3 text-xs font-normal tabular-nums text-text-muted">
                  {kitchenNotes.length}/150
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs text-text-muted">Saran cepat:</span>
                {['Es batu dipisah', 'Sajikan bersamaan', 'Tanpa sedotan plastik'].map((snippet) => (
                  <button
                    key={snippet}
                    type="button"
                    onClick={() => handleAppendNote(snippet)}
                    className="cursor-pointer rounded-lg border border-app-border bg-app-canvas px-2.5 py-1.5 text-xs font-medium text-brand-blue transition-colors hover:border-brand-blue hover:bg-app-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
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
            className="rounded-2xl border border-app-border bg-white p-4 lg:p-5"
          >
            <div className="flex items-center justify-between gap-3 border-b border-app-border pb-3">
              <div>
                <h2 className="font-display text-base font-semibold tracking-tight text-ink-deep">
                  Rincian biaya
                </h2>
                <p className="mt-0.5 text-xs tabular-nums text-text-muted">
                  {cartCount} item · {tableNumber ? `Meja ${tableLabel}` : 'Meja belum dipilih'}
                </p>
              </div>
              <span className="rounded-md bg-app-tint px-2 py-1 text-xs font-medium text-brand-blue">
                Dine-in
              </span>
            </div>

            <div className="flex flex-col gap-2 py-3 text-sm">
              <div className="flex items-center justify-between text-text-secondary">
                <span>Subtotal ({cartCount} item)</span>
                <span className="font-medium tabular-nums text-ink-deep">{formatRupiah(cartTotal)}</span>
              </div>
              <div className="flex items-center justify-between text-text-secondary">
                <span>Biaya layanan</span>
                <span className="font-medium text-brand-blue">Gratis</span>
              </div>
            </div>

            <div className="flex items-end justify-between gap-3 border-t border-app-border pt-3">
              <div>
                <span className="block text-xs font-medium text-text-secondary">
                  Total pembayaran
                </span>
                <span className="text-xs text-text-muted">Sesuai harga menu</span>
              </div>
              <span className="font-display text-2xl font-bold tabular-nums tracking-tight text-brand-blue lg:text-[28px]">
                {formatRupiah(cartTotal)}
              </span>
            </div>

            {/* Payment method: QRIS / e-wallet only */}
            <div className="mt-4 flex items-start gap-3 rounded-xl border border-app-border bg-app-canvas p-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-blue text-white" aria-hidden="true">
                <span className="material-symbols-outlined text-[20px]">qr_code_2</span>
              </span>
              <div className="min-w-0">
                <span className="block text-sm font-semibold text-ink-deep">
                  QRIS / E-Wallet
                </span>
                <span className="mt-0.5 block text-xs leading-relaxed text-text-secondary">
                  GoPay, OVO, DANA, ShopeePay, BCA &amp; semua bank.
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleConfirmOrder}
              disabled={isSubmitting}
              className="mt-4 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-blue px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-hover active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting ? (
                <>
                  <span className="material-symbols-outlined animate-spin text-[18px]" aria-hidden="true">
                    progress_activity
                  </span>
                  <span>Menyimpan pesanan…</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    qr_code_2
                  </span>
                  <span>Bayar dengan QRIS / E-Wallet</span>
                </>
              )}
            </button>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs leading-relaxed text-text-muted">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                lock
              </span>
              Kamu akan diarahkan ke halaman pembayaran QRIS.
            </p>
          </section>

          <div className="hidden items-start gap-2 px-1 text-text-muted lg:flex">
            <span className="material-symbols-outlined mt-0.5 text-[18px] text-brand-blue" aria-hidden="true">
              info
            </span>
            <p className="text-xs leading-relaxed">
              Pesanan diteruskan ke barista dan dapur setelah pembayaran diverifikasi kasir. Simpan bukti bayar di
              halaman pesanan.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
