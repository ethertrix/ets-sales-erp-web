'use client';

import { useCallback, useEffect, useState } from 'react';
import { Copy, KeyRound, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ResponsiveTable } from '@/components/ResponsiveTable';
import { ModalDialog } from '@/components/ModalDialog';
import { apiFetch, getStoredUser } from '@/lib/api';
import { formatINR, statusBadgeClass } from '@/lib/format';

interface Customer {
  id: number;
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  gstin: string | null;
  billingAddress: string;
  city: string;
  state: string;
  industry: string;
  status: string;
  lifetimeValue: number;
  activeSubscriptions: number;
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);

  // Temp Login Manager
  const [tempModalOpen, setTempModalOpen] = useState(false);
  const [tempLogins, setTempLogins] = useState<
    Array<{
      id: number;
      contactName: string;
      companyName: string;
      email: string;
      accessCode: string;
      interestedProductNames?: string[];
      approvalStatus: string;
      durationHours: number;
      expiresAt: string | null;
      computedStatus: string;
    }>
  >([]);
  const [allProducts, setAllProducts] = useState<Array<{ id: number; name: string }>>([]);
  const [tlInterestedIds, setTlInterestedIds] = useState<number[]>([]);
  const [tlCustId, setTlCustId] = useState('');
  const [tlHours, setTlHours] = useState('24');
  const isAdmin = getStoredUser()?.role === 'admin';

  // Form state
  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [gstin, setGstin] = useState('');
  const [billingAddress, setBillingAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [industry, setIndustry] = useState('Education');
  const [saving, setSaving] = useState(false);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const [res, tlRes, prodRes] = await Promise.all([
        apiFetch<{ customers: Customer[] }>('/api/customers'),
        apiFetch<{ tempLogins: typeof tempLogins }>('/api/portal/temp-logins').catch(() => ({ tempLogins: [] })),
        apiFetch<{ products: Array<{ id: number; name: string }> }>('/api/products').catch(() => ({ products: [] })),
      ]);
      setCustomers(res.customers);
      setTempLogins(tlRes.tempLogins);
      setAllProducts(prodRes.products);
      if (res.customers[0]) setTlCustId((v) => v || String(res.customers[0].id));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  const createTempLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cust = customers.find((c) => String(c.id) === tlCustId);
    if (!cust) return;
    await apiFetch('/api/portal/temp-logins', {
      method: 'POST',
      body: JSON.stringify({
        customerId: cust.id,
        contactName: cust.contactName,
        companyName: cust.companyName,
        email: cust.email,
        interestedProductIds: tlInterestedIds,
        durationHours: Number(tlHours),
      }),
    });
    setTlInterestedIds([]);
    await loadCustomers();
  };

  const approveTempLogin = async (id: number, approvalStatus: 'approved' | 'rejected') => {
    await apiFetch(`/api/portal/temp-logins/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ approvalStatus }),
    });
    await loadCustomers();
  };

  const issuePermanentLogin = async (c: Customer) => {
    await apiFetch('/api/portal/customer-accounts', {
      method: 'POST',
      body: JSON.stringify({ customerId: c.id }),
    });
    alert(`Permanent Customer Portal Login active for ${c.companyName}\nEmail: ${c.email}\nDefault Password: Customer@123`);
  };

  const revokeTempLogin = async (id: number) => {
    await apiFetch(`/api/portal/temp-logins/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isRevoked: true }),
    });
    await loadCustomers();
  };

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const openNewCustomer = () => {
    setEditingCustomer(null);
    setCompanyName('');
    setContactName('');
    setEmail('');
    setPhone('');
    setGstin('');
    setBillingAddress('');
    setCity('');
    setState('');
    setIndustry('Education');
    setModalOpen(true);
  };

  const openEditCustomer = (c: Customer) => {
    setEditingCustomer(c);
    setCompanyName(c.companyName);
    setContactName(c.contactName);
    setEmail(c.email);
    setPhone(c.phone);
    setGstin(c.gstin ?? '');
    setBillingAddress(c.billingAddress ?? '');
    setCity(c.city);
    setState(c.state);
    setIndustry(c.industry);
    setModalOpen(true);
  };

  const handleDeleteCustomer = async (c: Customer) => {
    if (!confirm(`Delete customer ${c.companyName}?`)) return;
    try {
      await apiFetch(`/api/customers/${c.id}`, { method: 'DELETE' });
      await loadCustomers();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete customer');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        companyName,
        contactName,
        email,
        phone,
        gstin: gstin || null,
        billingAddress,
        city,
        state,
        industry,
        status: 'active',
      };
      if (editingCustomer) {
        await apiFetch(`/api/customers/${editingCustomer.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/api/customers', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      setEditingCustomer(null);
      await loadCustomers();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to save customer');
    } finally {
      setSaving(false);
    }
  };

  const filtered = customers.filter((c) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      c.companyName.toLowerCase().includes(q) ||
      c.contactName.toLowerCase().includes(q) ||
      c.city.toLowerCase().includes(q) ||
      c.industry.toLowerCase().includes(q)
    );
  });

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              B2B Customer Directory
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Manage enterprise clients, GSTIN details, active product subscriptions, and lifetime value.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 self-start">
            <button
              type="button"
              onClick={() => setTempModalOpen(true)}
              className="px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 inline-flex items-center gap-1.5"
            >
              <KeyRound className="w-4 h-4" /> 24h Temp Logins ({tempLogins.filter((t) => t.computedStatus === 'active').length})
            </button>
            <button
              type="button"
              onClick={openNewCustomer}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add Customer
            </button>
          </div>
        </div>

        <search className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            aria-label="Search customers"
            placeholder="Search by company, contact, city, or industry..."
            className="erp-input pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </search>

        {loading ? (
          <div className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse" />
        ) : (
          <ResponsiveTable
            caption="B2B customers"
            headers={[
              'Company',
              'Contact',
              'Industry',
              'Location',
              'Active Subs',
              'Lifetime Value',
              'Status',
              'Actions',
            ]}
          >
            {filtered.map((c) => (
              <tr key={c.id}>
                <th>
                  <div>{c.companyName}</div>
                  {c.gstin && (
                    <div className="text-[11px] font-mono font-normal text-slate-500">
                      GSTIN: {c.gstin}
                    </div>
                  )}
                </th>
                <td data-label="Contact">
                  <div className="font-medium text-slate-800">{c.contactName}</div>
                  <div className="text-xs text-slate-500">{c.email}</div>
                </td>
                <td data-label="Industry">{c.industry}</td>
                <td data-label="Location">
                  {c.city}, {c.state}
                </td>
                <td data-label="Active Subs" className="font-semibold">
                  {c.activeSubscriptions}
                </td>
                <td data-label="Lifetime Value" className="font-semibold text-emerald-700">
                  {formatINR(c.lifetimeValue)}
                </td>
                <td data-label="Status">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${statusBadgeClass(
                      c.status
                    )}`}
                  >
                    {c.status}
                  </span>
                </td>
                <td data-label="Actions">
                  <div className="flex items-center gap-1.5">
                    <button type="button" onClick={() => issuePermanentLogin(c)} title="Issue Permanent Customer Login" className="px-2 py-1 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 text-[11px] font-semibold hover:bg-indigo-100">
                      Portal Login
                    </button>
                    <button type="button" onClick={() => openEditCustomer(c)} title="Edit Customer" className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" onClick={() => handleDeleteCustomer(c)} title="Delete Customer" className="p-1.5 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </ResponsiveTable>
        )}
      </div>

      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingCustomer ? `Edit Customer — ${editingCustomer.companyName}` : 'Add New B2B Customer'}
        subtitle="Create or update a customer organization for quotes, sales orders, and invoicing"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cust-company" className="block text-xs font-semibold text-slate-700 mb-1">
                Company Name *
              </label>
              <input
                id="cust-company"
                className="erp-input"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="cust-contact" className="block text-xs font-semibold text-slate-700 mb-1">
                Contact Person *
              </label>
              <input
                id="cust-contact"
                className="erp-input"
                required
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="cust-email" className="block text-xs font-semibold text-slate-700 mb-1">
                Email *
              </label>
              <input
                id="cust-email"
                type="email"
                className="erp-input"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="cust-phone" className="block text-xs font-semibold text-slate-700 mb-1">
                Phone *
              </label>
              <input
                id="cust-phone"
                type="tel"
                className="erp-input"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="cust-gstin" className="block text-xs font-semibold text-slate-700 mb-1">
                GSTIN (Optional)
              </label>
              <input
                id="cust-gstin"
                className="erp-input"
                value={gstin}
                onChange={(e) => setGstin(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="cust-industry" className="block text-xs font-semibold text-slate-700 mb-1">
                Industry *
              </label>
              <input
                id="cust-industry"
                className="erp-input"
                required
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="cust-city" className="block text-xs font-semibold text-slate-700 mb-1">
                City *
              </label>
              <input
                id="cust-city"
                className="erp-input"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="cust-state" className="block text-xs font-semibold text-slate-700 mb-1">
                State *
              </label>
              <input
                id="cust-state"
                className="erp-input"
                required
                value={state}
                onChange={(e) => setState(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label htmlFor="cust-address" className="block text-xs font-semibold text-slate-700 mb-1">
              Billing Address *
            </label>
            <textarea
              id="cust-address"
              rows={2}
              className="erp-input"
              required
              value={billingAddress}
              onChange={(e) => setBillingAddress(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Customer'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Temporary 24h Customer Login Manager Modal */}
      <ModalDialog
        open={tempModalOpen}
        onClose={() => setTempModalOpen(false)}
        title="Temporary Customer Logins (24h / Custom)"
        subtitle="Generate time-limited customer access codes for the Product Showcase & Inquiry portal"
      >
        <div className="space-y-4">
          <form onSubmit={createTempLogin} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-6">
                <label className="block text-[11px] font-medium text-slate-600 mb-1">Customer</label>
                <select className="erp-input text-sm" value={tlCustId} onChange={(e) => setTlCustId(e.target.value)}>
                  {customers.map((c) => <option key={c.id} value={c.id}>{c.companyName} ({c.contactName})</option>)}
                </select>
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[11px] font-medium text-slate-600 mb-1">Valid Hours</label>
                <input className="erp-input text-sm" type="number" min="1" max="720" value={tlHours} onChange={(e) => setTlHours(e.target.value)} />
              </div>
              <div className="sm:col-span-3">
                <button type="submit" className="w-full py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700">
                  {isAdmin ? 'Generate & Approve' : 'Request Approval'}
                </button>
              </div>
            </div>
            <div>
              <div className="text-[11px] font-semibold text-slate-600 mb-1.5">
                Interested Products (Customer will ONLY see selected products):
              </div>
              <div className="flex flex-wrap gap-2 max-h-28 overflow-y-auto">
                {allProducts.map((p) => (
                  <label key={p.id} className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-white border border-slate-200 text-[11px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tlInterestedIds.includes(p.id)}
                      onChange={() =>
                        setTlInterestedIds((prev) =>
                          prev.includes(p.id) ? prev.filter((id) => id !== p.id) : [...prev, p.id]
                        )
                      }
                      className="accent-indigo-600"
                    />
                    <span>{p.name}</span>
                  </label>
                ))}
              </div>
            </div>
          </form>

          <div className="space-y-2 max-h-64 overflow-y-auto">
            {tempLogins.map((tl) => (
              <div key={tl.id} className="p-3 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-bold text-slate-900">{tl.companyName} — <span className="font-mono text-indigo-700">{tl.accessCode}</span></div>
                  <div className="text-slate-500">
                    {tl.expiresAt ? `Expires: ${new Date(tl.expiresAt).toLocaleString()} (${tl.durationHours}h)` : `Awaiting Admin Approval (${tl.durationHours}h)`}
                  </div>
                  {tl.interestedProductNames && tl.interestedProductNames.length > 0 && (
                    <div className="text-[11px] text-indigo-700 mt-0.5">
                      Products: {tl.interestedProductNames.join(', ')}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border capitalize ${statusBadgeClass(tl.computedStatus)}`}>
                    {tl.computedStatus.replace('_', ' ')}
                  </span>
                  {tl.computedStatus === 'pending_approval' && isAdmin && (
                    <>
                      <button type="button" onClick={() => approveTempLogin(tl.id, 'approved')} className="px-2 py-1 rounded-lg bg-emerald-600 text-white font-semibold">
                        Approve (24h)
                      </button>
                      <button type="button" onClick={() => approveTempLogin(tl.id, 'rejected')} className="px-2 py-1 rounded-lg bg-rose-600 text-white font-semibold">
                        Reject
                      </button>
                    </>
                  )}
                  {tl.computedStatus === 'active' && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(`${window.location.origin}/customer-portal?code=${tl.accessCode}`);
                        }}
                        title="Copy Demo Portal Link"
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => revokeTempLogin(tl.id)}
                        className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 font-semibold"
                      >
                        Revoke
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </ModalDialog>
    </AppShell>
  );
}
