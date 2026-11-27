'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Building,
  Check,
  ExternalLink,
  Globe,
  LogIn,
  MessageSquare,
  Search,
  Send,
  Sparkles,
} from 'lucide-react';
import { ModalDialog } from '@/components/ModalDialog';
import { ProductThumbnail } from '@/components/ProductThumbnail';
import { API_URL } from '@/lib/api';
import { formatINR } from '@/lib/format';

interface LiveProject {
  title: string;
  url: string;
  client?: string;
}

interface Plan {
  id: number;
  productId: number;
  name: string;
  code: string;
  description: string;
  monthlyPrice: string;
  quarterlyPrice: string;
  annualPrice: string;
  setupFee: string;
  maxUsers: number;
  maxBranches: number;
  features: string[];
  demoUrl: string | null;
  liveProjects: LiveProject[];
  isPopular: boolean;
}

interface Product {
  id: number;
  code: string;
  name: string;
  category: string;
  parentCategory: string;
  subCategory: string;
  platformTags: string[];
  thumbnailUrl: string | null;
  iconName: string;
  shortFocus: string;
  description: string;
  modules: string[];
  plans: Plan[];
}

const PARENT_CATEGORIES = ['Web Application', 'Website', 'Mobile Application', 'Desktop / POS', 'SaaS Platform'];

export default function PublicShowcasePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedParentCat, setSelectedParentCat] = useState('all');
  const [search, setSearch] = useState('');
  const [billingView, setBillingView] = useState<'monthly' | 'quarterly' | 'annual'>('annual');
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);

  // Temp Customer Session
  const [tempSession, setTempSession] = useState<{
    contactName: string;
    companyName: string;
    email: string;
    expiresAt: string;
  } | null>(null);

  // Inquiry Modal
  const [inqModalOpen, setInqModalOpen] = useState(false);
  const [inqProductId, setInqProductId] = useState<string>('');
  const [inqPlanId, setInqPlanId] = useState<string>('');
  const [inqTargetTeam, setInqTargetTeam] = useState<'admin' | 'sales' | 'customer_care'>('sales');
  const [inqName, setInqName] = useState('');
  const [inqCompany, setInqCompany] = useState('');
  const [inqEmail, setInqEmail] = useState('');
  const [inqPhone, setInqPhone] = useState('');
  const [inqMessage, setInqMessage] = useState('');
  const [inqSent, setInqSent] = useState('');
  const [sendingInq, setSendingInq] = useState(false);

  // On-Demand Demo Request Modal
  const [demoTarget, setDemoTarget] = useState<{ product: Product; plan: Plan } | null>(null);
  const [drSent, setDrSent] = useState('');
  const [drSending, setDrSending] = useState(false);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/products`);
      const data = await res.json();
      setProducts(data.products ?? []);
      setCategories(data.categories ?? []);
      if (data.products?.[0]) {
        setInqProductId(String(data.products[0].id));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const code = params.get('code');
      if (code) {
        fetch(`${API_URL}/api/auth/customer-temp-login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ accessCode: code }),
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => {
            if (d?.session) {
              setTempSession(d.session);
              setInqName(d.session.contactName);
              setInqCompany(d.session.companyName);
              setInqEmail(d.session.email);
            }
          })
          .catch(() => {});
      }
    }
  }, [loadCatalog]);

  const openInquiryFor = (prod?: Product, plan?: Plan) => {
    if (prod) setInqProductId(String(prod.id));
    if (plan) setInqPlanId(String(plan.id));
    else setInqPlanId('');
    setInqSent('');
    setInqModalOpen(true);
  };

  const handleSendInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendingInq(true);
    setInqSent('');
    try {
      const res = await fetch(`${API_URL}/api/public/inquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderName: inqName,
          senderEmail: inqEmail,
          senderPhone: inqPhone,
          companyName: inqCompany,
          productId: inqProductId ? Number(inqProductId) : null,
          planId: inqPlanId ? Number(inqPlanId) : null,
          targetTeam: inqTargetTeam,
          message: inqMessage,
          source: tempSession ? 'temp_portal' : 'open_showcase',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send inquiry');
      setInqSent(`Message sent (${data.inquiry.inquiryNumber}) to ${inqTargetTeam.replace('_', ' ').toUpperCase()} team!`);
      setInqMessage('');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to send inquiry');
    } finally {
      setSendingInq(false);
    }
  };

  const handleRequestDemo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!demoTarget) return;
    setDrSending(true);
    setDrSent('');
    try {
      const res = await fetch(`${API_URL}/api/public/demo-requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requesterName: inqName,
          requesterEmail: inqEmail,
          requesterPhone: inqPhone,
          companyName: inqCompany,
          productId: demoTarget.product.id,
          planId: demoTarget.plan.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to request demo');
      setDrSent(`Demo request ${data.demoRequest.requestNumber} submitted! Admin/Sales will share your live demo link shortly.`);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to request demo');
    } finally {
      setDrSending(false);
    }
  };

  const filtered = products.filter((p) => {
    const matchCat = selectedCategory === 'all' || p.category.toLowerCase() === selectedCategory.toLowerCase();
    const matchParent =
      selectedParentCat === 'all' ||
      p.parentCategory === selectedParentCat ||
      (p.platformTags ?? []).includes(selectedParentCat);
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.shortFocus.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      (p.subCategory ?? '').toLowerCase().includes(q);
    return matchCat && matchParent && matchSearch;
  });

  const planPrice = (plan: Plan) =>
    billingView === 'monthly'
      ? plan.monthlyPrice
      : billingView === 'quarterly'
        ? plan.quarterlyPrice
        : plan.annualPrice;

  const selectedInqProduct = products.find((p) => String(p.id) === inqProductId);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Public Topbar */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center">
              <Building className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-bold text-slate-900 text-sm">Ethertrix ERP Open Showcase</div>
              <div className="text-xs text-slate-500">Live Product Demos, Client Projects &amp; Direct Inquiry</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {tempSession && (
              <span className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                Temp Access: {tempSession.companyName} (Valid until {new Date(tempSession.expiresAt).toLocaleString()})
              </span>
            )}
            <button
              type="button"
              onClick={() => openInquiryFor()}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 inline-flex items-center gap-1.5"
            >
              <MessageSquare className="w-4 h-4" /> Send Product Interest
            </button>
            <Link
              href="/login"
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
            >
              <LogIn className="w-4 h-4" /> Staff / ERP Login
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300 uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" /> Public Product Portal • No Login Required
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold mt-1">
            Explore {products.length} Industry ERP &amp; CRM Suites
          </h1>
          <p className="text-sm text-slate-300 mt-1 max-w-2xl">
            Inspect plan-specific live demos, browse deployed client projects, and send product inquiries directly to Admin, Sales, or Customer Care.
          </p>
        </div>

        {/* Sticky Filter + Billing Cycle Bar */}
        <div className="sticky top-[65px] z-10 bg-slate-50/95 backdrop-blur py-3 border-b border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1 shadow-xs">
              {(['monthly', 'quarterly', 'annual'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setBillingView(c)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                    billingView === c ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {c === 'annual' ? 'Annual (20% Off)' : c === 'quarterly' ? 'Quarterly (8% Off)' : 'Monthly'}
                </button>
              ))}
            </div>
            <span className="text-xs font-medium text-slate-500">
              Showing {filtered.length} of {products.length} products
            </span>
          </div>

          <div role="search" className="w-full flex flex-col md:flex-row gap-3">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                placeholder="Search products, sub-categories, or capabilities..."
                className="erp-input pl-10 w-full"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              className="erp-input md:w-52 shrink-0"
              value={selectedParentCat}
              onChange={(e) => setSelectedParentCat(e.target.value)}
            >
              <option value="all">All Platforms</option>
              {PARENT_CATEGORIES.map((pc) => (
                <option key={pc} value={pc}>{pc}</option>
              ))}
            </select>
            <select
              className="erp-input md:w-56 shrink-0"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              <option value="all">All Industries ({products.length})</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-52 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filtered.map((p) => {
              const firstPlan = p.plans[0];
              return (
                <article key={p.id} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between shadow-xs">
                  <div className="space-y-3">
                    <ProductThumbnail
                      code={p.code}
                      name={p.name}
                      iconName={p.iconName}
                      thumbnailUrl={p.thumbnailUrl}
                      parentCategory={p.parentCategory}
                    />
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-semibold">{p.category}</span>
                      {p.subCategory && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-medium">{p.subCategory}</span>
                      )}
                      {(p.platformTags ?? []).map((tag) => (
                        <span key={tag} className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold">{tag}</span>
                      ))}
                    </div>
                    <p className="text-xs font-semibold text-indigo-600">{p.shortFocus}</p>
                    <p className="text-xs text-slate-600 line-clamp-2">{p.description}</p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] text-slate-500 block">Starts at ({billingView})</span>
                      <span className="text-base font-bold text-slate-900">
                        {firstPlan ? formatINR(planPrice(firstPlan)) : 'Custom'}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => openInquiryFor(p)}
                        className="px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100"
                      >
                        Inquire
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveProduct(p)}
                        className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-indigo-600"
                      >
                        Demos &amp; Plans ({p.plans.length})
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Product Plans, Demo Links & Live Projects Modal */}
      <ModalDialog
        open={Boolean(activeProduct)}
        onClose={() => setActiveProduct(null)}
        title={activeProduct ? `${activeProduct.name} — Plans, Demos & Live Projects` : ''}
        subtitle={activeProduct ? `${activeProduct.code} • ${activeProduct.category}` : ''}
      >
        {activeProduct && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {activeProduct.plans.map((plan) => (
              <div key={plan.id} className="rounded-2xl border border-slate-200 p-4 flex flex-col justify-between bg-white">
                <div>
                  <h2 className="font-bold text-slate-900 text-sm">{plan.name}</h2>
                  <p className="text-xs text-slate-500 mt-1">{plan.description}</p>
                  <div className="text-xl font-bold text-slate-900 mt-3 pb-3 border-b border-slate-100">
                    {formatINR(planPrice(plan))}
                    <span className="text-xs font-normal text-slate-500">/{billingView}</span>
                  </div>

                  <ul className="mt-3 space-y-1.5">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-1.5 text-xs text-slate-700">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Plan-Specific Demo Link & Previous Live Projects */}
                  <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
                    {plan.demoUrl ? (
                      <a
                        href={plan.demoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="w-full py-2 px-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between hover:bg-emerald-100"
                      >
                        <span className="inline-flex items-center gap-1.5"><Globe className="w-3.5 h-3.5" /> Launch Plan Demo</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          const p = activeProduct;
                          setActiveProduct(null);
                          setDrSent('');
                          setDemoTarget({ product: p, plan });
                        }}
                        className="w-full py-2 px-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold flex items-center justify-between hover:bg-amber-100"
                      >
                        <span>Request On-Demand Demo Link</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {plan.liveProjects && plan.liveProjects.length > 0 && (
                      <div className="space-y-1">
                        <div className="text-[11px] font-semibold text-slate-500 uppercase">Live Client Projects</div>
                        {plan.liveProjects.map((lp, idx) => (
                          <a
                            key={idx}
                            href={lp.url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-indigo-700 hover:bg-indigo-50"
                          >
                            <span className="truncate">{lp.title}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const p = activeProduct;
                    setActiveProduct(null);
                    openInquiryFor(p, plan);
                  }}
                  className="mt-4 w-full py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                >
                  Express Interest in {plan.name}
                </button>
              </div>
            ))}
          </div>
        )}
      </ModalDialog>

      {/* Send Product Interest Modal */}
      <ModalDialog
        open={inqModalOpen}
        onClose={() => setInqModalOpen(false)}
        title="Send Product Interest / Inquiry"
        subtitle="Route your message directly to Admin, Sales Team, or Customer Care"
      >
        <form onSubmit={handleSendInquiry} className="space-y-4">
          {inqSent && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
              {inqSent}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Your Name *</label>
              <input className="erp-input" required value={inqName} onChange={(e) => setInqName(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Company / Organization *</label>
              <input className="erp-input" required value={inqCompany} onChange={(e) => setInqCompany(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
              <input className="erp-input" type="email" required value={inqEmail} onChange={(e) => setInqEmail(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone *</label>
              <input className="erp-input" required value={inqPhone} onChange={(e) => setInqPhone(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Product</label>
              <select className="erp-input" value={inqProductId} onChange={(e) => { setInqProductId(e.target.value); setInqPlanId(''); }}>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Plan (Optional)</label>
              <select className="erp-input" value={inqPlanId} onChange={(e) => setInqPlanId(e.target.value)}>
                <option value="">Any Plan</option>
                {(selectedInqProduct?.plans ?? []).map((pl) => <option key={pl.id} value={pl.id}>{pl.name}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Send To Team *</label>
            <select className="erp-input" value={inqTargetTeam} onChange={(e) => setInqTargetTeam(e.target.value as typeof inqTargetTeam)}>
              <option value="sales">Sales Team (Pricing &amp; Live Demo)</option>
              <option value="admin">Admin (Enterprise / Partnership)</option>
              <option value="customer_care">Customer Care (Support / Onboarding)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Message *</label>
            <textarea className="erp-input" rows={3} required placeholder="Tell us your requirements, branch count, or preferred demo slot..." value={inqMessage} onChange={(e) => setInqMessage(e.target.value)} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setInqModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm">Close</button>
            <button type="submit" disabled={sendingInq} className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold inline-flex items-center gap-1.5">
              <Send className="w-4 h-4" /> {sendingInq ? 'Sending...' : 'Send Inquiry'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Request On-Demand Demo Modal */}
      <ModalDialog
        open={Boolean(demoTarget)}
        onClose={() => setDemoTarget(null)}
        title={demoTarget ? `Request On-Demand Demo — ${demoTarget.product.name}` : ''}
        subtitle={demoTarget ? `Plan: ${demoTarget.plan.name}` : ''}
      >
        <form onSubmit={handleRequestDemo} className="space-y-4">
          {drSent && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
              {drSent}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Your Name *</label>
              <input className="erp-input" required value={inqName} onChange={(e) => setInqName(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Company *</label>
              <input className="erp-input" required value={inqCompany} onChange={(e) => setInqCompany(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
              <input className="erp-input" type="email" required value={inqEmail} onChange={(e) => setInqEmail(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone *</label>
              <input className="erp-input" required value={inqPhone} onChange={(e) => setInqPhone(e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setDemoTarget(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm">Close</button>
            <button type="submit" disabled={drSending} className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">
              {drSending ? 'Submitting...' : 'Request Demo Link'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
