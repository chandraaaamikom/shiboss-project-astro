import React from 'react';
import { useOrder } from '../context/OrderContext';

export const Toast: React.FC = () => {
  const { toastMessage } = useOrder();

  if (!toastMessage) return null;

  const lower = toastMessage.toLowerCase();
  const isWaiting = lower.includes('menunggu');
  const isAlert =
    /gagal|ditolak|wajib|maksimal|belum dapat|belum tersedia|mohon pilih|silakan pilih/.test(lower);
  const iconName = isWaiting ? 'schedule' : isAlert ? 'info' : 'check_circle';
  const iconTone = isWaiting ? 'text-sun-yellow' : isAlert ? 'text-[#ff8f8f]' : 'text-[#6ee7b7]';

  return (
    <div
      role="status"
      aria-live="polite"
      className="animate-rise-in pointer-events-none fixed left-1/2 top-[68px] z-[80] flex w-max max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-2 rounded-xl bg-ink-deep px-4 py-2.5 text-xs font-medium text-white shadow-[0_8px_20px_rgba(7,23,71,0.2)] lg:top-[84px] md:text-sm"
    >
      <span className={`material-symbols-outlined shrink-0 text-[18px] ${iconTone}`} aria-hidden="true">
        {iconName}
      </span>
      <span className="truncate">{toastMessage}</span>
    </div>
  );
};
