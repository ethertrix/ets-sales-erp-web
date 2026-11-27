'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Building, ExternalLink, Eye, EyeOff, KeyRound, Lock, Mail } from 'lucide-react';
import { API_URL, setAuthSession, type AuthUser } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [loginMode, setLoginMode] = useState<'staff' | 'customer'>('staff');
  const [email, setEmail] = useState('admin@ethertrix.com');
  const [password, setPassword] = useState('Admin@123');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [tempCode, setTempCode] = useState('');
  const [tempError, setTempError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (loginMode === 'customer') {
        const res = await fetch(`${API_URL}/api/auth/customer-login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Customer sign in failed');
        localStorage.setItem('ets_customer_token', data.token);
        router.replace('/customer-portal');
        return;
      }

      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Sign in failed');
      }
      setAuthSession(data.token, data.user as AuthUser);
      router.replace('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail: string, demoPass: string) => {
    setLoginMode('staff');
    setEmail(demoEmail);
    setPassword(demoPass);
  };

  const handleTempLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setTempError('');
    try {
      const res = await fetch(`${API_URL}/api/auth/customer-temp-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessCode: tempCode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Invalid temporary access code');
      router.push(`/customer-portal?code=${encodeURIComponent(data.session.accessCode)}`);
    } catch (err) {
      setTempError(err instanceof Error ? err.message : 'Invalid code');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 p-7 sm:p-8 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-indigo-600 flex items-center justify-center shadow">
            <Building className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Ethertrix Sales ERP
            </h1>
            <p className="text-xs text-slate-500">
              20-Product Suite • Sales, Billing &amp; Payments
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100">
          <button
            type="button"
            onClick={() => {
              setLoginMode('staff');
              setEmail('admin@ethertrix.com');
              setPassword('Admin@123');
            }}
            className={`py-2 rounded-lg text-xs font-semibold ${loginMode === 'staff' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}
          >
            Staff / Admin Login
          </button>
          <button
            type="button"
            onClick={() => {
              setLoginMode('customer');
              setEmail('');
              setPassword('');
            }}
            className={`py-2 rounded-lg text-xs font-semibold ${loginMode === 'customer' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}
          >
            Customer Login (Always Valid)
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Work Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="username"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                required
                className="erp-input pl-10"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                className="erp-input pl-10 pr-11"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-500 hover:text-slate-800"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-indigo-600 text-white font-semibold text-sm hover:bg-indigo-700 transition-colors disabled:opacity-60"
          >
            {loading ? 'Signing in...' : 'Sign in to ERP Portal'}
          </button>
        </form>

        {/* Open Showcase Link (No Login Required) */}
        <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 space-y-2">
          <Link
            href="/showcase"
            className="flex items-center justify-between text-xs font-bold text-indigo-700 hover:text-indigo-900"
          >
            <span>Open Product Showcase, Live Demos &amp; Projects (No Login Required)</span>
            <ExternalLink className="w-4 h-4 shrink-0" />
          </Link>
          <form onSubmit={handleTempLogin} className="flex gap-2 pt-1 border-t border-indigo-200/70">
            <div className="relative flex-1">
              <KeyRound className="w-3.5 h-3.5 text-indigo-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="24h Customer Access Code (e.g. CUST-...)"
                className="w-full pl-8 pr-2 py-1.5 rounded-lg border border-indigo-200 bg-white text-xs text-slate-800"
                value={tempCode}
                onChange={(e) => setTempCode(e.target.value)}
              />
            </div>
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
            >
              Enter
            </button>
          </form>
          {tempError && <p className="text-[11px] text-rose-600 font-medium">{tempError}</p>}
        </div>

        <div className="pt-4 border-t border-slate-200 space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Quick Demo Accounts
          </p>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('admin@ethertrix.com', 'Admin@123')}
              className="px-2.5 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Admin
            </button>
            <button
              type="button"
              onClick={() => fillDemo('sales@ethertrix.com', 'Sales@123')}
              className="px-2.5 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Sales Mgr
            </button>
            <button
              type="button"
              onClick={() => fillDemo('finance@ethertrix.com', 'Finance@123')}
              className="px-2.5 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Finance
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
