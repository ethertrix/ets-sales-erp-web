'use client';

import { useCallback, useEffect, useState } from 'react';
import { Check, ExternalLink, Globe, Layers, Pencil, Plus, Search, Share2, ShoppingCart, Trash2, Users, Building2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ModalDialog } from '@/components/ModalDialog';
import { ProductThumbnail } from '@/components/ProductThumbnail';
import { NewSaleModal, type CustomerOption } from '@/components/NewSaleModal';
import { apiFetch } from '@/lib/api';
import { formatINR, statusBadgeClass } from '@/lib/format';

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
  slug: string;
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

interface DemoRequest {
  id: number;
  requestNumber: string;
  requesterName: string;
  requesterEmail: string;
  requesterPhone: string;
  companyName: string;
  productName: string;
  planName: string;
  defaultDemoUrl: string;
  sharedDemoUrl: string | null;
  status: string;
}

const PARENT_CATEGORIES = ['Web Application', 'Website', 'Mobile Application', 'Desktop / POS', 'SaaS Platform'];

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedParentCat, setSelectedParentCat] = useState('all');
  const [search, setSearch] = useState('');
  const [billingView, setBillingView] = useState<'monthly' | 'quarterly' | 'annual'>('annual');
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [saleTarget, setSaleTarget] = useState<{ productId: number; planId: number } | null>(null);
  const [addProdOpen, setAddProdOpen] = useState(false);
  const [demoReqOpen, setDemoReqOpen] = useState(false);
  const [demoRequests, setDemoRequests] = useState<DemoRequest[]>([]);
  const [shareDemoInputs, setShareDemoInputs] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);

  // Add Product form state (supports multiple plans)
  const [newCode, setNewCode] = useState('ERP-21');
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('Retail & Services');
  const [newParentCat, setNewParentCat] = useState('Web Application');
  const [newSubCat, setNewSubCat] = useState('Vertical ERP');
  const [newTags, setNewTags] = useState<string[]>(['Web Application', 'Mobile Application']);
  const [newThumbUrl, setNewThumbUrl] = useState('');
  const [newFocus, setNewFocus] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newModules, setNewModules] = useState('Inventory, Billing, Reports');
  const [draftPlans, setDraftPlans] = useState<
    Array<{
      name: string;
      monthlyPrice: string;
      setupFee: string;
      maxUsers: string;
      maxBranches: string;
      features: string;
      isPopular: boolean;
    }>
  >([
    {
      name: 'Starter',
      monthlyPrice: '1999',
      setupFee: '2000',
      maxUsers: '5',
      maxBranches: '1',
      features: 'Core Modules, GST Billing, Email Support',
      isPopular: false,
    },
    {
      name: 'Growth',
      monthlyPrice: '3999',
      setupFee: '4000',
      maxUsers: '15',
      maxBranches: '3',
      features: 'All Starter Features, Multi-Branch, Priority Support',
      isPopular: true,
    },
  ]);
  const [creatingProduct, setCreatingProduct] = useState(false);

  // Add / Edit Plan on Existing Product state
  const [showAddPlanForm, setShowAddPlanForm] = useState(false);
  const [editingPlanId, setEditingPlanId] = useState<number | null>(null);
  const [epName, setEpName] = useState('');
  const [epMonthly, setEpMonthly] = useState('2999');
  const [epSetup, setEpSetup] = useState('2500');
  const [epUsers, setEpUsers] = useState('10');
  const [epBranches, setEpBranches] = useState('2');
  const [epFeatures, setEpFeatures] = useState('Advanced Reports, API Access');
  const [epDemoUrl, setEpDemoUrl] = useState('');
  const [epDemoVideoUrl, setEpDemoVideoUrl] = useState('');
  const [epLiveProjectsText, setEpLiveProjectsText] = useState('');
  const [epPopular, setEpPopular] = useState(false);
  const [addingPlan, setAddingPlan] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [prodRes, custRes, drRes] = await Promise.all([
        apiFetch<{ products: Product[]; categories: string[] }>('/api/products'),
        apiFetch<{ customers: CustomerOption[] }>('/api/customers'),
        apiFetch<{ demoRequests: DemoRequest[] }>('/api/demo-requests').catch(() => ({ demoRequests: [] })),
      ]);
      setProducts(prodRes.products);
      setCategories(prodRes.categories);
      setCustomers(custRes.customers);
      setDemoRequests(drRes.demoRequests);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = products.filter((p) => {
    const matchCat =
      selectedCategory === 'all' ||
      p.category.toLowerCase() === selectedCategory.toLowerCase();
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
      (p.subCategory ?? '').toLowerCase().includes(q) ||
      p.code.toLowerCase().includes(q);
    return matchCat && matchParent && matchSearch;
  });

  const handleApproveDemoRequest = async (dr: DemoRequest, status: 'approved' | 'rejected') => {
    const url = shareDemoInputs[dr.id] ?? dr.defaultDemoUrl ?? 'https://demo.ethertrix.com/live';
    await apiFetch(`/api/demo-requests/${dr.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status,
        sharedDemoUrl: status === 'approved' ? url : null,
        durationHours: 24,
      }),
    });
    await loadData();
  };

  const planPrice = (plan: Plan) =>
    billingView === 'monthly'
      ? plan.monthlyPrice
      : billingView === 'quarterly'
        ? plan.quarterlyPrice
        : plan.annualPrice;

  const updateDraftPlan = (
    idx: number,
    patch: Partial<(typeof draftPlans)[number]>
  ) => {
    setDraftPlans((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, ...patch } : p))
    );
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingProduct(true);
    try {
      await apiFetch('/api/products', {
        method: 'POST',
        body: JSON.stringify({
          code: newCode,
          name: newName,
          category: newCategory,
          parentCategory: newParentCat,
          subCategory: newSubCat,
          platformTags: newTags,
          thumbnailUrl: newThumbUrl.trim() || null,
          shortFocus: newFocus,
          description: newDesc,
          modules: newModules.split(',').map((s) => s.trim()).filter(Boolean),
          plans: draftPlans.map((dp, idx) => {
            const monthly = Number(dp.monthlyPrice);
            return {
              name: dp.name,
              code: `${newCode.toUpperCase()}-P${idx + 1}`,
              description: `${dp.name} plan for ${newName}`,
              monthlyPrice: monthly,
              quarterlyPrice: Math.round(monthly * 3 * 0.92),
              annualPrice: Math.round(monthly * 12 * 0.8),
              setupFee: Number(dp.setupFee),
              maxUsers: Number(dp.maxUsers),
              maxBranches: Number(dp.maxBranches),
              features: dp.features.split(',').map((s) => s.trim()).filter(Boolean),
              isPopular: dp.isPopular,
            };
          }),
        }),
      });
      setAddProdOpen(false);
      setNewName('');
      setNewFocus('');
      setNewDesc('');
      await loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to create product');
    } finally {
      setCreatingProduct(false);
    }
  };

  const startEditPlan = (plan: Plan) => {
    setEditingPlanId(plan.id);
    setEpName(plan.name);
    setEpMonthly(String(Math.round(Number(plan.monthlyPrice))));
    setEpSetup(String(Math.round(Number(plan.setupFee))));
    setEpUsers(String(plan.maxUsers));
    setEpBranches(String(plan.maxBranches));
    setEpFeatures(plan.features.join(', '));
    setEpDemoUrl(plan.demoUrl ?? '');
    setEpDemoVideoUrl((plan as Plan & { demoVideoUrl?: string | null }).demoVideoUrl ?? '');
    setEpLiveProjectsText(
      (plan.liveProjects ?? []).map((lp) => `${lp.title} | ${lp.url}`).join('\n')
    );
    setEpPopular(plan.isPopular);
    setShowAddPlanForm(true);
  };

  const handleDeletePlan = async (planId: number) => {
    if (!activeProduct || !confirm('Delete this plan?')) return;
    try {
      await apiFetch(`/api/plans/${planId}`, { method: 'DELETE' });
      const updatedRes = await apiFetch<{ product: Product }>(`/api/products/${activeProduct.id}`);
      setActiveProduct(updatedRes.product);
      await loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete plan');
    }
  };

  const handleAddPlanToExisting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProduct) return;
    setAddingPlan(true);
    try {
      const monthly = Number(epMonthly);
      const body = {
        name: epName,
        description: `${epName} plan for ${activeProduct.name}`,
        monthlyPrice: monthly,
        quarterlyPrice: Math.round(monthly * 3 * 0.92),
        annualPrice: Math.round(monthly * 12 * 0.8),
        setupFee: Number(epSetup),
        maxUsers: Number(epUsers),
        maxBranches: Number(epBranches),
        features: epFeatures.split(',').map((s) => s.trim()).filter(Boolean),
        demoUrl: epDemoUrl.trim() || null,
        demoVideoUrl: epDemoVideoUrl.trim() || null,
        liveProjects: epLiveProjectsText
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line) => {
            const [title, url] = line.split('|').map((x) => x.trim());
            return { title: title || 'Live Project', url: url || title };
          }),
        isPopular: epPopular,
      };
      if (editingPlanId) {
        await apiFetch(`/api/plans/${editingPlanId}`, {
          method: 'PATCH',
          body: JSON.stringify(body),
        });
      } else {
        await apiFetch(`/api/products/${activeProduct.id}/plans`, {
          method: 'POST',
          body: JSON.stringify({
            ...body,
            code: `${activeProduct.code}-P${activeProduct.plans.length + 1}-${Date.now().toString().slice(-3)}`,
          }),
        });
      }
      const updatedRes = await apiFetch<{ product: Product }>(`/api/products/${activeProduct.id}`);
      setActiveProduct(updatedRes.product);
      setShowAddPlanForm(false);
      setEditingPlanId(null);
      setEpName('');
      await loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to save plan');
    } finally {
      setAddingPlan(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {products.length}-Product ERP &amp; CRM Catalog
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Each product includes tailored multi-tier plans, seat limits, setup fees, and instant deal creation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setDemoReqOpen(true)}
              className="px-3.5 py-2 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 text-xs font-semibold hover:bg-amber-100 inline-flex items-center gap-1.5"
            >
              <Share2 className="w-4 h-4" /> Demo Requests ({demoRequests.filter((d) => d.status === 'pending').length})
            </button>
            <button
              type="button"
              onClick={() => {
                setNewCode(`ERP-${String(products.length + 1).padStart(2, '0')}`);
                setAddProdOpen(true);
              }}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add New Product
            </button>
            <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1 shadow-xs self-start">
            {(['monthly', 'quarterly', 'annual'] as const).map((cycle) => (
              <button
                key={cycle}
                type="button"
                onClick={() => setBillingView(cycle)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                  billingView === cycle
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cycle === 'annual' ? 'Annual (20% Off)' : cycle === 'quarterly' ? 'Quarterly (8% Off)' : 'Monthly'}
              </button>
            ))}
            </div>
          </div>
        </div>

        {/* Sticky Billing Toggle + Search & Category Filter */}
        <div className="sticky top-[57px] z-10 bg-slate-50/95 backdrop-blur py-3 border-b border-slate-200 space-y-3">
          <div role="search" className="w-full flex flex-col md:flex-row gap-3">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                aria-label="Search 20 ERP products"
                placeholder="Search products by name, sub-category, or code..."
                className="erp-input pl-10 w-full"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              aria-label="Filter by parent category"
              className="erp-input md:w-48 shrink-0"
              value={selectedParentCat}
              onChange={(e) => setSelectedParentCat(e.target.value)}
            >
              <option value="all">All Platforms</option>
              {PARENT_CATEGORIES.map((pc) => (
                <option key={pc} value={pc}>{pc}</option>
              ))}
            </select>
            <select
              aria-label="Filter by industry category"
              className="erp-input md:w-52 shrink-0"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              <option value="all">All Industries ({products.length})</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-56 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filtered.map((product) => {
              const startingPlan = product.plans[0];
              return (
                <article
                  key={product.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between shadow-xs hover:border-indigo-300 transition-colors"
                >
                  <div className="space-y-3">
                    <ProductThumbnail
                      code={product.code}
                      name={product.name}
                      iconName={product.iconName}
                      thumbnailUrl={product.thumbnailUrl}
                      parentCategory={product.parentCategory}
                    />
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-semibold">
                        {product.category}
                      </span>
                      {product.subCategory && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-medium">
                          {product.subCategory}
                        </span>
                      )}
                      {(product.platformTags ?? []).map((tag) => (
                        <span key={tag} className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
                          {tag}
                        </span>
                      ))}
                    </div>

                    <p className="text-xs font-semibold text-indigo-600">
                      {product.shortFocus}
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                      {product.description}
                    </p>

                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {product.modules.slice(0, 4).map((m) => (
                        <span
                          key={m}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200 text-[11px] text-slate-600"
                        >
                          <Layers className="w-3 h-3 text-slate-400" />
                          {m}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[11px] text-slate-500 block">
                        Starts at ({billingView})
                      </span>
                      <span className="text-base font-bold text-slate-900">
                        {startingPlan ? formatINR(planPrice(startingPlan)) : 'Custom'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveProduct(product)}
                      className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-indigo-600 transition-colors"
                    >
                      View {product.plans.length} Plans
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Product Plans Comparison Modal */}
      <ModalDialog
        open={Boolean(activeProduct)}
        onClose={() => {
          setActiveProduct(null);
          setShowAddPlanForm(false);
        }}
        title={activeProduct ? `${activeProduct.name} — Plans & Pricing` : ''}
        subtitle={activeProduct ? `${activeProduct.code} • ${activeProduct.category} • ${activeProduct.shortFocus}` : ''}
      >
        {activeProduct && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm text-slate-600">{activeProduct.description}</p>
              <button
                type="button"
                onClick={() => setShowAddPlanForm((v) => !v)}
                className="shrink-0 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-indigo-600 inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> {showAddPlanForm ? 'Close Form' : 'Add Another Plan'}
              </button>
            </div>

            {showAddPlanForm && (
              <form
                onSubmit={handleAddPlanToExisting}
                className="p-4 rounded-xl bg-indigo-50/50 border border-indigo-200 space-y-3"
              >
                <div className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                  Add New Plan to {activeProduct.name}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">Plan Name *</label>
                    <input className="erp-input" required placeholder="e.g. Enterprise Plus" value={epName} onChange={(e) => setEpName(e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">Monthly Price (INR) *</label>
                    <input className="erp-input" type="number" min="0" required value={epMonthly} onChange={(e) => setEpMonthly(e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">Setup Fee (INR)</label>
                    <input className="erp-input" type="number" min="0" value={epSetup} onChange={(e) => setEpSetup(e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">Max Users</label>
                    <input className="erp-input" type="number" min="1" value={epUsers} onChange={(e) => setEpUsers(e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">Max Branches</label>
                    <input className="erp-input" type="number" min="1" value={epBranches} onChange={(e) => setEpBranches(e.target.value)} />
                  </div>
                  <div className="flex items-center gap-2 pt-4">
                    <input id="ep-pop" type="checkbox" checked={epPopular} onChange={(e) => setEpPopular(e.target.checked)} className="w-4 h-4 accent-indigo-600" />
                    <label htmlFor="ep-pop" className="text-xs font-medium text-slate-700">Mark Popular</label>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Features (comma-separated)</label>
                  <input className="erp-input" value={epFeatures} onChange={(e) => setEpFeatures(e.target.value)} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">Plan Demo URL</label>
                    <input className="erp-input" type="url" placeholder="https://demo.ethertrix.com/..." value={epDemoUrl} onChange={(e) => setEpDemoUrl(e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">Demo Video URL</label>
                    <input className="erp-input" type="url" placeholder="https://youtu.be/..." value={epDemoVideoUrl} onChange={(e) => setEpDemoVideoUrl(e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">Live Projects (Title | URL)</label>
                    <textarea className="erp-input" rows={2} placeholder="Apex Academy | https://apex.example.com" value={epLiveProjectsText} onChange={(e) => setEpLiveProjectsText(e.target.value)} />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button type="submit" disabled={addingPlan} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700">
                    {addingPlan ? 'Saving Plan...' : 'Save Plan'}
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {activeProduct.plans.map((plan) => (
                <div
                  key={plan.id}
                  className={`rounded-2xl border p-4 flex flex-col justify-between ${
                    plan.isPopular
                      ? 'border-indigo-600 bg-indigo-50/30 shadow-sm'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-bold text-slate-900 text-sm">
                        {plan.name}
                      </h2>
                      {plan.isPopular && (
                        <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold uppercase">
                          Popular
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{plan.description}</p>

                    <div className="mt-3 pb-3 border-b border-slate-200">
                      <div className="text-xl font-bold text-slate-900">
                        {formatINR(planPrice(plan))}
                        <span className="text-xs font-normal text-slate-500">
                          /{billingView === 'monthly' ? 'mo' : billingView === 'quarterly' ? 'qtr' : 'yr'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        One-time setup: {formatINR(plan.setupFee)}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-slate-600 mt-3">
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        {plan.maxUsers} users
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        {plan.maxBranches} branches
                      </span>
                    </div>

                    <ul className="mt-3 space-y-1.5">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-start gap-1.5 text-xs text-slate-700">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>

                    {(plan.demoUrl || (plan.liveProjects && plan.liveProjects.length > 0)) && (
                      <div className="mt-3 pt-2.5 border-t border-slate-100 space-y-1.5">
                        {plan.demoUrl && (
                          <a href={plan.demoUrl} target="_blank" rel="noreferrer" className="text-xs font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1">
                            <Globe className="w-3.5 h-3.5" /> Plan Demo Link <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        {(plan.liveProjects ?? []).map((lp, lIdx) => (
                          <a key={lIdx} href={lp.url} target="_blank" rel="noreferrer" className="block text-[11px] text-indigo-600 hover:underline truncate">
                            Live: {lp.title}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const prodId = activeProduct.id;
                        setActiveProduct(null);
                        setSaleTarget({ productId: prodId, planId: plan.id });
                      }}
                      className="flex-1 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 inline-flex items-center justify-center gap-1.5"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" /> Sell
                    </button>
                    <button
                      type="button"
                      onClick={() => startEditPlan(plan)}
                      title="Edit Plan"
                      className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePlan(plan.id)}
                      title="Delete Plan"
                      className="p-2.5 rounded-xl border border-slate-200 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </ModalDialog>

      {saleTarget && (
        <NewSaleModal
          open={Boolean(saleTarget)}
          onClose={() => setSaleTarget(null)}
          products={products}
          customers={customers}
          defaultProductId={saleTarget.productId}
          defaultPlanId={saleTarget.planId}
          onCreated={() => {
            setSaleTarget(null);
          }}
        />
      )}

      {/* Add New Product Modal */}
      <ModalDialog
        open={addProdOpen}
        onClose={() => setAddProdOpen(false)}
        title="Add New ERP / CRM Product"
        subtitle="Create a new product and its initial subscription plan"
      >
        <form onSubmit={handleCreateProduct} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Product Code *</label>
              <input className="erp-input" required value={newCode} onChange={(e) => setNewCode(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Product Name *</label>
              <input className="erp-input" required placeholder="e.g. Jewellery Store ERP" value={newName} onChange={(e) => setNewName(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Industry Category *</label>
              <input className="erp-input" required value={newCategory} onChange={(e) => setNewCategory(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Parent Category *</label>
              <select className="erp-input" value={newParentCat} onChange={(e) => setNewParentCat(e.target.value)}>
                {PARENT_CATEGORIES.map((pc) => <option key={pc} value={pc}>{pc}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Sub Category *</label>
              <input className="erp-input" required value={newSubCat} onChange={(e) => setNewSubCat(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Thumbnail Image URL (Optional)</label>
              <input className="erp-input" type="url" placeholder="https://..." value={newThumbUrl} onChange={(e) => setNewThumbUrl(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Short Focus *</label>
              <input className="erp-input" required placeholder="e.g. Hallmarking & gold inventory" value={newFocus} onChange={(e) => setNewFocus(e.target.value)} />
            </div>
          </div>

          <fieldset className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <legend className="text-xs font-semibold text-slate-700 px-1">Platform Tags</legend>
            <div className="flex flex-wrap gap-3 mt-1">
              {PARENT_CATEGORIES.map((tag) => (
                <label key={tag} className="inline-flex items-center gap-1.5 text-xs">
                  <input
                    type="checkbox"
                    checked={newTags.includes(tag)}
                    onChange={() =>
                      setNewTags((prev) =>
                        prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
                      )
                    }
                    className="accent-indigo-600"
                  />
                  <span>{tag}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description *</label>
            <textarea className="erp-input" rows={2} required value={newDesc} onChange={(e) => setNewDesc(e.target.value)} />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Key Modules (comma-separated)</label>
            <input className="erp-input" value={newModules} onChange={(e) => setNewModules(e.target.value)} />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Subscription Plans ({draftPlans.length})
              </span>
              <button
                type="button"
                onClick={() =>
                  setDraftPlans((prev) => [
                    ...prev,
                    {
                      name: `Tier ${prev.length + 1}`,
                      monthlyPrice: '5999',
                      setupFee: '5000',
                      maxUsers: '30',
                      maxBranches: '5',
                      features: 'All Features, Dedicated Support',
                      isPopular: false,
                    },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                <Plus className="w-3.5 h-3.5" /> Add Another Plan
              </button>
            </div>

            {draftPlans.map((dp, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">
                    Plan #{idx + 1}
                  </span>
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                      <input
                        type="checkbox"
                        checked={dp.isPopular}
                        onChange={(e) =>
                          updateDraftPlan(idx, { isPopular: e.target.checked })
                        }
                        className="accent-indigo-600"
                      />
                      Popular
                    </label>
                    {draftPlans.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setDraftPlans((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label="Remove plan"
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">Plan Name *</label>
                    <input className="erp-input" required value={dp.name} onChange={(e) => updateDraftPlan(idx, { name: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">Monthly Price (INR) *</label>
                    <input className="erp-input" type="number" min="0" required value={dp.monthlyPrice} onChange={(e) => updateDraftPlan(idx, { monthlyPrice: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">Setup Fee (INR)</label>
                    <input className="erp-input" type="number" min="0" value={dp.setupFee} onChange={(e) => updateDraftPlan(idx, { setupFee: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">Max Users</label>
                    <input className="erp-input" type="number" min="1" value={dp.maxUsers} onChange={(e) => updateDraftPlan(idx, { maxUsers: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">Max Branches</label>
                    <input className="erp-input" type="number" min="1" value={dp.maxBranches} onChange={(e) => updateDraftPlan(idx, { maxBranches: e.target.value })} />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Plan Features (comma-separated)</label>
                  <input className="erp-input" value={dp.features} onChange={(e) => updateDraftPlan(idx, { features: e.target.value })} />
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setAddProdOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm">Cancel</button>
            <button type="submit" disabled={creatingProduct} className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60">
              {creatingProduct ? 'Creating...' : 'Create Product'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Admin On-Demand Demo Requests Modal */}
      <ModalDialog
        open={demoReqOpen}
        onClose={() => setDemoReqOpen(false)}
        title="On-Demand Demo Link Requests"
        subtitle="Approve customer demo requests and share time-limited demo links"
      >
        <div className="space-y-3 max-h-[65vh] overflow-y-auto">
          {demoRequests.length === 0 ? (
            <p className="text-sm text-slate-500">No on-demand demo requests yet.</p>
          ) : (
            demoRequests.map((dr) => (
              <div key={dr.id} className="p-4 rounded-xl border border-slate-200 bg-white space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-slate-900">
                    {dr.requestNumber} • {dr.companyName} ({dr.requesterName})
                  </div>
                  <span className={`px-2 py-0.5 rounded-full font-semibold border capitalize ${statusBadgeClass(dr.status)}`}>
                    {dr.status}
                  </span>
                </div>
                <div className="text-slate-600">
                  Product: <strong>{dr.productName}</strong> {dr.planName ? `(${dr.planName})` : ''} • {dr.requesterEmail} • {dr.requesterPhone}
                </div>
                {dr.status === 'pending' && (
                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <input
                      className="erp-input flex-1 text-xs"
                      placeholder="Demo URL to share (e.g. https://demo.ethertrix.com/...)"
                      value={shareDemoInputs[dr.id] ?? dr.defaultDemoUrl ?? ''}
                      onChange={(e) => setShareDemoInputs((prev) => ({ ...prev, [dr.id]: e.target.value }))}
                    />
                    <button
                      type="button"
                      onClick={() => handleApproveDemoRequest(dr, 'approved')}
                      className="px-3 py-2 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700"
                    >
                      Approve &amp; Share
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApproveDemoRequest(dr, 'rejected')}
                      className="px-3 py-2 rounded-xl bg-rose-600 text-white font-semibold hover:bg-rose-700"
                    >
                      Reject
                    </button>
                  </div>
                )}
                {dr.sharedDemoUrl && (
                  <div className="text-emerald-700 font-medium">
                    Shared Demo Link: <a href={dr.sharedDemoUrl} target="_blank" rel="noreferrer" className="underline">{dr.sharedDemoUrl}</a>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </ModalDialog>
    </AppShell>
  );
}
