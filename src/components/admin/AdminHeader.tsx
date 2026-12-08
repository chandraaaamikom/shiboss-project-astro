import React, { useState, useRef, useEffect } from 'react';
import {
  Bell,
  ChevronDown,
  ShieldCheck,
  Lock,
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
        return { page: 'Pesanan Dine-In' };
      case 'qris':
        return { page: 'Pembayaran QRIS' };
      default:
        return { page: 'Dashboard' };
    }
  };

  const { page } = getBreadcrumbs();

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
      {/* Main Header Row */}
      <div className="px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
        {/* Left: Breadcrumb */}
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500 min-w-0">
          <span className="hidden sm:inline">Shiboss Admin</span>
          <span className="hidden text-slate-300 sm:inline">/</span>
          <span className="truncate font-semibold text-[#003d9b]">{page}</span>
        </div>

        {/* Right: Actions, Notifications & Profile */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Notifications Popover */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => {
                setIsNotifOpen(!isNotifOpen);
                if (!isNotifOpen && unreadCount > 0) {
                  markNotificationsAsRead();
                }
              }}
              className="relative p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors"
              aria-label="Pemberitahuan operasional"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-rose-600 rounded-full border-2 border-white" />
              )}
            </button>

            {isNotifOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-88 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
                  <span className="text-xs font-bold text-[#071747]">Pemberitahuan Sistem</span>
                  <span className="text-xs text-slate-500">{notifications.length} terkini</span>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-slate-50">
                  {notifications.map((notif) => (
                    <div
                      key={notif.id}
                      onClick={() => {
                        setIsNotifOpen(false);
                        if (notif.title.includes('QRIS')) setCurrentScreen('qris');
                        else setCurrentScreen('orders');
                      }}
                      className="p-3 hover:bg-[#faf8ff] cursor-pointer transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-medium text-slate-800 leading-snug">
                          {notif.title}
                        </p>
                        {!notif.read && (
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0 mt-1" />
                        )}
                      </div>
                      <span className="mt-1 block text-xs text-slate-400">{notif.time}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Profile Dropdown */}
          <div className="relative" ref={profileRef}>
            <button
              onClick={() => setIsProfileOpen(!isProfileOpen)}
              className="flex items-center gap-2 p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors"
            >
              <div className="w-6 h-6 rounded-full bg-blue-100 text-[#003d9b] text-xs font-bold flex items-center justify-center shrink-0">
                {initials(currentUser.name)}
              </div>
              <div className="hidden text-left md:block">
                <div className="text-xs font-bold leading-tight text-[#071747]">
                  {currentUser.name}
                </div>
                <div className="text-xs leading-tight text-slate-500">{currentUser.role}</div>
              </div>
              <ChevronDown className="h-4 w-4 text-slate-400" />
            </button>

            {isProfileOpen && (
              <div className="absolute right-0 z-50 mt-2 w-60 rounded-xl border border-slate-200 bg-white py-1.5 text-xs shadow-xl">
                <div className="border-b border-slate-100 px-3.5 py-2.5">
                  <p className="font-bold text-[#071747]">{currentUser.name}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{currentUser.email}</p>
                  <span className="mt-1.5 inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                    {currentUser.shift}
                  </span>
                </div>
                <button
                  onClick={() => {
                    setIsProfileOpen(false);
                    setCurrentScreen('dashboard');
                  }}
                  className="w-full text-left px-3.5 py-2 hover:bg-slate-50 flex items-center gap-2 text-slate-700"
                >
                  <ShieldCheck className="w-4 h-4 text-slate-400" />
                  <span>Hak Akses: {currentUser.role}</span>
                </button>
                <div className="border-t border-slate-100 my-1" />
                <button
                  onClick={() => {
                    setIsProfileOpen(false);
                    logout();
                  }}
                  className="w-full text-left px-3.5 py-2 hover:bg-rose-50 text-rose-700 font-medium flex items-center gap-2"
                >
                  <Lock className="w-4 h-4 text-rose-500" />
                  <span>Kunci & Keluar Sesi</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
