import React, { useEffect, useState } from 'react';
import { useOrder } from '../context/OrderContext';
import { formatRupiah } from '../lib/format';
import { MenuThumb } from './MenuThumb';
import {
  buildModifier,
  defaultOptionSelection,
  isOptionStateValid,
  optionStatePrice,
  toggleOption,
  type OptionSelectionState,
} from '../lib/menuOptions';

export const CustomizeModal: React.FC = () => {
  const { customizeModalItem, setCustomizeModalItem, addToCart } = useOrder();

  const [selection, setSelection] = useState<OptionSelectionState>({});
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (!customizeModalItem) return;
    setSelection(defaultOptionSelection(customizeModalItem));
    setQuantity(1);
  }, [customizeModalItem]);

  useEffect(() => {
    if (!customizeModalItem) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setCustomizeModalItem(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [customizeModalItem, setCustomizeModalItem]);

  useEffect(() => {
    if (!customizeModalItem) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [customizeModalItem]);

  if (!customizeModalItem) return null;

  const item = customizeModalItem;
  const unitPrice = optionStatePrice(item, selection);
  const totalPrice = unitPrice * quantity;
  const canConfirm = isOptionStateValid(item, selection);
  const optionGroups = item.optionGroups ?? [];

  const handleConfirm = () => {
    if (!canConfirm) return;
    addToCart(item, quantity, buildModifier(item, selection));
    setCustomizeModalItem(null);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="customize-title"
      className="animate-fade-in fixed inset-0 z-[70] flex items-end justify-center bg-[#071747]/55 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={() => setCustomizeModalItem(null)}
    >
      <div
        className="animate-sheet-up flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] bg-white shadow-2xl sm:max-h-[88vh] sm:rounded-[28px]"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Drag handle */}
        <div className="flex shrink-0 justify-center pb-1 pt-2.5" aria-hidden="true">
          <span className="h-1.5 w-10 rounded-full bg-[#dfe6f5]" />
        </div>

        {/* Compact product header */}
        <div className="flex shrink-0 items-center gap-3 border-b border-[#edf1fb] px-4 pb-3.5 pt-1.5">
          <MenuThumb
            name={item.name}
            category={item.category}
            image={item.image}
            className="h-14 w-14 shrink-0 rounded-2xl"
          />
          <div className="min-w-0 flex-1">
            <span className="block text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#bb0016]">
              Sesuaikan Pesanan
            </span>
            <h3
              id="customize-title"
              className="line-clamp-1 font-display text-[15.5px] font-extrabold leading-snug tracking-tight text-[#071747]"
            >
              {item.name}
            </h3>
            <span className="mt-0.5 block text-[13px] font-extrabold text-[#003d9b]">
              {formatRupiah(item.price)}
              {optionGroups.length > 0 && (
                <span className="ml-1.5 text-[11px] font-medium text-[#7b8499]">harga dasar</span>
              )}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setCustomizeModalItem(null)}
            aria-label="Tutup pilihan"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#f2f5ff] text-[#5b6578] transition-colors hover:bg-[#e6ecfb] hover:text-[#071747] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc]"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        {/* Option groups */}
        <div className="no-scrollbar flex-1 overflow-y-auto px-4 py-3.5">
          <div className="flex flex-col gap-4">
            {optionGroups.map((group, groupIndex) => {
              const active = selection[group.id] ?? [];
              return (
                <fieldset key={group.id} className="flex min-w-0 flex-col gap-2">
                  <legend className="mb-1 flex w-full items-center justify-between gap-2">
                    <span className="text-[13px] font-bold text-[#071747]">
                      {group.name}
                      {group.required && <span className="ml-0.5 text-[#bb0016]">*</span>}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        group.required
                          ? 'bg-[#fff0ee] text-[#bb0016]'
                          : 'bg-[#f1f4ff] text-[#5b6578]'
                      }`}
                    >
                      {group.required ? 'Wajib' : 'Opsional'} ·{' '}
                      {group.selection === 'single' ? 'pilih 1' : 'bisa lebih'}
                    </span>
                  </legend>

                  <div className="flex flex-col gap-2" role={group.selection === 'single' ? 'radiogroup' : 'group'} aria-label={group.name}>
                    {group.options.map((option) => {
                      const isActive = active.includes(option.id);
                      const iconName =
                        group.selection === 'single'
                          ? isActive
                            ? 'radio_button_checked'
                            : 'radio_button_unchecked'
                          : isActive
                            ? 'check_box'
                            : 'check_box_outline_blank';
                      return (
                        <button
                          key={option.id}
                          type="button"
                          role={group.selection === 'single' ? 'radio' : 'checkbox'}
                          aria-checked={isActive}
                          onClick={() =>
                            setSelection((current) => toggleOption(group, current, option.id))
                          }
                          className={`flex min-h-[46px] w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-1 ${
                            isActive
                              ? 'border-[#003d9b] bg-[#f0f5ff] text-[#003d9b] shadow-[0_2px_8px_rgba(0,61,155,0.08)]'
                              : 'border-[#e4eaf8] bg-white text-[#374151] hover:border-[#c2d3f7] hover:bg-[#fafbff]'
                          }`}
                        >
                          <span className="min-w-0 flex-1 text-[13px] font-semibold leading-snug">
                            {option.name}
                          </span>
                          <span className="flex shrink-0 items-center gap-2">
                            {option.priceDelta > 0 && (
                              <span
                                className={`text-[11.5px] font-bold ${
                                  isActive ? 'text-[#003d9b]' : 'text-[#6b7488]'
                                }`}
                              >
                                +{formatRupiah(option.priceDelta)}
                              </span>
                            )}
                            <span
                              className={`material-symbols-outlined text-[21px] ${
                                isActive ? 'text-[#003d9b]' : 'text-[#a8b2c6]'
                              }`}
                              aria-hidden="true"
                            >
                              {iconName}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {groupIndex < optionGroups.length - 1 && (
                    <div className="mt-1.5 h-px w-full bg-[#f0f3fb]" aria-hidden="true" />
                  )}
                </fieldset>
              );
            })}
          </div>
        </div>

        {/* Sticky footer: quantity + confirm */}
        <div className="shrink-0 border-t border-[#edf1fb] bg-white px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 sm:pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex shrink-0 items-center gap-0.5 rounded-full bg-[#f1f4ff] p-1">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                aria-label="Kurangi jumlah"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white text-[#003d9b] shadow-sm transition-colors hover:bg-[#003d9b] hover:text-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white disabled:hover:text-[#003d9b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc]"
              >
                <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                  remove
                </span>
              </button>
              <span className="w-7 text-center text-sm font-extrabold tabular-nums text-[#071747]">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                disabled={quantity >= 99}
                aria-label="Tambah jumlah"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[#003d9b] text-white shadow-sm transition-colors hover:bg-[#0052cc] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-1"
              >
                <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                  add
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleConfirm}
              disabled={!canConfirm}
              className={`flex h-12 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-2xl px-4 text-[13px] font-bold shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-2 sm:text-sm ${
                canConfirm
                  ? 'cursor-pointer bg-[#003d9b] text-white hover:bg-[#0052cc] active:scale-[0.99]'
                  : 'cursor-not-allowed bg-[#e8ecf5] text-[#8a93a6] shadow-none'
              }`}
            >
              {canConfirm ? (
                <>
                  <span>Tambah</span>
                  <span aria-hidden="true">–</span>
                  <span className="tabular-nums">{formatRupiah(totalPrice)}</span>
                </>
              ) : (
                <span>Lengkapi pilihan wajib</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
