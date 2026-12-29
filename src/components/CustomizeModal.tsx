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
        className="animate-sheet-up flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl bg-white shadow-[0_-8px_32px_rgba(7,23,71,0.16)] sm:max-h-[88vh] sm:rounded-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Drag handle */}
        <div className="flex shrink-0 justify-center pb-1 pt-3" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-app-border-strong" />
        </div>

        {/* Compact product header */}
        <div className="flex shrink-0 items-center gap-3 border-b border-app-border px-4 pb-3 pt-2">
          <MenuThumb
            name={item.name}
            category={item.category}
            image={item.image}
            className="h-14 w-14 shrink-0 rounded-xl"
          />
          <div className="min-w-0 flex-1">
            <h3
              id="customize-title"
              className="line-clamp-1 font-display text-base font-semibold leading-snug text-ink-deep"
            >
              {item.name}
            </h3>
            <span className="mt-0.5 block text-sm font-semibold tabular-nums text-brand-blue">
              {formatRupiah(item.price)}
              {optionGroups.length > 0 && (
                <span className="ml-1.5 text-xs font-normal text-text-muted">harga dasar</span>
              )}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setCustomizeModalItem(null)}
            aria-label="Tutup pilihan"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-app-surface text-text-secondary transition-colors hover:bg-app-tint hover:text-ink-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        {/* Option groups */}
        <div className="no-scrollbar flex-1 overflow-y-auto px-4 py-4">
          <div className="flex flex-col gap-4">
            {optionGroups.map((group, groupIndex) => {
              const active = selection[group.id] ?? [];
              return (
                <fieldset key={group.id} className="flex min-w-0 flex-col gap-2">
                  <legend className="mb-1 flex w-full items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-ink-deep">
                      {group.name}
                      {group.required && <span className="ml-0.5 text-brand-red">*</span>}
                    </span>
                    <span
                      className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-medium ${
                        group.required
                          ? 'bg-[#fff0ee] text-brand-red'
                          : 'bg-app-surface text-text-secondary'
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
                          className={`flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-1 ${
                            isActive
                              ? 'border-brand-blue bg-app-tint text-brand-blue'
                              : 'border-app-border bg-white text-text-secondary hover:border-app-border-strong hover:bg-app-canvas'
                          }`}
                        >
                          <span className="min-w-0 flex-1 text-sm font-medium leading-snug">
                            {option.name}
                          </span>
                          <span className="flex shrink-0 items-center gap-2">
                            {option.priceDelta > 0 && (
                              <span
                                className={`text-xs font-medium tabular-nums ${
                                  isActive ? 'text-brand-blue' : 'text-text-muted'
                                }`}
                              >
                                +{formatRupiah(option.priceDelta)}
                              </span>
                            )}
                            <span
                              className={`material-symbols-outlined text-[20px] ${
                                isActive ? 'text-brand-blue' : 'text-[#98a2b3]'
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
                    <div className="mt-2 h-px w-full bg-app-border" aria-hidden="true" />
                  )}
                </fieldset>
              );
            })}
          </div>
        </div>

        {/* Sticky footer: quantity + confirm */}
        <div className="shrink-0 border-t border-app-border bg-white px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 sm:pb-4">
          <div className="flex items-center gap-3">
            <div className="flex shrink-0 items-center gap-1 rounded-xl bg-app-surface p-1">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                aria-label="Kurangi jumlah"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-app-border bg-white text-brand-blue transition-colors hover:bg-brand-blue hover:text-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white disabled:hover:text-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  remove
                </span>
              </button>
              <span className="w-7 text-center text-sm font-semibold tabular-nums text-ink-deep">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                disabled={quantity >= 99}
                aria-label="Tambah jumlah"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg bg-brand-blue text-white transition-colors hover:bg-brand-blue-hover disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-1"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  add
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleConfirm}
              disabled={!canConfirm}
              className={`flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 ${
                canConfirm
                  ? 'cursor-pointer bg-brand-blue text-white hover:bg-brand-blue-hover active:scale-[0.99]'
                  : 'cursor-not-allowed bg-app-surface text-text-muted'
              }`}
            >
              {canConfirm ? (
                <>
                  <span>Tambah</span>
                  <span aria-hidden="true">·</span>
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
