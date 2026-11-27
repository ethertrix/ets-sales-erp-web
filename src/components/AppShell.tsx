'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  CreditCard,
  FileText,
  RefreshCw,
  Users,
  Briefcase,
  ShieldCheck,
  Target,
  Headphones,
  Building2,
  LogOut,
  Menu,
  X,
  Building,
  BarChart3,
  PhoneCall,
  MessageCircle,
  AlertTriangle,
} from 'lucide-react';
import { apiFetch, AuthUser, clearAuthSession, getStoredToken, getStoredUser } from '@/lib/api';

const NAV_ITEMS = [
  { href: '/', label: 'Executive Dashboard', icon: LayoutDashboard, moduleKey: 'dashboard' },
  { href: '/products', label: 'Products & Plans', icon: Package, moduleKey: 'products' },
  { href: '/crm', label: 'CRM & Lead Pipeline', icon: Target, moduleKey: 'crm' },
  { href: '/telecalling', label: 'Telecalling & Follow-Ups', icon: PhoneCall, moduleKey: 'telecalling' },
  { href: '/sales', label: 'Sales & Orders', icon: ShoppingCart, moduleKey: 'sales' },
  { href: '/sales-reports', label: 'Sales Reports & Tasks', icon: BarChart3, moduleKey: 'sales_reports' },
  { href: '/sales-team', label: 'Sales Team & Field Ops', icon: Briefcase, moduleKey: 'sales_team' },
  { href: '/payments', label: 'Payment Portal', icon: CreditCard, moduleKey: 'payments' },
  { href: '/invoices', label: 'Invoices & Receipts', icon: FileText, moduleKey: 'invoices' },
  { href: '/subscriptions', label: 'Subscriptions', icon: RefreshCw, moduleKey: 'subscriptions' },
  { href: '/customers', label: 'Customers (B2B)', icon: Users, moduleKey: 'customers' },
  { href: '/support', label: 'Customer Care & Bot', icon: Headphones, moduleKey: 'support' },
  { href: '/complaints', label: 'Complaints Desk', icon: AlertTriangle, moduleKey: 'complaints' },
  { href: '/whatsapp', label: 'WhatsApp Alerts', icon: MessageCircle, moduleKey: 'whatsapp' },
  { href: '/hr', label: 'HR & Payroll', icon: Building2, moduleKey: 'hr' },
  { href: '/rbac', label: 'RBAC & Access Matrix', icon: ShieldCheck, moduleKey: 'rbac' },
];

type PermMap = Record<string, { canView: boolean; canCreate: boolean; canEdit: boolean; canDelete: boolean }>;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [permissions, setPermissions] = useState<PermMap | null>(null);
  const [ready, setReady] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const token = getStoredToken();
    const storedUser = getStoredUser();
    if (!token || !storedUser) {
      router.replace('/login');
      return;
    }
    setUser(storedUser);
    apiFetch<{ permissions: PermMap }>('/api/rbac/my-permissions')
      .then((res) => setPermissions(res.permissions))
      .catch(() => {})
      .finally(() => setReady(true));
  }, [router]);

  const handleLogout = () => {
    clearAuthSession();
    router.replace('/login');
  };

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-pulse text-sm font-medium text-slate-500">
          Loading Ethertrix ERP...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Mobile Sidebar Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`no-print fixed lg:static inset-y-0 left-0 z-40 w-68 bg-slate-900 text-slate-100 flex flex-col transition-transform duration-200 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center shadow-sm">
              <Building className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-bold text-sm tracking-tight text-white">
                Ethertrix ERP
              </div>
              <div className="text-[11px] text-slate-400">
                Sales &amp; 20-Product Suite
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav aria-label="Main navigation" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.filter((item) => {
            if (!permissions) return item.moduleKey !== 'rbac' || user?.role === 'admin';
            return permissions[item.moduleKey]?.canView ?? true;
          }).map((item) => {
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 bg-slate-950/40">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-medium text-white truncate">
                {user?.name}
              </p>
              <p className="text-xs text-slate-400 capitalize">
                {user?.role.replace('_', ' ')}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs sm:text-sm text-slate-500 font-medium">
              Enterprise Sales, Subscriptions &amp; Payment Portal
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              PostgreSQL Connected
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
