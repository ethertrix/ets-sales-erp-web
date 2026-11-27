'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Building,
  Check,
  Clock,
  ExternalLink,
  Globe,
  Headphones,
  LogOut,
  PlayCircle,
  Plus,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { ResponsiveTable } from '@/components/ResponsiveTable';
import { ModalDialog } from '@/components/ModalDialog';
import { ProductThumbnail } from '@/components/ProductThumbnail';
import { API_URL } from '@/lib/api';
import { formatDate, formatINR, statusBadgeClass } from '@/lib/format';

interface Plan {
  id: number;
  name: string;
  description: string;
  monthlyPrice: string;
  annualPrice: string;
  features: string[];
  demoUrl: string | null;
  demoVideoUrl: string | null;
  liveProjects: Array<{ title: string; url: string }>;
}

interface Product {
  id: number;
  code: string;
  name: string;
  category: string;
  parentCategory: string;
  subCategory: string;
  thumbnailUrl: string | null;
  iconName: string;
  shortFocus: string;
  description: string;
  plans: Plan[];
}

interface DemoSession {
  type: 'demo';
  contactName: string;
  companyName: string;
  email: string;
  expiresAt: string;
  accessCode: string;
  products: Product[];
}

interface PermanentData {
  customer: {
    id: number;
    companyName: string;
    contactName: string;
    email: string;
    phone: string;
    city: string;
    state: string;
  };
  orders: Array<{
    id: number;
    orderNumber: string;
    stage: string;
    totalAmount: string;
    paidAmount: string;
    paymentStatus: string;
    createdAt: string;
  }>;
  subscriptions: Array<{
    id: number;
    subscriptionNumber: string;
    productName: string;
    planName: string;
    billingCycle: string;
    unitPrice: string;
    seats: number;
    status: string;
    currentPeriodEnd: string;
    demoUrl: string | null;
    demoVideoUrl: string | null;
  }>;
  payments: Array<{
    id: number;
    paymentNumber: string;
    amount: string;
    method: string;
    gatewayRef: string;
    status: string;
    paidAt: string;
  }>;
  tickets: Array<{
    id: number;
    ticketNumber: string;
    subject: string;
    category: string;
    priority: string;
    status: string;
    createdAt: string;
  }>;
}

export default function CustomerPortalPage() {
  const [mode, setMode] = useState<'loading' | 'demo' | 'permanent' | 'unauthenticated'>('loading');
  const [errorMsg, setErrorMsg] = useState('');
  const [demoSession, setDemoSession] = useState<DemoSession | null>(null);
  const [permData, setPermData] = useState<PermanentData | null>(null);
  const [permTab, setPermTab] = useState<'products' | 'payments' | 'support'>('products');

  // Support ticket modal for permanent customers
  const [tktOpen, setTktOpen] = useState(false);
  const [tSubject, setTSubject] = useState('');
  const [tDesc, setTDesc] = useState('');
  const [tCat, setTCat] = useState('complaint');
  const [tPriority, setTPriority] = useState('medium');

  const loadPermanent = useCallback(async (token: string) => {
    try {
      const res = await fetch(`${API_URL}/api/customer-portal/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Session invalid');
      const data = (await res.json()) as PermanentData;
      setPermData(data);
      setMode('permanent');
    } catch {
      localStorage.removeItem('ets_customer_token');
      setMode('unauthenticated');
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    if (code) {
      fetch(`${API_URL}/api/auth/customer-temp-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessCode: code }),
      })
        .then(async (r) => {
          const d = await r.json();
          if (!r.ok) throw new Error(d.error || 'Access denied');
          setDemoSession(d.session);
          setMode('demo');
        })
        .catch((err) => {
          setErrorMsg(err instanceof Error ? err.message : 'Invalid demo access');
          setMode('unauthenticated');
        });
      return;
    }

    const token = localStorage.getItem('ets_customer_token');
    if (token) {
      loadPermanent(token);
    } else {
      setMode('unauthenticated');
    }
  }, [loadPermanent]);

  const handleRaiseTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('ets_customer_token');
    if (!token) return;
    await fetch(`${API_URL}/api/customer-portal/tickets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        subject: tSubject,
        description: tDesc,
        category: tCat,
        priority: tPriority,
      }),
    });
    if (tCat === 'complaint') {
      await fetch(`${API_URL}/api/customer-portal/complaints`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          subject: tSubject,
          description: tDesc,
          category: 'product_issue',
          priority: tPriority,
        }),
      }).catch(() => {});
    }
    setTktOpen(false);
    setTSubject('');
    setTDesc('');
    await loadPermanent(token);
  };

  if (mode === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading Customer Portal...
      </div>
    );
  }

  if (mode === 'unauthenticated') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-4">
          <h1 className="text-xl font-bold text-slate-900">Customer Portal Access</h1>
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {errorMsg}
            </div>
          )}
          <p className="text-sm text-slate-600">
            Please sign in with your Customer Login or approved 24-hour Demo Access Code.
          </p>
          <div className="flex justify-center gap-3">
            <Link href="/login" className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold">
              Go to Login
            </Link>
            <Link href="/showcase" className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold">
              Open Showcase
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center">
              <Building className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-bold text-slate-900 text-sm">
                {mode === 'demo' ? demoSession?.companyName : permData?.customer.companyName} — Customer Portal
              </div>
              <div className="text-xs text-slate-500">
                {mode === 'demo'
                  ? `24h Approved Demo Access • ${demoSession?.contactName}`
                  : `Permanent Customer Account • ${permData?.customer.contactName}`}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {mode === 'demo' && demoSession && (
              <span className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800 inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                Expires: {new Date(demoSession.expiresAt).toLocaleString()}
              </span>
            )}
            {mode === 'permanent' && (
              <span className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" /> Always Valid Account
              </span>
            )}
            <Link
              href="/login"
              onClick={() => localStorage.removeItem('ets_customer_token')}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1"
            >
              <LogOut className="w-3.5 h-3.5" /> Exit
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {mode === 'demo' && demoSession && (
          <>
            <div className="p-5 rounded-2xl bg-indigo-950 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-xl font-bold">
                  Your Curated Product Demo Portal ({demoSession.products.length} Product{demoSession.products.length === 1 ? '' : 's'})
                </h1>
                <p className="text-xs text-indigo-200 mt-1">
                  Showing only the products &amp; plans selected for your evaluation, with demo videos and live links.
                </p>
              </div>
              <Link href="/showcase" className="px-4 py-2 rounded-xl bg-indigo-600 text-xs font-semibold hover:bg-indigo-500 inline-flex items-center gap-1.5 self-start">
                <Send className="w-3.5 h-3.5" /> Send Product Interest
              </Link>
            </div>

            <div className="space-y-6">
              {demoSession.products.map((prod) => (
                <div key={prod.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                    <ProductThumbnail
                      code={prod.code}
                      name={prod.name}
                      iconName={prod.iconName}
                      thumbnailUrl={prod.thumbnailUrl}
                      parentCategory={prod.parentCategory}
                    />
                    <div className="md:col-span-2">
                      <h2 className="text-lg font-bold text-slate-900">{prod.name}</h2>
                      <p className="text-xs font-semibold text-indigo-600">{prod.shortFocus}</p>
                      <p className="text-xs text-slate-600 mt-1">{prod.description}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                    {prod.plans.map((pl) => (
                      <div key={pl.id} className="rounded-xl border border-slate-200 p-4 space-y-3 bg-slate-50/50">
                        <div>
                          <div className="font-bold text-sm text-slate-900">{pl.name}</div>
                          <div className="text-base font-bold text-indigo-700 mt-1">
                            {formatINR(pl.annualPrice)}/yr <span className="text-xs font-normal text-slate-500">({formatINR(pl.monthlyPrice)}/mo)</span>
                          </div>
                        </div>
                        <ul className="space-y-1">
                          {pl.features.map((f) => (
                            <li key={f} className="text-xs text-slate-700 flex items-center gap-1.5">
                              <Check className="w-3.5 h-3.5 text-emerald-600" /> {f}
                            </li>
                          ))}
                        </ul>
                        <div className="space-y-1.5 pt-2 border-t border-slate-200">
                          {pl.demoVideoUrl && (
                            <a href={pl.demoVideoUrl} target="_blank" rel="noreferrer" className="w-full py-1.5 px-3 rounded-lg bg-indigo-600 text-white text-xs font-semibold flex items-center justify-between">
                              <span className="inline-flex items-center gap-1.5"><PlayCircle className="w-3.5 h-3.5" /> Watch Demo Video</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          {pl.demoUrl && (
                            <a href={pl.demoUrl} target="_blank" rel="noreferrer" className="w-full py-1.5 px-3 rounded-lg bg-emerald-600 text-white text-xs font-semibold flex items-center justify-between">
                              <span className="inline-flex items-center gap-1.5"><Globe className="w-3.5 h-3.5" /> Open Live Demo</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          {(pl.liveProjects ?? []).map((lp, idx) => (
                            <a key={idx} href={lp.url} target="_blank" rel="noreferrer" className="block text-xs text-indigo-700 hover:underline">
                              Live Project: {lp.title}
                            </a>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {mode === 'permanent' && permData && (
          <>
            <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
              <button
                type="button"
                onClick={() => setPermTab('products')}
                className={`px-4 py-2 rounded-xl text-xs font-semibold ${permTab === 'products' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}
              >
                Purchased Products &amp; Subscriptions ({permData.subscriptions.length})
              </button>
              <button
                type="button"
                onClick={() => setPermTab('payments')}
                className={`px-4 py-2 rounded-xl text-xs font-semibold ${permTab === 'payments' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}
              >
                Orders &amp; Payment History ({permData.payments.length})
              </button>
              <button
                type="button"
                onClick={() => setPermTab('support')}
                className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 ${permTab === 'support' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}
              >
                <Headphones className="w-3.5 h-3.5" /> Customer Support ({permData.tickets.length})
              </button>
            </div>

            {permTab === 'products' && (
              <ResponsiveTable
                caption="Purchased products and subscriptions"
                headers={['Sub #', 'Product & Plan', 'Cycle / Seats', 'Status', 'Renewal Date', 'Links']}
              >
                {permData.subscriptions.map((s) => (
                  <tr key={s.id}>
                    <th>{s.subscriptionNumber}</th>
                    <td data-label="Product & Plan">
                      <div className="font-semibold text-slate-900">{s.productName}</div>
                      <div className="text-xs text-slate-500">{s.planName}</div>
                    </td>
                    <td data-label="Cycle / Seats" className="capitalize">
                      {s.billingCycle} • {s.seats} seat(s)
                    </td>
                    <td data-label="Status">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium border capitalize ${statusBadgeClass(s.status)}`}>
                        {s.status}
                      </span>
                    </td>
                    <td data-label="Renewal Date">{formatDate(s.currentPeriodEnd)}</td>
                    <td data-label="Links" className="text-xs space-x-2">
                      {s.demoUrl && <a href={s.demoUrl} target="_blank" rel="noreferrer" className="text-indigo-600 underline">App Link</a>}
                      {s.demoVideoUrl && <a href={s.demoVideoUrl} target="_blank" rel="noreferrer" className="text-emerald-600 underline">Video</a>}
                    </td>
                  </tr>
                ))}
              </ResponsiveTable>
            )}

            {permTab === 'payments' && (
              <div className="space-y-6">
                <ResponsiveTable
                  caption="Sales orders"
                  headers={['Order #', 'Stage', 'Total', 'Paid', 'Payment Status', 'Date']}
                >
                  {permData.orders.map((o) => (
                    <tr key={o.id}>
                      <th>{o.orderNumber}</th>
                      <td data-label="Stage" className="capitalize">{o.stage}</td>
                      <td data-label="Total" className="font-semibold">{formatINR(o.totalAmount)}</td>
                      <td data-label="Paid" className="text-emerald-700 font-semibold">{formatINR(o.paidAmount)}</td>
                      <td data-label="Payment Status">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium border capitalize ${statusBadgeClass(o.paymentStatus)}`}>
                          {o.paymentStatus}
                        </span>
                      </td>
                      <td data-label="Date">{formatDate(o.createdAt)}</td>
                    </tr>
                  ))}
                </ResponsiveTable>

                <ResponsiveTable
                  caption="Payment receipts"
                  headers={['Payment #', 'Amount', 'Method', 'Reference', 'Status', 'Date']}
                >
                  {permData.payments.map((p) => (
                    <tr key={p.id}>
                      <th>{p.paymentNumber}</th>
                      <td data-label="Amount" className="font-semibold text-emerald-700">{formatINR(p.amount)}</td>
                      <td data-label="Method" className="uppercase text-xs">{p.method}</td>
                      <td data-label="Reference" className="font-mono text-xs">{p.gatewayRef}</td>
                      <td data-label="Status">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium border capitalize ${statusBadgeClass(p.status)}`}>
                          {p.status}
                        </span>
                      </td>
                      <td data-label="Date">{formatDate(p.paidAt)}</td>
                    </tr>
                  ))}
                </ResponsiveTable>
              </div>
            )}

            {permTab === 'support' && (
              <div className="space-y-4">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setTktOpen(true)}
                    className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" /> Raise Support Ticket / Complaint
                  </button>
                </div>

                <ResponsiveTable
                  caption="Customer support tickets"
                  headers={['Ticket #', 'Subject', 'Category', 'Priority', 'Status', 'Created']}
                >
                  {permData.tickets.map((t) => (
                    <tr key={t.id}>
                      <th>{t.ticketNumber}</th>
                      <td data-label="Subject" className="font-medium text-slate-900">{t.subject}</td>
                      <td data-label="Category" className="capitalize text-xs">{t.category}</td>
                      <td data-label="Priority">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium border capitalize ${statusBadgeClass(t.priority)}`}>
                          {t.priority}
                        </span>
                      </td>
                      <td data-label="Status">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium border capitalize ${statusBadgeClass(t.status)}`}>
                          {t.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td data-label="Created">{formatDate(t.createdAt)}</td>
                    </tr>
                  ))}
                </ResponsiveTable>
              </div>
            )}
          </>
        )}
      </main>

      <ModalDialog open={tktOpen} onClose={() => setTktOpen(false)} title="Raise Support Ticket">
        <form onSubmit={handleRaiseTicket} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Subject *</label>
            <input className="erp-input" required value={tSubject} onChange={(e) => setTSubject(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select className="erp-input" value={tCat} onChange={(e) => setTCat(e.target.value)}>
                <option value="complaint">Complaint</option>
                <option value="bug">Technical Issue</option>
                <option value="billing">Billing</option>
                <option value="onboarding">Onboarding</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
              <select className="erp-input" value={tPriority} onChange={(e) => setTPriority(e.target.value)}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description *</label>
            <textarea className="erp-input" rows={3} required value={tDesc} onChange={(e) => setTDesc(e.target.value)} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setTktOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Submit Ticket</button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
