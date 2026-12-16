import React from 'react';
import { useOrder } from '../context/OrderContext';
import { formatRupiah } from '../lib/format';

export const FloatingCartBar: React.FC = () => {
  const { currentView, setCurrentView, cartCount, cartTotal } = useOrder();

  // Show the floating cart pill only on Beranda and Menu, and only when the cart has items.
  if (cartCount === 0 || (currentView !== 'beranda' && currentView !== 'menu')) {
    return null;
  }

  return (
    <aside
      aria-label="Ringkasan pesanan"
      className="pb-safe-nav pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 lg:bottom-6 lg:px-6"
    >
      <button
        type="button"
        onClick={() => setCurrentView('keranjang')}
        className="animate-rise-in pointer-events-auto flex w-full max-w-md cursor-pointer items-center justify-between gap-3 rounded-2xl bg-[#071747] px-3.5 py-2.5 text-left text-white shadow-[0_16px_40px_rgba(7,23,71,0.35)] transition-transform active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003d9b] focus-visible:ring-offset-2 lg:max-w-lg"
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#bb0016] text-white">
            <span className="material-symbols-outlined text-[19px]" aria-hidden="true">shopping_bag</span>
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-[11px] font-extrabold leading-none text-[#bb0016] shadow-sm">
              {cartCount}
            </span>
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-[11px] font-medium text-[#c8d2ee]">{cartCount} menu dipilih</span>
            <span className="truncate font-display text-[15px] font-extrabold leading-tight text-white">
              {formatRupiah(cartTotal)}
            </span>
          </span>
        </span>

        <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#bb0016] px-3 py-2 text-xs font-bold text-white">
          <span>Keranjang</span>
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_forward</span>
        </span>
      </button>
    </aside>
  );
};
