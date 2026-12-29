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
      showToast(`Panggilan terkirim, pramusaji sedang menuju Meja ${tableLabel}`);
    }, 800);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="waiter-title"
      className="animate-fade-in fixed inset-0 z-[75] flex items-end justify-center bg-ink-deep/55 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={closeModal}
    >
      <div
        className="animate-sheet-up flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl bg-white shadow-[0_-8px_32px_rgba(7,23,71,0.16)] sm:rounded-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex shrink-0 justify-center pb-1 pt-3" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-app-border-strong" />
        </div>

        <div className="no-scrollbar flex-1 overflow-y-auto px-4 pb-3 pt-2">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fff0ee] text-brand-red" aria-hidden="true">
                <span className="material-symbols-outlined text-[20px]">room_service</span>
              </span>
              <div>
                <h3 id="waiter-title" className="font-display text-base font-semibold text-ink-deep">
                  Panggil pelayan
                </h3>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-brand-blue">
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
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
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-app-surface text-text-secondary transition-colors hover:bg-app-tint hover:text-ink-deep"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          <div className="mt-4 flex flex-col gap-2">
            <span className="text-sm font-medium text-ink-deep">Pilih kebutuhan</span>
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
                    className={`flex min-h-12 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-sm font-medium transition-colors ${
                      active
                        ? 'border-brand-blue bg-app-tint text-brand-blue'
                        : 'border-app-border bg-white text-text-secondary hover:border-app-border-strong hover:bg-app-canvas'
                    }`}
                  >
                    <span>{reason}</span>
                    <span
                      className={`material-symbols-outlined text-[20px] ${active ? 'text-brand-blue' : 'text-[#98a2b3]'}`}
                      aria-hidden="true"
                    >
                      {active ? 'radio_button_checked' : 'radio_button_unchecked'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2">
            <label htmlFor="waiter-notes" className="text-xs font-medium text-text-secondary">
              Catatan tambahan (opsional)
            </label>
            <input
              id="waiter-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: minta 2 sedotan"
              className="h-12 w-full rounded-xl border border-app-border bg-app-canvas px-3 text-base text-ink-deep outline-none transition-colors placeholder:text-text-muted focus:border-brand-blue focus:bg-white sm:text-sm"
            />
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3 border-t border-app-border bg-white px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 sm:pb-4">
          <button
            type="button"
            onClick={closeModal}
            className="h-12 flex-1 cursor-pointer rounded-xl border border-app-border-strong bg-white px-4 text-sm font-medium text-text-secondary transition-colors hover:bg-app-canvas"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={handleSendCall}
            disabled={isCalling}
            className="flex h-12 flex-[1.4] cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-red px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-red-hover disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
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
                <span>Panggil sekarang</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
