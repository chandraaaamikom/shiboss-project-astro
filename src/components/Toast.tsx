import React from 'react';
import { useOrder } from '../context/OrderContext';

export const Toast: React.FC = () => {
  const { toastMessage } = useOrder();

  if (!toastMessage) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="animate-rise-in pointer-events-none fixed left-1/2 top-[68px] z-[80] flex w-max max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-2 rounded-full bg-[#071747] px-4 py-2.5 text-xs font-semibold text-white shadow-xl lg:top-[84px] md:text-sm"
    >
      <span className="material-symbols-outlined shrink-0 text-[18px] text-[#ff8f8f]" aria-hidden="true">
        check_circle
      </span>
      <span className="truncate">{toastMessage}</span>
    </div>
  );
};
