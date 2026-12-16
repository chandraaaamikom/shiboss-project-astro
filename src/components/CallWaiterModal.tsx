import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useOrder } from '../context/OrderContext';

const DEFAULT_REASON = 'Sedotan & Tisu Ekstra';

export const CallWaiterModal: React.FC = () => {
  const { isWaiterModalOpen, setIsWaiterModalOpen, tableLabel, showToast } = useOrder();
  const [selectedReason, setSelectedReason] = useState(DEFAULT_REASON);
  const [notes, setNotes] = useState('');
  const [isCalling, setIsCalling] = useState(false);
  const timerRef = useRef<number | null>(null);

  const closeModal = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setIsCalling(false);
    setIsWaiterModalOpen(false);
  }, [setIsWaiterModalOpen]);

  useEffect(() => {
    if (!isWaiterModalOpen) return;
    setSelectedReason(DEFAULT_REASON);
    setNotes('');
    setIsCalling(false);
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeModal();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isWaiterModalOpen, closeModal]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  if (!isWaiterModalOpen) return null;

  const reasons = [
    'Sedotan & Tisu Ekstra',
    'Minta Sendok / Garpu',
    'Kendala Pembayaran / Scan QR',
    'Pesan Tambahan di Tempat',
    'Bantuan Pelayan Lainnya',
  ];

  const handleSendCall = () => {
    if (isCalling) return;
    setIsCalling(true);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setIsCalling(false);
      setIsWaiterModalOpen(false);
      showToast(`Panggilan terkirim! Pramusaji sedang menuju Meja ${tableLabel}`);
    }, 800);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="waiter-title"
      className="animate-fade-in fixed inset-0 z-[75] flex items-end justify-center bg-[#071747]/55 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={closeModal}
    >
      <div
        className="animate-sheet-up flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] bg-white shadow-2xl sm:rounded-[28px]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex shrink-0 justify-center pb-1 pt-2.5" aria-hidden="true">
          <span className="h-1.5 w-10 rounded-full bg-[#dfe6f5]" />
        </div>

        <div className="no-scrollbar flex-1 overflow-y-auto px-4 pb-2 pt-1">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#fff0ee] text-[#bb0016]" aria-hidden="true">
                <span className="material-symbols-outlined text-[22px]">room_service</span>
              </span>
              <div>
                <h3 id="waiter-title" className="font-display text-[16px] font-extrabold tracking-tight text-[#071747]">
                  Panggil Pelayan
                </h3>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#003d9b]">
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    pin_drop
                  </span>
                  Meja {tableLabel}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={closeModal}
              aria-label="Tutup panggilan pelayan"
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#f2f5ff] text-[#5b6578] transition-colors hover:bg-[#e6ecfb] hover:text-[#071747]"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          <div className="mt-4 flex flex-col gap-2">
            <span className="text-[12px] font-bold text-[#071747]">Pilih kebutuhanmu</span>
            <div className="flex flex-col gap-2" role="radiogroup" aria-label="Kebutuhan pelayan">
              {reasons.map((reason) => {
                const active = selectedReason === reason;
                return (
                  <button
                    key={reason}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setSelectedReason(reason)}
                    className={`flex min-h-[46px] w-full cursor-pointer items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-left text-[12.5px] font-semibold transition-colors ${
                      active
                        ? 'border-[#003d9b] bg-[#f0f5ff] font-bold text-[#003d9b]'
                        : 'border-[#e4eaf8] bg-white text-[#434654] hover:border-[#c2d3f7] hover:bg-[#fafbff]'
                    }`}
                  >
                    <span>{reason}</span>
                    <span
                      className={`material-symbols-outlined text-[20px] ${active ? 'text-[#003d9b]' : 'text-[#a8b2c6]'}`}
                      aria-hidden="true"
                    >
                      {active ? 'radio_button_checked' : 'radio_button_unchecked'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-1.5">
            <label htmlFor="waiter-notes" className="text-[12px] font-semibold text-[#434654]">
              Catatan tambahan (opsional)
            </label>
            <input
              id="waiter-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="cth: Tolong bawakan sedotan kertas 2 buah"
              className="h-12 w-full rounded-xl border border-[#dbe3f5] bg-[#f7f9ff] px-3.5 text-base text-[#071747] outline-none transition-colors placeholder:text-[#96a0b4] focus:border-[#003d9b] focus:bg-white sm:text-[13.5px]"
            />
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2.5 border-t border-[#edf1fb] bg-white px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 sm:pb-4">
          <button
            type="button"
            onClick={closeModal}
            className="h-12 flex-1 cursor-pointer rounded-2xl border border-[#d6e1f6] bg-white px-4 text-[13px] font-bold text-[#434654] transition-colors hover:bg-[#f7f9ff]"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={handleSendCall}
            disabled={isCalling}
            className="flex h-12 flex-[1.4] cursor-pointer items-center justify-center gap-1.5 rounded-2xl bg-[#bb0016] px-4 text-[13px] font-bold text-white shadow-sm transition-colors hover:bg-[#d4111f] disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-2"
          >
            {isCalling ? (
              <>
                <span className="material-symbols-outlined animate-spin text-[18px]" aria-hidden="true">
                  progress_activity
                </span>
                <span>Memanggil…</span>
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  notifications_active
                </span>
                <span>Panggil Sekarang</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
