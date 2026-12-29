import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface AdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl';
}

export const AdminModal: React.FC<AdminModalProps> = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  maxWidth = 'lg',
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const maxWidthClass = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
    '3xl': 'max-w-3xl',
  }[maxWidth];

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-ink-deep/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className={`animate-rise-in flex max-h-[92vh] w-full ${maxWidthClass} flex-col overflow-hidden rounded-2xl border border-app-border bg-white shadow-[0_16px_40px_rgba(7,23,71,0.16)]`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-headline"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-app-border bg-app-canvas px-6 py-4">
          <div className="min-w-0">
            <h2 id="modal-headline" className="font-display text-base font-bold tracking-tight text-ink-deep sm:text-lg">
              {title}
            </h2>
            {description && (
              <p className="mt-0.5 text-xs leading-relaxed text-text-secondary">{description}</p>
            )}
          </div>
          <button
            onClick={onClose}
            type="button"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-app-surface hover:text-ink-deep"
            aria-label="Tutup dialog"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>

        {/* Content Body */}
        <div className="space-y-4 overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
};
