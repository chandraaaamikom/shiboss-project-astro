import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Mail, ShieldAlert, ArrowRight, Loader2 } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { MASCOT_MARK_URL } from '../../lib/brand';

export const LoginView: React.FC = () => {
  const { login, isLoginLoading, loginError } = useAdmin();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: { email?: string; password?: string } = {};

    if (!email.trim()) {
      errors.email = 'Alamat email wajib diisi.';
    } else if (!email.includes('@')) {
      errors.email = 'Format email tidak valid.';
    }

    if (!password) {
      errors.password = 'Kata sandi wajib diisi.';
    } else if (password.length < 4) {
      errors.password = 'Kata sandi minimal 4 karakter.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    await login(email, password);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-app-canvas p-4 sm:p-6">
      <div className="w-full max-w-md">
        {/* Brand Header */}
        <div className="mb-6 text-center">
          <div className="mb-3 inline-flex h-16 w-16 items-center justify-center rounded-2xl border border-app-border bg-white p-2">
            <img
              src={MASCOT_MARK_URL}
              alt="Logo Shi Boss"
              className="h-full w-full object-contain"
              referrerPolicy="no-referrer"
            />
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink-deep">
            Kedai Susu Segar Shi Boss
          </h1>
          <p className="mt-1 text-xs text-text-secondary">
            Panel administrasi dan pengelolaan pesanan kedai
          </p>
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-app-border bg-white p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="font-display text-lg font-semibold text-ink-deep">Masuk ke dashboard</h2>
            <p className="mt-0.5 text-xs text-text-secondary">
              Masukkan kredensial akun kasir atau staf Shi Boss.
            </p>
          </div>

          {loginError && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" strokeWidth={1.75} />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email Field */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink-deep" htmlFor="email-input">
                Email admin / kasir
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-text-muted">
                  <Mail className="h-4 w-4" strokeWidth={1.75} />
                </div>
                <input
                  id="email-input"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                  }}
                  placeholder="nama.kasir@shiboss.id"
                  className={`w-full rounded-xl border py-2.5 pl-9 pr-3.5 text-sm text-ink-deep transition-colors placeholder:text-text-muted focus:outline-none ${
                    fieldErrors.email
                      ? 'border-rose-400 bg-rose-50/20 focus:border-rose-500 focus:ring-1 focus:ring-rose-500'
                      : 'border-app-border-strong bg-white focus:border-brand-blue focus:ring-1 focus:ring-brand-blue'
                  }`}
                  disabled={isLoginLoading}
                />
              </div>
              {fieldErrors.email && (
                <p className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.email}</p>
              )}
            </div>

            {/* Password Field */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="block text-xs font-medium text-ink-deep" htmlFor="password-input">
                  Kata sandi
                </label>
              </div>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-text-muted">
                  <Lock className="h-4 w-4" strokeWidth={1.75} />
                </div>
                <input
                  id="password-input"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                  }}
                  placeholder="••••••••"
                  className={`w-full rounded-xl border py-2.5 pl-9 pr-10 text-sm text-ink-deep transition-colors placeholder:text-text-muted focus:outline-none ${
                    fieldErrors.password
                      ? 'border-rose-400 bg-rose-50/20 focus:border-rose-500 focus:ring-1 focus:ring-rose-500'
                      : 'border-app-border-strong bg-white focus:border-brand-blue focus:ring-1 focus:ring-brand-blue'
                  }`}
                  disabled={isLoginLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 flex cursor-pointer items-center pr-3 text-text-muted transition-colors hover:text-ink-deep"
                  tabIndex={-1}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" strokeWidth={1.75} /> : <Eye className="h-4 w-4" strokeWidth={1.75} />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.password}</p>
              )}
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isLoginLoading}
                className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-blue px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-hover disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoginLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Memverifikasi akun...</span>
                  </>
                ) : (
                  <>
                    <span>Masuk</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Back to Customer Web */}
        <div className="mt-6 text-center">
          <a href="/" className="text-xs font-medium text-text-secondary transition-colors hover:text-brand-blue">
            ← Kembali ke web pesanan
          </a>
        </div>
      </div>
    </div>
  );
};
