'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  UserCheck,
  MessageSquarePlus,
  PhoneCall,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ResponsiveTable } from '@/components/ResponsiveTable';
import { ModalDialog } from '@/components/ModalDialog';
import { apiFetch } from '@/lib/api';
import { formatINR, statusBadgeClass } from '@/lib/format';

interface CrmActivity {
  id: number;
  type: string;
  summary: string;
  activityDate: string;
  createdBy: string;
}

interface CrmLead {
  id: number;
  leadNumber: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  source: string;
  interestedProductId: number | null;
  productName: string;
  estimatedValue: string;
  stage: 'new' | 'contacted' | 'qualified' | 'proposal' | 'won' | 'lost';
  assignedToId: number | null;
  assigneeName: string;
  nextFollowUp: string | null;
  notes: string | null;
  convertedCustomerId: number | null;
  activities: CrmActivity[];
}

interface OptionItem {
  id: number;
  name: string;
}

export default function CrmPage() {
  const [leads, setLeads] = useState<CrmLead[]>([]);
  const [products, setProducts] = useState<OptionItem[]>([]);
  const [reps, setReps] = useState<OptionItem[]>([]);
  const [stageFilter, setStageFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  // Lead CRUD modal
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<CrmLead | null>(null);
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [source, setSource] = useState('website');
  const [productId, setProductId] = useState<string>('');
  const [assignedToId, setAssignedToId] = useState<string>('');
  const [estimatedValue, setEstimatedValue] = useState('35000');
  const [stage, setStage] = useState<CrmLead['stage']>('new');
  const [nextFollowUp, setNextFollowUp] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');

  // Activity modal
  const [activityLead, setActivityLead] = useState<CrmLead | null>(null);
  const [actType, setActType] = useState('call');
  const [actSummary, setActSummary] = useState('');
  const [actDate, setActDate] = useState(new Date().toISOString().slice(0, 10));

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [leadRes, prodRes, repRes] = await Promise.all([
        apiFetch<{ leads: CrmLead[] }>('/api/crm/leads'),
        apiFetch<{ products: OptionItem[] }>('/api/products'),
        apiFetch<{ salesPersons: OptionItem[] }>('/api/sales-team'),
      ]);
      setLeads(leadRes.leads);
      setProducts(prodRes.products);
      setReps(repRes.salesPersons);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openNewLead = () => {
    setEditingLead(null);
    setName('');
    setCompany('');
    setEmail('');
    setPhone('');
    setSource('website');
    setProductId(products[0]?.id ? String(products[0].id) : '');
    setAssignedToId(reps[0]?.id ? String(reps[0].id) : '');
    setEstimatedValue('35000');
    setStage('new');
    setNextFollowUp(new Date().toISOString().slice(0, 10));
    setNotes('');
    setLeadModalOpen(true);
  };

  const openEditLead = (lead: CrmLead) => {
    setEditingLead(lead);
    setName(lead.name);
    setCompany(lead.company);
    setEmail(lead.email);
    setPhone(lead.phone);
    setSource(lead.source);
    setProductId(lead.interestedProductId ? String(lead.interestedProductId) : '');
    setAssignedToId(lead.assignedToId ? String(lead.assignedToId) : '');
    setEstimatedValue(lead.estimatedValue);
    setStage(lead.stage);
    setNextFollowUp(lead.nextFollowUp ?? '');
    setNotes(lead.notes ?? '');
    setLeadModalOpen(true);
  };

  const handleSaveLead = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name,
      company,
      email,
      phone,
      source,
      interestedProductId: productId ? Number(productId) : null,
      assignedToId: assignedToId ? Number(assignedToId) : null,
      estimatedValue: Number(estimatedValue),
      stage,
      nextFollowUp: nextFollowUp || null,
      notes: notes || null,
    };
    try {
      if (editingLead) {
        await apiFetch(`/api/crm/leads/${editingLead.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/api/crm/leads', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setLeadModalOpen(false);
      await loadAll();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to save lead');
    }
  };

  const handleDeleteLead = async (id: number) => {
    if (!confirm('Delete this CRM lead?')) return;
    try {
      await apiFetch(`/api/crm/leads/${id}`, { method: 'DELETE' });
      await loadAll();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete lead');
    }
  };

  const handleConvert = async (id: number) => {
    try {
      await apiFetch(`/api/crm/leads/${id}/convert`, { method: 'POST' });
      await loadAll();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Conversion failed');
    }
  };

  const handleAddActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activityLead) return;
    try {
      await apiFetch(`/api/crm/leads/${activityLead.id}/activities`, {
        method: 'POST',
        body: JSON.stringify({
          type: actType,
          summary: actSummary,
          activityDate: actDate,
        }),
      });
      setActSummary('');
      await loadAll();
      setActivityLead(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to log activity');
    }
  };

  const filtered = leads.filter(
    (l) => stageFilter === 'all' || l.stage === stageFilter
  );

  const openPipelineVal = leads
    .filter((l) => !['won', 'lost'].includes(l.stage))
    .reduce((s, l) => s + Number(l.estimatedValue), 0);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              CRM &amp; Lead Pipeline
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Capture leads, log calls &amp; demos, schedule follow-ups, and convert qualified prospects into B2B customers.
            </p>
          </div>
          <button
            type="button"
            onClick={openNewLead}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 inline-flex items-center gap-1.5 self-start"
          >
            <Plus className="w-4 h-4" /> New Lead
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-white border border-slate-200">
            <div className="text-xs font-semibold text-slate-500 uppercase">Total Leads</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{leads.length}</div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200">
            <div className="text-xs font-semibold text-slate-500 uppercase">Qualified / Proposal</div>
            <div className="text-2xl font-bold text-indigo-700 mt-1">
              {leads.filter((l) => l.stage === 'qualified' || l.stage === 'proposal').length}
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200">
            <div className="text-xs font-semibold text-slate-500 uppercase">Open Pipeline Value</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{formatINR(openPipelineVal)}</div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200">
            <div className="text-xs font-semibold text-slate-500 uppercase">Converted Won</div>
            <div className="text-2xl font-bold text-emerald-700 mt-1">
              {leads.filter((l) => l.stage === 'won').length}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {['all', 'new', 'contacted', 'qualified', 'proposal', 'won', 'lost'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStageFilter(st)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize border ${
                stageFilter === st
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse" />
        ) : (
          <ResponsiveTable
            caption="CRM leads pipeline"
            headers={[
              'Lead #',
              'Contact & Company',
              'Product Interest',
              'Owner & Source',
              'Est. Value',
              'Stage',
              'Follow-Up',
              'Actions',
            ]}
          >
            {filtered.map((lead) => (
              <tr key={lead.id}>
                <th>{lead.leadNumber}</th>
                <td data-label="Contact & Company">
                  <div className="font-semibold text-slate-900">{lead.company}</div>
                  <div className="text-xs text-slate-500">{lead.name} • {lead.phone}</div>
                </td>
                <td data-label="Product Interest">{lead.productName}</td>
                <td data-label="Owner & Source">
                  <div className="text-xs font-medium text-slate-800">{lead.assigneeName}</div>
                  <div className="text-[11px] text-slate-500 capitalize">{lead.source.replace('_', ' ')}</div>
                </td>
                <td data-label="Est. Value" className="font-semibold">
                  {formatINR(lead.estimatedValue)}
                </td>
                <td data-label="Stage">
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${statusBadgeClass(lead.stage)}`}>
                    {lead.stage}
                  </span>
                </td>
                <td data-label="Follow-Up" className="text-xs">
                  {lead.nextFollowUp || '—'}
                </td>
                <td data-label="Actions">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setActivityLead(lead)}
                      title="Log Activity"
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                    >
                      <MessageSquarePlus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditLead(lead)}
                      title="Edit Lead"
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    {!lead.convertedCustomerId && lead.stage !== 'lost' && (
                      <button
                        type="button"
                        onClick={() => handleConvert(lead.id)}
                        title="Convert to B2B Customer"
                        className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 inline-flex items-center gap-1"
                      >
                        <UserCheck className="w-3.5 h-3.5" /> Convert
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteLead(lead.id)}
                      title="Delete Lead"
                      className="p-1.5 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </ResponsiveTable>
        )}
      </div>

      {/* Add / Edit Lead Modal */}
      <ModalDialog
        open={leadModalOpen}
        onClose={() => setLeadModalOpen(false)}
        title={editingLead ? `Edit Lead — ${editingLead.leadNumber}` : 'Create CRM Lead'}
      >
        <form onSubmit={handleSaveLead} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Name *</label>
              <input className="erp-input" required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Company *</label>
              <input className="erp-input" required value={company} onChange={(e) => setCompany(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
              <input className="erp-input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone *</label>
              <input className="erp-input" type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Lead Source</label>
              <select className="erp-input" value={source} onChange={(e) => setSource(e.target.value)}>
                <option value="website">Website</option>
                <option value="referral">Referral</option>
                <option value="field_visit">Field Visit</option>
                <option value="campaign">Ad Campaign</option>
                <option value="cold_call">Cold Call</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Pipeline Stage</label>
              <select className="erp-input" value={stage} onChange={(e) => setStage(e.target.value as CrmLead['stage'])}>
                <option value="new">New</option>
                <option value="contacted">Contacted</option>
                <option value="qualified">Qualified</option>
                <option value="proposal">Proposal Sent</option>
                <option value="won">Won</option>
                <option value="lost">Lost</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Interested Product</label>
              <select className="erp-input" value={productId} onChange={(e) => setProductId(e.target.value)}>
                <option value="">General Inquiry</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Salesperson</label>
              <select className="erp-input" value={assignedToId} onChange={(e) => setAssignedToId(e.target.value)}>
                <option value="">Unassigned</option>
                {reps.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Estimated Value (INR)</label>
              <input className="erp-input" type="number" min="0" value={estimatedValue} onChange={(e) => setEstimatedValue(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Next Follow-Up</label>
              <input className="erp-input" type="date" value={nextFollowUp} onChange={(e) => setNextFollowUp(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
            <textarea className="erp-input" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setLeadModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Save Lead</button>
          </div>
        </form>
      </ModalDialog>

      {/* Activity Timeline & Log Modal */}
      <ModalDialog
        open={Boolean(activityLead)}
        onClose={() => setActivityLead(null)}
        title={activityLead ? `Activities — ${activityLead.company}` : ''}
        subtitle={activityLead ? `Lead ${activityLead.leadNumber} • ${activityLead.name}` : ''}
      >
        {activityLead && (
          <div className="space-y-4">
            <form onSubmit={handleAddActivity} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Log New Activity / Follow-Up
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select className="erp-input" value={actType} onChange={(e) => setActType(e.target.value)}>
                  <option value="call">Phone Call</option>
                  <option value="demo">Product Demo</option>
                  <option value="meeting">Meeting</option>
                  <option value="email">Email</option>
                  <option value="note">Internal Note</option>
                </select>
                <input className="erp-input" type="date" required value={actDate} onChange={(e) => setActDate(e.target.value)} />
              </div>
              <input
                className="erp-input"
                required
                placeholder="Summary of call, demo feedback, or next step..."
                value={actSummary}
                onChange={(e) => setActSummary(e.target.value)}
              />
              <div className="flex justify-end">
                <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold inline-flex items-center gap-1">
                  <PhoneCall className="w-3.5 h-3.5" /> Log Activity
                </button>
              </div>
            </form>

            <div className="space-y-2">
              {activityLead.activities.length === 0 ? (
                <p className="text-xs text-slate-500">No activities logged yet.</p>
              ) : (
                activityLead.activities.map((a) => (
                  <div key={a.id} className="p-3 rounded-xl border border-slate-200 bg-white text-xs">
                    <div className="flex justify-between font-semibold text-slate-700">
                      <span className="uppercase text-indigo-600">{a.type}</span>
                      <span>{a.activityDate} • {a.createdBy}</span>
                    </div>
                    <p className="text-slate-700 mt-1">{a.summary}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </ModalDialog>
    </AppShell>
  );
}
