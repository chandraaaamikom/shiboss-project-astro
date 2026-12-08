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

  if (!customizeModalItem) return null;

  const item = customizeModalItem;
  const unitPrice = optionStatePrice(item, selection);
  const totalPrice = unitPrice * quantity;
  const canConfirm = isOptionStateValid(item, selection);

  const handleConfirm = () => {
    if (!canConfirm) return;
    addToCart(item, quantity, buildModifier(item, selection));
    setCustomizeModalItem(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 md:p-6 shadow-2xl flex flex-col gap-4">
        {/* Header with image */}
        <div className="flex items-start justify-between gap-3 border-b border-[#ebedff] pb-4">
          <div className="flex items-center gap-3">
            <MenuThumb
              name={item.name}
              category={item.category}
              image={item.image}
              className="h-16 w-16 shrink-0 rounded-xl"
            />
            <div className="flex flex-col">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0052cc]">
                Kustomisasi Pesanan
              </span>
              <h3 className="text-base font-bold text-[#071747] md:text-lg">
                {item.name}
              </h3>
              <span className="text-sm font-extrabold text-[#003d9b]">
                {formatRupiah(item.price)}
              </span>
            </div>
          </div>
          <button
            onClick={() => setCustomizeModalItem(null)}
            className="w-8 h-8 rounded-full bg-[#f3f2ff] flex items-center justify-center text-[#737685] hover:text-[#071747] cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {(item.optionGroups ?? []).map((group, groupIndex) => {
          const active = selection[group.id] ?? [];
          return (
            <div key={group.id} className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#071747]">
                  {groupIndex + 1}. {group.name}
                  {group.required && <span className="text-[#bb0016]"> *</span>}
                </span>
                <span className="text-xs text-[#737685]">
                  {group.selection === 'single' ? 'Pilih satu' : 'Boleh lebih dari satu'}
                </span>
              </div>
              <div className={`grid gap-2 ${group.options.length > 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
                {group.options.map((option) => {
                  const isActive = active.includes(option.id);
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setSelection((current) => toggleOption(group, current, option.id))}
                      className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 transition-all ${
                        isActive
                          ? 'bg-[#ebedff] border-[#0052cc] text-[#0052cc] font-bold shadow-xs'
                          : 'bg-[#faf8ff] border-[#dce1ff] text-[#434654] hover:bg-[#ebedff]'
                      }`}
                    >
                      <span>{option.name}</span>
                      {option.priceDelta > 0 ? (
                        <span className="text-xs">+{formatRupiah(option.priceDelta)}</span>
                      ) : group.selection === 'multiple' ? (
                        <span className="material-symbols-outlined text-[16px]">
                          {isActive ? 'check_box' : 'check_box_outline_blank'}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        {/* Quantity Stepper & Add Button */}
        <div className="flex items-center justify-between pt-4 border-t border-[#ebedff]">
          <div className="flex items-center bg-[#f3f2ff] rounded-full p-1">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="w-8 h-8 rounded-full bg-white text-[#003d9b] font-bold flex items-center justify-center hover:bg-[#003d9b] hover:text-white transition-colors"
            >
              -
            </button>
            <span className="w-8 text-center text-sm font-bold text-[#071747]">{quantity}</span>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              className="w-8 h-8 rounded-full bg-[#003d9b] text-white font-bold flex items-center justify-center hover:bg-[#0052cc] transition-colors"
            >
              +
            </button>
          </div>

          <button
            type="button"
            onClick={handleConfirm}
            disabled={!canConfirm}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-xs md:text-sm font-bold shadow-md active:scale-95 transition-all ${
              canConfirm
                ? 'bg-[#bb0016] hover:bg-[#e32128] text-white cursor-pointer'
                : 'bg-[#e5e7ef] text-[#9aa0b4] cursor-not-allowed'
            }`}
          >
            <span>Tambah</span>
            <span>•</span>
            <span>{formatRupiah(totalPrice)}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
