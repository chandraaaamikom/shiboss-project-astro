import React, { lazy, Suspense } from 'react';
import { useAdmin } from '../../context/AdminContext';
import { AdminHeader } from '../../components/admin/AdminHeader';
import { LoginView } from './LoginView';
import { AddEditMenuModal } from './AddEditMenuModal';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const DashboardView = lazy(() => import('./DashboardView').then((module) => ({ default: module.DashboardView })));
const MenuManagementView = lazy(() => import('./MenuManagementView').then((module) => ({ default: module.MenuManagementView })));
const OrderManagementView = lazy(() => import('./OrderManagementView').then((module) => ({ default: module.OrderManagementView })));
const QrisVerificationView = lazy(() => import('./QrisVerificationView').then((module) => ({ default: module.QrisVerificationView })));

export const AdminApp: React.FC = () => {
  const { currentScreen, isAuthenticated, authStatus, adminToast, hideToast } = useAdmin();
  const activeScreen = currentScreen === 'dashboard' ? <DashboardView />
    : currentScreen === 'menu' ? <MenuManagementView />
    : currentScreen === 'orders' ? <OrderManagementView />
    : currentScreen === 'qris' ? <QrisVerificationView />
    : null;

  if (currentScreen !== 'login' && authStatus === 'loading') {
    return <div className="grid min-h-screen place-items-center text-sm text-text-muted">Memeriksa sesi admin...</div>;
  }
  if (currentScreen !== 'login' && authStatus === 'unauthenticated') return null;

  if (authStatus === 'denied' && currentScreen !== 'login') {
    return (
      <main className="grid min-h-screen place-items-center bg-app-canvas p-6 text-center">
        <div className="max-w-md rounded-2xl border border-rose-200 bg-white p-8">
          <h1 className="font-display text-xl font-bold text-ink-deep">Akses admin ditolak</h1>
          <p className="mt-2 text-sm text-text-secondary">Akun ini tidak terdaftar sebagai admin Shi Boss.</p>
          <a className="mt-5 inline-flex rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-hover" href="/admin/login">Kembali ke login</a>
        </div>
      </main>
    );
  }

  const toastBanner = adminToast && (
    <div className="animate-rise-in fixed bottom-5 right-5 z-50">
      <div
        role="status"
        className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium shadow-[0_8px_24px_rgba(7,23,71,0.12)] sm:text-sm ${
          adminToast.type === 'error'
            ? 'border-rose-200 bg-rose-50 text-rose-900'
            : adminToast.type === 'info'
            ? 'border-app-border-strong bg-white text-ink-deep'
            : 'border-emerald-200 bg-emerald-50 text-emerald-900'
        }`}
      >
        {adminToast.type === 'error' ? (
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" strokeWidth={1.75} />
        ) : adminToast.type === 'info' ? (
          <Info className="h-4 w-4 shrink-0 text-brand-blue" strokeWidth={1.75} />
        ) : (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" strokeWidth={1.75} />
        )}
        <span>{adminToast.message}</span>
        <button
          type="button"
          onClick={hideToast}
          className="ml-1 cursor-pointer rounded-md p-0.5 text-text-muted transition-colors hover:bg-black/5 hover:text-ink-deep"
          aria-label="Tutup notifikasi"
        >
          <X className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      </div>
    </div>
  );

  if (currentScreen === 'login' || !isAuthenticated) {
    return (
      <div className="font-sans text-ink-deep antialiased">
        <LoginView />
        {toastBanner}
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-app-canvas font-sans text-ink-deep selection:bg-app-tint selection:text-ink-deep">
      {/* Main content and interactive account controls; Astro owns admin navigation. */}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        {/* Header Bar */}
        <AdminHeader />

        {/* Dynamic Screen Viewport */}
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <Suspense fallback={<div className="py-12 text-sm text-text-muted">Memuat dashboard...</div>}>
            {activeScreen}
          </Suspense>
        </main>
      </div>

      {/* Global Add/Edit Menu Modal */}
      <AddEditMenuModal />

      {/* Global Admin Toast Notifications */}
      {toastBanner}
    </div>
  );
};
