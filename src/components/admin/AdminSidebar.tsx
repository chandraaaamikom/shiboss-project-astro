import React, { useState } from 'react';
import {
  LayoutDashboard,
  UtensilsCrossed,
  Receipt,
  QrCode,
  LogOut,
  X,
  Sparkles,
  Store,
  ChevronRight,
  ShieldAlert,
} from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { MASCOT_MARK_URL } from '../../lib/brand';
import { initials } from '../../lib/format';
import { AdminModal } from './AdminModal';

export const AdminSidebar: React.FC = () => {
  const {
    currentScreen,
    setCurrentScreen,
    isSidebarOpenMobile,
    setIsSidebarOpenMobile,
    currentUser,
    logout,
    pendingOrdersCount,
    pendingQrisCount,
    menuItems,
    setViewMode,
  } = useAdmin();

  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

  const navItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      badge: null,
    },
    {
      id: 'menu',
      label: 'Manajemen Menu',
      icon: UtensilsCrossed,
      badge: menuItems.length.toString(),
      badgeColor: 'bg-slate-100 text-slate-700',
    },
    {
      id: 'orders',
      label: 'Pesanan',
      icon: Receipt,
      badge: pendingOrdersCount > 0 ? `${pendingOrdersCount} Baru` : null,
      badgeColor: 'bg-amber-100 text-amber-900 font-semibold',
    },
    {
      id: 'qris',
      label: 'Pembayaran QRIS',
      icon: QrCode,
      badge: pendingQrisCount > 0 ? `${pendingQrisCount}` : null,
      badgeColor: 'bg-red-100 text-red-700 font-bold',
    },
  ];

  const handleNavClick = (screenId: any) => {
    setCurrentScreen(screenId);
    setIsSidebarOpenMobile(false);
  };

  const confirmLogout = () => {
    setIsLogoutModalOpen(false);
    logout();
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isSidebarOpenMobile && (
        <div
          className="fixed inset-0 z-40 bg-[#071747]/50 lg:hidden backdrop-blur-xs transition-opacity"
          onClick={() => setIsSidebarOpenMobile(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          isSidebarOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Top: Brand Header & Shift Badge */}
        <div>
          <div className="flex items-center justify-between p-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center p-1 overflow-hidden shrink-0">
                <img
                  src={MASCOT_MARK_URL}
                  alt="Logo Shiboss"
                  className="w-full h-full object-contain"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    // Fallback to milk glass icon
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
              </div>
              <div className="leading-tight">
                <span className="block font-display text-base font-bold tracking-tight text-ink-deep">
                  Shi Boss
                </span>
                <span className="block text-xs font-medium text-text-muted">Admin Dashboard</span>
              </div>
            </div>

            {/* Mobile Close Button */}
            <button
              onClick={() => setIsSidebarOpenMobile(false)}
              className="rounded-lg p-1.5 text-text-muted hover:bg-app-surface hover:text-ink-deep lg:hidden"
              aria-label="Tutup navigasi"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Active Shift / Branch Info */}
          <div className="mx-3 mt-3 rounded-xl border border-app-border bg-app-canvas px-3.5 py-2.5">
            <div className="mb-0.5 flex items-center justify-between text-xs text-text-secondary">
              <span className="truncate font-semibold text-ink-deep">{currentUser.outlet}</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-text-muted">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
              <span className="truncate">{currentUser.shift}</span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="mt-2 space-y-1 p-3">
            <div className="px-3 py-1.5 text-xs font-medium text-text-muted">
              Menu utama
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentScreen === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-sm transition-colors ${
                    isActive
                      ? 'bg-app-tint font-semibold text-brand-blue'
                      : 'font-medium text-text-secondary hover:bg-app-surface hover:text-ink-deep'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? 'text-brand-blue' : 'text-text-muted'
                      }`}
                      strokeWidth={1.75}
                    />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span
                      className={`rounded-md px-2 py-0.5 text-xs font-medium tabular-nums ${
                        isActive ? 'bg-white text-brand-blue' : item.badgeColor
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Customer Dine-in Mode Shortcut */}
          <div className="mt-2 px-3">
            <div className="px-3 py-1.5 text-xs font-medium text-text-muted">
              Tautan
            </div>
            <button
              onClick={() => {
                setViewMode('customer');
                setIsSidebarOpenMobile(false);
              }}
              className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-transparent px-3 py-2 text-xs font-medium text-text-secondary transition-colors hover:border-app-border hover:bg-app-canvas hover:text-brand-blue"
            >
              <div className="flex items-center gap-2.5">
                <Store className="h-4 w-4 text-brand-blue" strokeWidth={1.75} />
                <span>Buka web pelanggan</span>
              </div>
              <ChevronRight className="h-3.5 w-3.5 text-text-muted" />
            </button>
          </div>
        </div>

        {/* Bottom: Profile & Logout */}
        <div className="border-t border-app-border bg-app-canvas p-3">
          <div className="mb-2 flex items-center justify-between rounded-xl border border-app-border bg-white p-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-app-tint text-xs font-semibold text-brand-blue">
                {initials(currentUser.name)}
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
              </div>
              <div className="truncate text-left">
                <div className="truncate text-xs font-semibold text-ink-deep">
                  {currentUser.name}
                </div>
                <div className="truncate text-xs text-text-muted">{currentUser.role}</div>
              </div>
            </div>
          </div>

          <button
            onClick={() => setIsLogoutModalOpen(true)}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Keluar dari dashboard</span>
          </button>
        </div>
      </aside>

      {/* Logout Confirmation Modal */}
      <AdminModal
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        title="Konfirmasi keluar sesi"
        description="Pastikan semua verifikasi pembayaran QRIS dan pesanan kasir telah selesai."
        maxWidth="sm"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" strokeWidth={1.75} />
            <span>
              Anda sedang aktif pada <strong>{currentUser.shift}</strong>. Jika keluar, Anda harus memasukkan kredensial admin kembali.
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setIsLogoutModalOpen(false)}
              className="cursor-pointer rounded-xl bg-app-surface px-4 py-2 text-xs font-medium text-text-secondary transition-colors hover:bg-app-tint hover:text-ink-deep"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={confirmLogout}
              className="cursor-pointer rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-700"
            >
              Ya, keluar
            </button>
          </div>
        </div>
      </AdminModal>
    </>
  );
};
