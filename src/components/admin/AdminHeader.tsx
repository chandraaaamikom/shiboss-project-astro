import React, { useState, useRef, useEffect } from 'react';
import {
  Bell,
  ChevronDown,
  ShieldCheck,
  Lock,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { initials } from '../../lib/format';

export const AdminHeader: React.FC = () => {
  const {
    currentScreen,
    setCurrentScreen,
    currentUser,
    notifications,
    markNotificationsAsRead,
    soundEnabled,
    toggleNotificationSound,
    testNotificationSound,
    logout,
  } = useAdmin();

  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setIsNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setIsProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getBreadcrumbs = () => {
    switch (currentScreen) {
      case 'dashboard':
        return { page: 'Dashboard' };
      case 'menu':
        return { page: 'Manajemen Menu' };
      case 'orders':
        return { page: 'Pesanan' };
      case 'qris':
        return { page: 'Verifikasi QRIS' };
      default:
        return { page: 'Dashboard' };
    }
  };

  const { page } = getBreadcrumbs();

  return (
    <header className="sticky top-0 z-30 border-b border-app-border bg-white/95 backdrop-blur-md">
      {/* Main Header Row */}
      <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
        {/* Left: Breadcrumb */}
        <div className="flex min-w-0 items-center gap-2 text-xs font-medium text-text-muted">
          <span className="hidden sm:inline">Shi Boss Admin</span>
          <span className="hidden text-app-border-strong sm:inline">/</span>
          <span className="truncate font-semibold text-brand-blue">{page}</span>
        </div>

        {/* Right: Actions, Notifications & Profile */}
        <div className="flex shrink-0 items-center gap-2">
          {/* Notifications Popover */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => {
                setIsNotifOpen(!isNotifOpen);
                if (!isNotifOpen && unreadCount > 0) {
                  markNotificationsAsRead();
                }
              }}
              className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-text-secondary transition-colors hover:bg-app-surface hover:text-ink-deep"
              aria-label="Pemberitahuan operasional"
            >
              <Bell className="h-[18px] w-[18px]" strokeWidth={1.75} />
              {unreadCount > 0 && (
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-brand-red ring-2 ring-white" />
              )}
            </button>

            {isNotifOpen && (
              <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-app-border bg-white shadow-[0_12px_28px_rgba(7,23,71,0.12)] sm:w-88">
                <div className="flex items-center justify-between border-b border-app-border px-4 py-2.5">
                  <span className="text-xs font-semibold text-ink-deep">Pemberitahuan</span>
                  <span className="text-xs tabular-nums text-text-muted">
                    {notifications.length} menunggu
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 border-b border-app-border bg-app-canvas px-4 py-2">
                  <button
                    type="button"
                    onClick={toggleNotificationSound}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-ink-deep transition-colors hover:text-brand-blue"
                    aria-pressed={soundEnabled}
                  >
                    {soundEnabled ? (
                      <Volume2 className="h-3.5 w-3.5 text-brand-blue" strokeWidth={1.75} />
                    ) : (
                      <VolumeX className="h-3.5 w-3.5 text-text-muted" strokeWidth={1.75} />
                    )}
                    <span>{soundEnabled ? 'Bunyi aktif' : 'Bunyi nonaktif'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={testNotificationSound}
                    className="cursor-pointer rounded-lg border border-app-border-strong bg-white px-2.5 py-1 text-[11px] font-medium text-brand-blue transition-colors hover:bg-app-tint"
                  >
                    Tes suara
                  </button>
                </div>

                <div className="max-h-72 divide-y divide-app-border overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="px-4 py-6 text-center text-xs text-text-muted">
                      Belum ada pesanan baru yang menunggu
                    </p>
                  ) : (
                    notifications.map((notif) => (
                      <button
                        key={notif.id}
                        type="button"
                        onClick={() => {
                          setIsNotifOpen(false);
                          window.location.assign(`/admin/orders?order=${encodeURIComponent(notif.orderId)}`);
                        }}
                        className="block w-full cursor-pointer px-4 py-3 text-left transition-colors hover:bg-app-canvas"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-semibold leading-snug text-ink-deep">
                            {notif.title}
                          </p>
                          {!notif.read && (
                            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-red" />
                          )}
                        </div>
                        <p className="mt-0.5 text-xs leading-snug text-text-secondary">
                          {notif.description}
                        </p>
                        <span className="mt-1 block text-[11px] tabular-nums text-text-muted">
                          {notif.time}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Profile Dropdown */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setIsProfileOpen(!isProfileOpen)}
              className="flex cursor-pointer items-center gap-2 rounded-xl border border-app-border bg-white p-1.5 transition-colors hover:bg-app-canvas sm:px-2.5 sm:py-1.5"
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-app-tint text-xs font-semibold text-brand-blue">
                {initials(currentUser.name)}
              </div>
              <div className="hidden text-left md:block">
                <div className="text-xs font-semibold leading-tight text-ink-deep">
                  {currentUser.name}
                </div>
                <div className="text-xs leading-tight text-text-muted">{currentUser.role}</div>
              </div>
              <ChevronDown className="h-4 w-4 text-text-muted" strokeWidth={1.75} />
            </button>

            {isProfileOpen && (
              <div className="absolute right-0 z-50 mt-2 w-60 rounded-2xl border border-app-border bg-white py-1.5 text-xs shadow-[0_12px_28px_rgba(7,23,71,0.12)]">
                <div className="border-b border-app-border px-3.5 py-2.5">
                  <p className="font-semibold text-ink-deep">{currentUser.name}</p>
                  <p className="mt-0.5 text-xs text-text-muted">{currentUser.email}</p>
                  <span className="mt-1.5 inline-block rounded-lg bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                    {currentUser.shift}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsProfileOpen(false);
                    setCurrentScreen('dashboard');
                  }}
                  className="flex w-full cursor-pointer items-center gap-2 px-3.5 py-2 text-left text-text-secondary transition-colors hover:bg-app-canvas hover:text-ink-deep"
                >
                  <ShieldCheck className="h-4 w-4 text-text-muted" strokeWidth={1.75} />
                  <span>Hak akses: {currentUser.role}</span>
                </button>
                <div className="my-1 border-t border-app-border" />
                <button
                  type="button"
                  onClick={() => {
                    setIsProfileOpen(false);
                    logout();
                  }}
                  className="flex w-full cursor-pointer items-center gap-2 px-3.5 py-2 text-left font-medium text-rose-700 transition-colors hover:bg-rose-50"
                >
                  <Lock className="h-4 w-4 text-rose-600" strokeWidth={1.75} />
                  <span>Kunci &amp; keluar sesi</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
