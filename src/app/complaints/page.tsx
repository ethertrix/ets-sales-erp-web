'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Plus, ShieldAlert } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ModalDialog } from '@/components/ModalDialog';
import { ResponsiveTable } from '@/components/ResponsiveTable';
import { apiFetch, getStoredUser } from '@/lib/api';
import { formatDate, statusBadgeClass } from '@/lib/format';

interface ComplaintItem {
  id: number;
  complaintNumber: string;
  raiserType: string;
  raiserName: string;
  raiserRole: string;
  raiserPhone: string | null;
  subject: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  resolutionNotes: string | null;
  resolvedBy: string | null;
  createdAt: string;
}

export default function ComplaintsPage() {
  const [list, setList] = useState<ComplaintItem[]>([]);
  const [canRaise, setCanRaise] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  // Raise modal (non-admin only)
  const [raiseOpen, setRaiseOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('product_issue');
  const [priority, setPriority] = useState('medium');
  const [phone, setPhone] = useState('');

  // Resolve modal
  const [resolveOpen, setResolveOpen] = useState(false);
  const [activeItem, setActiveItem] = useState<ComplaintItem | null>(null);
  const [resStatus, setResStatus] = useState('resolved');
  const [resNotes, setResNotes] = useState('');

  const currentUser = getStoredUser();
  const isSuperAdmin = currentUser?.role === 'admin';

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (statusFilter !== 'all') params.set('status', statusFilter);
    if (typeFilter !== 'all') params.set('raiserType', typeFilter);

    const res = await apiFetch<{ complaints: ComplaintItem[]; canRaiseComplaint: boolean }>(
      `/api/complaints?${params.toString()}`
    );
    setList(res.complaints);
    setCanRaise(res.canRaiseComplaint);
  }, [statusFilter, typeFilter]);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  const handleRaise = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/complaints', {
      method: 'POST',
      body: JSON.stringify({
        subject,
        description,
        category,
        priority,
        raiserPhone: phone || null,
      }),
    });
    setRaiseOpen(false);
    setSubject('');
    setDescription('');
    setPhone('');
    await load();
  };

  const openResolve = (item: ComplaintItem) => {
    setActiveItem(item);
    setResStatus(item.status === 'open' ? 'investigating' : 'resolved');
    setResNotes(item.resolutionNotes ?? '');
    setResolveOpen(true);
  };

  const handleResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeItem) return;
    await apiFetch(`/api/complaints/${activeItem.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: resStatus, resolutionNotes: resNotes }),
    });
    setResolveOpen(false);
    await load();
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <AlertTriangle className="w-6 h-6 text-amber-600" />
              Complaints Desk (Sales, Staff &amp; Customers)
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Central complaint resolution portal. Everyone except Super Admin can raise complaints; Super Admin &amp; managers oversee resolution.
            </p>
          </div>
          {canRaise && !isSuperAdmin && (
            <button
              type="button"
              onClick={() => setRaiseOpen(true)}
              className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Raise Complaint
            </button>
          )}
        </div>

        {isSuperAdmin && (
          <div className="p-3.5 rounded-2xl bg-slate-100 border border-slate-200 flex items-center gap-2.5 text-xs text-slate-700">
            <ShieldAlert className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>
              <strong>Super Admin Resolution View:</strong> Complaint raising is restricted to Sales, Finance, Staff, and Customers. You can investigate, update, and resolve all submitted complaints here.
            </span>
          </div>
        )}

        <div className="p-4 rounded-2xl bg-white border border-slate-200 grid sm:grid-cols-2 gap-3">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="erp-input">
            <option value="all">All Statuses</option>
            <option value="open">Open</option>
            <option value="investigating">Investigating</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="erp-input">
            <option value="all">All Raisers (Staff + Customers)</option>
            <option value="staff">Staff / Sales / Other Roles</option>
            <option value="customer">Customers</option>
          </select>
        </div>

        <ResponsiveTable
          caption="Complaints desk"
          headers={['Complaint #', 'Raised By', 'Subject & Details', 'Category / Priority', 'Status', 'Action']}
        >
          {list.length === 0 ? (
            <tr>
              <td colSpan={6} className="text-center py-8 text-sm text-slate-400">No complaints found.</td>
            </tr>
          ) : (
            list.map((c) => (
              <tr key={c.id}>
                <th>
                  <div className="font-mono font-semibold text-slate-900">{c.complaintNumber}</div>
                  <div className="text-[11px] font-normal text-slate-500">{formatDate(c.createdAt)}</div>
                </th>
                <td data-label="Raised By">
                  <div className="font-semibold text-slate-900">{c.raiserName}</div>
                  <div className="text-xs text-slate-500 capitalize">
                    {c.raiserType} • {c.raiserRole.replace(/_/g, ' ')}
                  </div>
                </td>
                <td data-label="Subject & Details">
                  <div className="font-semibold text-slate-900">{c.subject}</div>
                  <div className="text-xs text-slate-600 line-clamp-2 max-w-md">{c.description}</div>
                </td>
                <td data-label="Category / Priority">
                  <div className="space-y-1">
                    <div className="text-xs capitalize text-slate-700">{c.category.replace(/_/g, ' ')}</div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${statusBadgeClass(c.priority)}`}>
                      {c.priority}
                    </span>
                  </div>
                </td>
                <td data-label="Status">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${statusBadgeClass(c.status === 'resolved' || c.status === 'closed' ? 'active' : c.status === 'open' ? 'cancelled' : 'pending')}`}>
                    {c.status}
                  </span>
                  {c.resolutionNotes && (
                    <div className="text-[11px] text-slate-500 mt-1 max-w-xs">{c.resolutionNotes}</div>
                  )}
                </td>
                <td data-label="Action">
                  {currentUser?.role === 'admin' || currentUser?.role === 'sales_manager' ? (
                    <button
                      type="button"
                      onClick={() => openResolve(c)}
                      className="px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100"
                    >
                      Update / Resolve
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400">Submitted</span>
                  )}
                </td>
              </tr>
            ))
          )}
        </ResponsiveTable>
      </div>

      {/* Raise Complaint Modal (Non-Admin Only) */}
      <ModalDialog open={raiseOpen} onClose={() => setRaiseOpen(false)} title="Raise a Complaint">
        <form onSubmit={handleRaise} className="space-y-4">
          <div>
            <label className="erp-label">Subject *</label>
            <input required value={subject} onChange={(e) => setSubject(e.target.value)} className="erp-input" placeholder="Short summary of the issue" />
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="erp-label">Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="erp-input">
                <option value="product_issue">Product Issue</option>
                <option value="billing">Billing / Invoice</option>
                <option value="sales_ops">Sales Operations</option>
                <option value="telecalling">Telecalling</option>
                <option value="hr_payroll">HR / Payroll</option>
                <option value="service_delay">Service Delay</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="erp-label">Priority</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value)} className="erp-input">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div>
              <label className="erp-label">WhatsApp Phone (for updates)</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98450..." className="erp-input" />
            </div>
          </div>
          <div>
            <label className="erp-label">Description *</label>
            <textarea required rows={4} value={description} onChange={(e) => setDescription(e.target.value)} className="erp-input" placeholder="Describe the complaint in detail..." />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRaiseOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700">Submit Complaint</button>
          </div>
        </form>
      </ModalDialog>

      {/* Resolve Modal */}
      <ModalDialog open={resolveOpen} onClose={() => setResolveOpen(false)} title={`Update ${activeItem?.complaintNumber ?? ''}`}>
        <form onSubmit={handleResolve} className="space-y-4">
          <div>
            <label className="erp-label">Status</label>
            <select value={resStatus} onChange={(e) => setResStatus(e.target.value)} className="erp-input">
              <option value="open">Open</option>
              <option value="investigating">Investigating</option>
              <option value="resolved">Resolved (sends WhatsApp update)</option>
              <option value="closed">Closed (sends WhatsApp update)</option>
            </select>
          </div>
          <div>
            <label className="erp-label">Resolution Notes</label>
            <textarea rows={3} value={resNotes} onChange={(e) => setResNotes(e.target.value)} className="erp-input" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setResolveOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold">Save Resolution</button>
          </div>
        </form>
      </ModalDialog>
    </AppShell>
  );
}
