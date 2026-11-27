'use client';

import { useCallback, useEffect, useState } from 'react';
import { CalendarClock, PhoneCall, Plus, Search, Star, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ModalDialog } from '@/components/ModalDialog';
import { ResponsiveTable } from '@/components/ResponsiveTable';
import { apiFetch } from '@/lib/api';
import { statusBadgeClass } from '@/lib/format';

interface CallLog {
  id: number;
  status: string;
  outcomeNotes: string;
  followUpDate: string | null;
  loggedBy: string;
  createdAt: string;
}

interface Telecall {
  id: number;
  callNumber: string;
  prospectName: string;
  companyName: string;
  phone: string;
  email: string | null;
  productId: number | null;
  productName: string;
  assignedToName: string;
  callStatus: string;
  isProspective: boolean;
  priority: string;
  lastCallDate: string | null;
  nextFollowUpDate: string | null;
  nextFollowUpTime: string | null;
  notes: string | null;
  logs: CallLog[];
}

const CALL_STATUSES = [
  'new',
  'called',
  'prospective',
  'follow_up_scheduled',
  'callback_requested',
  'converted',
  'not_interested',
  'no_answer',
];

export default function TelecallingPage() {
  const [calls, setCalls] = useState<Telecall[]>([]);
  const [stats, setStats] = useState({ totalCalls: 0, prospectiveCount: 0, dueToday: 0, converted: 0 });
  const [products, setProducts] = useState<Array<{ id: number; name: string }>>([]);

  const [prospectiveOnly, setProspectiveOnly] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [dueFilter, setDueFilter] = useState('all');
  const [search, setSearch] = useState('');

  // New Call Modal
  const [addOpen, setAddOpen] = useState(false);
  const [pName, setPName] = useState('');
  const [cName, setCName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [prodId, setProdId] = useState('');
  const [status, setStatus] = useState('prospective');
  const [priority, setPriority] = useState('high');
  const [nextDate, setNextDate] = useState(new Date().toISOString().slice(0, 10));
  const [nextTime, setNextTime] = useState('15:00');
  const [notes, setNotes] = useState('');

  // Follow-Up Modal
  const [followOpen, setFollowOpen] = useState(false);
  const [activeCall, setActiveCall] = useState<Telecall | null>(null);
  const [fuStatus, setFuStatus] = useState('follow_up_scheduled');
  const [fuPriority, setFuPriority] = useState('high');
  const [fuPros, setFuPros] = useState(true);
  const [fuDate, setFuDate] = useState('');
  const [fuTime, setFuTime] = useState('11:00');
  const [fuNotes, setFuNotes] = useState('');
  const [fuWa, setFuWa] = useState(true);

  const loadCalls = useCallback(async () => {
    const params = new URLSearchParams();
    if (prospectiveOnly) params.set('prospectiveOnly', 'true');
    if (statusFilter !== 'all') params.set('status', statusFilter);
    if (priorityFilter !== 'all') params.set('priority', priorityFilter);
    if (dueFilter !== 'all') params.set('followUpDue', dueFilter);
    if (search.trim()) params.set('search', search.trim());

    const [callRes, prodRes] = await Promise.all([
      apiFetch<{ calls: Telecall[]; stats: typeof stats }>(`/api/telecalling?${params.toString()}`),
      apiFetch<{ products: Array<{ id: number; name: string }> }>('/api/products'),
    ]);
    setCalls(callRes.calls);
    setStats(callRes.stats);
    setProducts(prodRes.products);
  }, [prospectiveOnly, statusFilter, priorityFilter, dueFilter, search]);

  useEffect(() => {
    loadCalls().catch(() => {});
  }, [loadCalls]);

  const handleQuickStatus = async (call: Telecall, newStatus: string) => {
    await apiFetch(`/api/telecalling/${call.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ callStatus: newStatus }),
    });
    await loadCalls();
  };

  const handleCreateCall = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/telecalling', {
      method: 'POST',
      body: JSON.stringify({
        prospectName: pName,
        companyName: cName,
        phone,
        email: email || null,
        productId: prodId ? Number(prodId) : null,
        callStatus: status,
        isProspective: status === 'prospective' || status === 'follow_up_scheduled',
        priority,
        nextFollowUpDate: nextDate || null,
        nextFollowUpTime: nextTime || null,
        notes: notes || null,
      }),
    });
    setAddOpen(false);
    setPName('');
    setCName('');
    setPhone('');
    setEmail('');
    setNotes('');
    await loadCalls();
  };

  const openFollowUp = (call: Telecall) => {
    setActiveCall(call);
    setFuStatus(call.callStatus === 'new' ? 'prospective' : call.callStatus);
    setFuPriority(call.priority);
    setFuPros(call.isProspective);
    setFuDate(call.nextFollowUpDate ?? new Date(Date.now() + 86400000).toISOString().slice(0, 10));
    setFuTime(call.nextFollowUpTime ?? '11:00');
    setFuNotes('');
    setFollowOpen(true);
  };

  const handleSaveFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCall) return;
    await apiFetch(`/api/telecalling/${activeCall.id}/follow-up`, {
      method: 'POST',
      body: JSON.stringify({
        status: fuStatus,
        priority: fuPriority,
        isProspective: fuPros,
        nextFollowUpDate: fuDate || null,
        nextFollowUpTime: fuTime || null,
        outcomeNotes: fuNotes,
        sendWhatsappFollowup: fuWa,
      }),
    });
    setFollowOpen(false);
    await loadCalls();
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this telecalling record?')) return;
    await apiFetch(`/api/telecalling/${id}`, { method: 'DELETE' });
    await loadCalls();
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <PhoneCall className="w-6 h-6 text-indigo-600" />
              Telecalling, Prospective Calls &amp; Follow-Ups
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Filter prospective leads, update live call statuses, log follow-up outcomes, and trigger automated WhatsApp updates.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Log New Call
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-white border border-slate-200">
            <div className="text-xs font-semibold text-slate-500 uppercase">Total Calls</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{stats.totalCalls}</div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200">
            <div className="text-xs font-semibold text-slate-500 uppercase">Prospective Calls</div>
            <div className="text-2xl font-bold text-indigo-700 mt-1">{stats.prospectiveCount}</div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200">
            <div className="text-xs font-semibold text-slate-500 uppercase">Follow-Ups Due Today</div>
            <div className="text-2xl font-bold text-amber-600 mt-1">{stats.dueToday}</div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200">
            <div className="text-xs font-semibold text-slate-500 uppercase">Converted</div>
            <div className="text-2xl font-bold text-emerald-700 mt-1">{stats.converted}</div>
          </div>
        </div>

        {/* Quick Filter Bar */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => { setProspectiveOnly(!prospectiveOnly); }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 ${
                prospectiveOnly
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Star className="w-3.5 h-3.5" /> Prospective Calls Only
            </button>
            <button
              type="button"
              onClick={() => setDueFilter(dueFilter === 'today' ? 'all' : 'today')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 ${
                dueFilter === 'today'
                  ? 'bg-amber-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <CalendarClock className="w-3.5 h-3.5" /> Due Today
            </button>
            <button
              type="button"
              onClick={() => setDueFilter(dueFilter === 'overdue' ? 'all' : 'overdue')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                dueFilter === 'overdue'
                  ? 'bg-rose-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Overdue Follow-Ups
            </button>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search prospect, company, phone..."
                className="erp-input pl-9"
              />
            </div>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="erp-input">
              <option value="all">All Call Statuses</option>
              {CALL_STATUSES.map((s) => (
                <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
              ))}
            </select>
            <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="erp-input">
              <option value="all">All Priorities</option>
              <option value="hot">Hot</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
        </div>

        <ResponsiveTable
          caption="Telecalling & prospective follow-up queue"
          headers={['Prospect & Company', 'Product & Priority', 'Call Status', 'Next Follow-Up', 'Latest Notes', 'Actions']}
        >
          {calls.length === 0 ? (
            <tr>
              <td colSpan={6} className="text-center py-8 text-sm text-slate-400">No telecalling records match these filters.</td>
            </tr>
          ) : (
            calls.map((c) => (
              <tr key={c.id}>
                <th>
                  <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                    {c.prospectName}
                    {c.isProspective && <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 text-[10px] font-bold">PROSPECTIVE</span>}
                  </div>
                  <div className="text-xs font-normal text-slate-500">{c.companyName} • {c.phone}</div>
                </th>
                <td data-label="Product & Priority">
                  <div className="text-xs font-medium text-slate-800">{c.productName || 'General ERP'}</div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${statusBadgeClass(c.priority === 'hot' ? 'critical' : c.priority)}`}>
                    {c.priority}
                  </span>
                </td>
                <td data-label="Call Status">
                  <select
                    value={c.callStatus}
                    onChange={(e) => handleQuickStatus(c, e.target.value)}
                    className="text-xs font-semibold border border-slate-200 rounded-lg px-2 py-1 bg-white"
                  >
                    {CALL_STATUSES.map((s) => (
                      <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                    ))}
                  </select>
                </td>
                <td data-label="Next Follow-Up">
                  <div className="text-xs">
                    <div className="font-semibold text-slate-900">{c.nextFollowUpDate || 'Not scheduled'}</div>
                    <div className="text-slate-500">{c.nextFollowUpTime || ''}</div>
                  </div>
                </td>
                <td data-label="Latest Notes">
                  <span className="text-xs text-slate-600 line-clamp-2 max-w-xs">{c.notes || '—'}</span>
                </td>
                <td data-label="Actions">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openFollowUp(c)}
                      className="px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100"
                    >
                      Follow Up
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(c.id)}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                      aria-label="Delete call"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </ResponsiveTable>
      </div>

      {/* Add Call Modal */}
      <ModalDialog open={addOpen} onClose={() => setAddOpen(false)} title="Log Telecalling Prospect">
        <form onSubmit={handleCreateCall} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div><label className="erp-label">Prospect Name *</label><input required value={pName} onChange={(e) => setPName(e.target.value)} className="erp-input" /></div>
            <div><label className="erp-label">Company *</label><input required value={cName} onChange={(e) => setCName(e.target.value)} className="erp-input" /></div>
            <div><label className="erp-label">Phone *</label><input required value={phone} onChange={(e) => setPhone(e.target.value)} className="erp-input" /></div>
            <div><label className="erp-label">Email</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="erp-input" /></div>
            <div>
              <label className="erp-label">Product</label>
              <select value={prodId} onChange={(e) => setProdId(e.target.value)} className="erp-input">
                <option value="">General ERP</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="erp-label">Initial Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value)} className="erp-input">
                {CALL_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
              </select>
            </div>
            <div>
              <label className="erp-label">Priority</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value)} className="erp-input">
                <option value="hot">Hot</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="erp-label">Follow-up Date</label><input type="date" value={nextDate} onChange={(e) => setNextDate(e.target.value)} className="erp-input" /></div>
              <div><label className="erp-label">Time</label><input type="time" value={nextTime} onChange={(e) => setNextTime(e.target.value)} className="erp-input" /></div>
            </div>
          </div>
          <div><label className="erp-label">Call Notes</label><textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="erp-input" /></div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold">Save Call</button>
          </div>
        </form>
      </ModalDialog>

      {/* Follow-Up Modal */}
      <ModalDialog open={followOpen} onClose={() => setFollowOpen(false)} title={`Follow-Up: ${activeCall?.prospectName ?? ''}`}>
        <form onSubmit={handleSaveFollowUp} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="erp-label">Updated Call Status</label>
              <select value={fuStatus} onChange={(e) => setFuStatus(e.target.value)} className="erp-input">
                {CALL_STATUSES.filter((s) => s !== 'new').map((s) => (
                  <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="erp-label">Priority</label>
              <select value={fuPriority} onChange={(e) => setFuPriority(e.target.value)} className="erp-input">
                <option value="hot">Hot</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            <div><label className="erp-label">Next Follow-Up Date</label><input type="date" value={fuDate} onChange={(e) => setFuDate(e.target.value)} className="erp-input" /></div>
            <div><label className="erp-label">Next Follow-Up Time</label><input type="time" value={fuTime} onChange={(e) => setFuTime(e.target.value)} className="erp-input" /></div>
          </div>

          <div className="flex flex-wrap gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
              <input type="checkbox" checked={fuPros} onChange={(e) => setFuPros(e.target.checked)} />
              Mark as Prospective Call
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
              <input type="checkbox" checked={fuWa} onChange={(e) => setFuWa(e.target.checked)} />
              Send WhatsApp Follow-Up Message
            </label>
          </div>

          <div>
            <label className="erp-label">Outcome / Follow-Up Notes *</label>
            <textarea required rows={3} value={fuNotes} onChange={(e) => setFuNotes(e.target.value)} className="erp-input" placeholder="Discuss pricing, demo feedback, next steps..." />
          </div>

          {activeCall && activeCall.logs.length > 0 && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 max-h-36 overflow-y-auto space-y-2">
              <div className="text-[11px] font-bold text-slate-500 uppercase">Previous Call History</div>
              {activeCall.logs.map((lg) => (
                <div key={lg.id} className="text-xs border-b border-slate-200 pb-1 last:border-0">
                  <span className="font-semibold capitalize">{lg.status.replace(/_/g, ' ')}</span> — {lg.outcomeNotes}
                  <span className="text-slate-400 ml-2">({lg.loggedBy})</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFollowOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold">Save Follow-Up</button>
          </div>
        </form>
      </ModalDialog>
    </AppShell>
  );
}
