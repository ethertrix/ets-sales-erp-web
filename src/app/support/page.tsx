'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Bot,
  Headphones,
  MessageSquareWarning,
  Pencil,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ResponsiveTable } from '@/components/ResponsiveTable';
import { ModalDialog } from '@/components/ModalDialog';
import { apiFetch } from '@/lib/api';
import { formatDate, statusBadgeClass } from '@/lib/format';

interface SupportAgent {
  id: number;
  name: string;
  email: string;
  phone: string;
  department: string;
  specialization: string;
  status: string;
}

interface SupportTicket {
  id: number;
  ticketNumber: string;
  customerId: number | null;
  productId: number | null;
  assignedAgentId: number | null;
  customerName: string;
  productName: string;
  agentName: string;
  subject: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  resolutionNotes: string | null;
  createdAt: string;
}

interface OptionItem {
  id: number;
  name?: string;
  companyName?: string;
  employeeCode?: string;
  department?: string;
}

export default function SupportPage() {
  const [tab, setTab] = useState<'tickets' | 'agents' | 'chatbot'>('tickets');
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [agents, setAgents] = useState<SupportAgent[]>([]);
  const [customers, setCustomers] = useState<OptionItem[]>([]);
  const [products, setProducts] = useState<OptionItem[]>([]);
  const [hrEmployees, setHrEmployees] = useState<OptionItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Ticket Modal
  const [tktModal, setTktModal] = useState(false);
  const [editingTicket, setEditingTicket] = useState<SupportTicket | null>(null);
  const [tSubject, setTSubject] = useState('');
  const [tDesc, setTDesc] = useState('');
  const [tCat, setTCat] = useState('complaint');
  const [tPriority, setTPriority] = useState('medium');
  const [tStatus, setTStatus] = useState('open');
  const [tCustId, setTCustId] = useState('');
  const [tProdId, setTProdId] = useState('');
  const [tAgentId, setTAgentId] = useState('');
  const [tResNotes, setTResNotes] = useState('');

  // Agent Modal
  const [agentModal, setAgentModal] = useState(false);
  const [editingAgent, setEditingAgent] = useState<SupportAgent | null>(null);
  const [aEmpId, setAEmpId] = useState('');
  const [aName, setAName] = useState('');
  const [aEmail, setAEmail] = useState('');
  const [aPhone, setAPhone] = useState('');
  const [aDept, setADept] = useState('Customer Care');
  const [aSpec, setASpec] = useState('All ERP Products');
  const [aStatus, setAStatus] = useState('active');

  // Chatbot
  const [chatInput, setChatInput] = useState('');
  const [chatLog, setChatLog] = useState<Array<{ sender: 'bot' | 'user'; text: string }>>([
    {
      sender: 'bot',
      text: 'Hello! I am the Ethertrix Customer Care & ERP Assistant. Ask about any of our 20+ products, plan pricing, GST invoices, or type "raise ticket: <your issue>" to log a complaint.',
    },
  ]);
  const [chatBusy, setChatBusy] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [tRes, aRes, cRes, pRes, hrRes] = await Promise.all([
        apiFetch<{ tickets: SupportTicket[] }>('/api/support/tickets'),
        apiFetch<{ agents: SupportAgent[] }>('/api/support/agents'),
        apiFetch<{ customers: OptionItem[] }>('/api/customers'),
        apiFetch<{ products: OptionItem[] }>('/api/products'),
        apiFetch<{ employees: OptionItem[] }>('/api/hr/employees'),
      ]);
      setTickets(tRes.tickets);
      setAgents(aRes.agents);
      setCustomers(cRes.customers);
      setProducts(pRes.products);
      setHrEmployees(hrRes.employees);
      if (hrRes.employees[0]) setAEmpId((v) => v || String(hrRes.employees[0].id));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openNewTicket = () => {
    setEditingTicket(null);
    setTSubject('');
    setTDesc('');
    setTCat('complaint');
    setTPriority('medium');
    setTStatus('open');
    setTCustId(customers[0]?.id ? String(customers[0].id) : '');
    setTProdId(products[0]?.id ? String(products[0].id) : '');
    setTAgentId(agents[0]?.id ? String(agents[0].id) : '');
    setTResNotes('');
    setTktModal(true);
  };

  const openEditTicket = (t: SupportTicket) => {
    setEditingTicket(t);
    setTSubject(t.subject);
    setTDesc(t.description);
    setTCat(t.category);
    setTPriority(t.priority);
    setTStatus(t.status);
    setTCustId(t.customerId ? String(t.customerId) : '');
    setTProdId(t.productId ? String(t.productId) : '');
    setTAgentId(t.assignedAgentId ? String(t.assignedAgentId) : '');
    setTResNotes(t.resolutionNotes ?? '');
    setTktModal(true);
  };

  const saveTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      subject: tSubject,
      description: tDesc,
      category: tCat,
      priority: tPriority,
      status: tStatus,
      customerId: tCustId ? Number(tCustId) : null,
      productId: tProdId ? Number(tProdId) : null,
      assignedAgentId: tAgentId ? Number(tAgentId) : null,
      resolutionNotes: tResNotes || null,
    };
    try {
      if (editingTicket) {
        await apiFetch(`/api/support/tickets/${editingTicket.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/api/support/tickets', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setTktModal(false);
      await loadAll();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to save ticket');
    }
  };

  const deleteTicket = async (id: number) => {
    if (!confirm('Delete this support ticket?')) return;
    await apiFetch(`/api/support/tickets/${id}`, { method: 'DELETE' });
    await loadAll();
  };

  const openNewAgent = () => {
    setEditingAgent(null);
    setAName('');
    setAEmail('');
    setAPhone('');
    setADept('Customer Care');
    setASpec('All ERP Products');
    setAStatus('active');
    setAgentModal(true);
  };

  const openEditAgent = (a: SupportAgent) => {
    setEditingAgent(a);
    setAName(a.name);
    setAEmail(a.email);
    setAPhone(a.phone);
    setADept(a.department);
    setASpec(a.specialization);
    setAStatus(a.status);
    setAgentModal(true);
  };

  const saveAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingAgent) {
        await apiFetch(`/api/support/agents/${editingAgent.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name: aName,
            email: aEmail,
            phone: aPhone,
            department: aDept,
            specialization: aSpec,
            status: aStatus,
          }),
        });
      } else {
        await apiFetch('/api/support/agents', {
          method: 'POST',
          body: JSON.stringify({
            employeeId: Number(aEmpId),
            specialization: aSpec,
            status: aStatus,
          }),
        });
      }
      setAgentModal(false);
      await loadAll();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to save agent');
    }
  };

  const deleteAgent = async (id: number) => {
    if (!confirm('Remove this support agent?')) return;
    await apiFetch(`/api/support/agents/${id}`, { method: 'DELETE' });
    await loadAll();
  };

  const sendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || chatBusy) return;
    const msg = chatInput.trim();
    setChatInput('');
    setChatLog((prev) => [...prev, { sender: 'user', text: msg }]);
    setChatBusy(true);
    try {
      const res = await apiFetch<{ reply: string; createdTicket?: unknown }>('/api/support/chatbot', {
        method: 'POST',
        body: JSON.stringify({ message: msg }),
      });
      setChatLog((prev) => [...prev, { sender: 'bot', text: res.reply }]);
      if (res.createdTicket) await loadAll();
    } catch (err) {
      setChatLog((prev) => [
        ...prev,
        { sender: 'bot', text: err instanceof Error ? err.message : 'Error contacting assistant.' },
      ]);
    } finally {
      setChatBusy(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Customer Care, Support Team &amp; Chatbot
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Manage customer complaints, technical issues, support agents, and automated chatbot assistance.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={openNewAgent}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
            >
              <Headphones className="w-4 h-4" /> Add Support Agent
            </button>
            <button
              type="button"
              onClick={openNewTicket}
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> New Complaint / Ticket
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          <button
            type="button"
            onClick={() => setTab('tickets')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 ${
              tab === 'tickets' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 border border-slate-200'
            }`}
          >
            <MessageSquareWarning className="w-4 h-4" /> Complaints &amp; Issues ({tickets.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('agents')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 ${
              tab === 'agents' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 border border-slate-200'
            }`}
          >
            <Headphones className="w-4 h-4" /> Support Team ({agents.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('chatbot')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 ${
              tab === 'chatbot' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 border border-slate-200'
            }`}
          >
            <Bot className="w-4 h-4" /> AI Support Chatbot
          </button>
        </div>

        {loading ? (
          <div className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse" />
        ) : (
          <>
            {tab === 'tickets' && (
              <ResponsiveTable
                caption="Customer complaints and support tickets"
                headers={[
                  'Ticket #',
                  'Subject & Customer',
                  'Category',
                  'Priority',
                  'Assigned To',
                  'Status',
                  'Created',
                  'Actions',
                ]}
              >
                {tickets.map((t) => (
                  <tr key={t.id}>
                    <th>{t.ticketNumber}</th>
                    <td data-label="Subject & Customer">
                      <div className="font-semibold text-slate-900">{t.subject}</div>
                      <div className="text-xs text-slate-500">{t.customerName} • {t.productName}</div>
                    </td>
                    <td data-label="Category" className="capitalize text-xs font-medium">
                      {t.category.replace('_', ' ')}
                    </td>
                    <td data-label="Priority">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium border capitalize ${statusBadgeClass(t.priority)}`}>
                        {t.priority}
                      </span>
                    </td>
                    <td data-label="Assigned To">{t.agentName}</td>
                    <td data-label="Status">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium border capitalize ${statusBadgeClass(t.status)}`}>
                        {t.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td data-label="Created">{formatDate(t.createdAt)}</td>
                    <td data-label="Actions">
                      <div className="flex items-center gap-1.5">
                        <button type="button" onClick={() => openEditTicket(t)} title="Edit Ticket" className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100">
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => deleteTicket(t.id)} title="Delete Ticket" className="p-1.5 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </ResponsiveTable>
            )}

            {tab === 'agents' && (
              <ResponsiveTable
                caption="Support team directory"
                headers={['Agent', 'Contact', 'Department', 'Specialization', 'Status', 'Actions']}
              >
                {agents.map((a) => (
                  <tr key={a.id}>
                    <th>{a.name}</th>
                    <td data-label="Contact">
                      <div className="text-xs text-slate-800">{a.email}</div>
                      <div className="text-xs text-slate-500">{a.phone}</div>
                    </td>
                    <td data-label="Department">{a.department}</td>
                    <td data-label="Specialization">{a.specialization}</td>
                    <td data-label="Status">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium border capitalize ${statusBadgeClass(a.status)}`}>
                        {a.status}
                      </span>
                    </td>
                    <td data-label="Actions">
                      <div className="flex items-center gap-1.5">
                        <button type="button" onClick={() => openEditAgent(a)} title="Edit Agent" className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100">
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => deleteAgent(a.id)} title="Delete Agent" className="p-1.5 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </ResponsiveTable>
            )}

            {tab === 'chatbot' && (
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col h-[500px]">
                <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center gap-2">
                  <Bot className="w-5 h-5 text-indigo-600" />
                  <div>
                    <div className="text-sm font-bold text-slate-900">Ethertrix AI Support Chatbot</div>
                    <div className="text-xs text-slate-500">Connected to live 20-Product Catalog &amp; Ticket System</div>
                  </div>
                </div>
                <div className="flex-1 p-5 overflow-y-auto space-y-3">
                  {chatLog.map((m, idx) => (
                    <div key={idx} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm whitespace-pre-line ${
                          m.sender === 'user'
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-800'
                        }`}
                      >
                        {m.text}
                      </div>
                    </div>
                  ))}
                </div>
                <form onSubmit={sendChat} className="p-3 border-t border-slate-200 flex gap-2">
                  <input
                    className="erp-input flex-1"
                    placeholder='Ask about a product, billing, or type "raise ticket: Printer not syncing"...'
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                  />
                  <button
                    type="submit"
                    disabled={chatBusy}
                    className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 inline-flex items-center gap-1.5"
                  >
                    <Send className="w-4 h-4" /> Send
                  </button>
                </form>
              </div>
            )}
          </>
        )}
      </div>

      {/* Ticket Modal */}
      <ModalDialog
        open={tktModal}
        onClose={() => setTktModal(false)}
        title={editingTicket ? `Edit Ticket — ${editingTicket.ticketNumber}` : 'Create Complaint / Support Ticket'}
      >
        <form onSubmit={saveTicket} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Subject *</label>
            <input className="erp-input" required value={tSubject} onChange={(e) => setTSubject(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description *</label>
            <textarea className="erp-input" rows={3} required value={tDesc} onChange={(e) => setTDesc(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select className="erp-input" value={tCat} onChange={(e) => setTCat(e.target.value)}>
                <option value="complaint">Complaint</option>
                <option value="bug">Bug / Issue</option>
                <option value="billing">Billing</option>
                <option value="onboarding">Onboarding</option>
                <option value="feature_request">Feature Request</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
              <select className="erp-input" value={tPriority} onChange={(e) => setTPriority(e.target.value)}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select className="erp-input" value={tStatus} onChange={(e) => setTStatus(e.target.value)}>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="waiting_customer">Waiting Customer</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Customer</label>
              <select className="erp-input" value={tCustId} onChange={(e) => setTCustId(e.target.value)}>
                <option value="">General</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>{c.companyName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Product</label>
              <select className="erp-input" value={tProdId} onChange={(e) => setTProdId(e.target.value)}>
                <option value="">All Products</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Assign Agent</label>
              <select className="erp-input" value={tAgentId} onChange={(e) => setTAgentId(e.target.value)}>
                <option value="">Unassigned</option>
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Resolution Notes</label>
            <input className="erp-input" value={tResNotes} onChange={(e) => setTResNotes(e.target.value)} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setTktModal(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Save Ticket</button>
          </div>
        </form>
      </ModalDialog>

      {/* Agent Modal */}
      <ModalDialog
        open={agentModal}
        onClose={() => setAgentModal(false)}
        title={editingAgent ? `Edit Agent — ${editingAgent.name}` : 'Assign HR Employee as Support Agent'}
      >
        <form onSubmit={saveAgent} className="space-y-4">
          {!editingAgent ? (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Select HR Employee *</label>
              <select className="erp-input" required value={aEmpId} onChange={(e) => setAEmpId(e.target.value)}>
                {hrEmployees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.employeeCode} — {emp.name} ({emp.department})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Name *</label>
                <input className="erp-input" required value={aName} onChange={(e) => setAName(e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
                <input className="erp-input" type="email" required value={aEmail} onChange={(e) => setAEmail(e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone *</label>
                <input className="erp-input" required value={aPhone} onChange={(e) => setAPhone(e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
                <input className="erp-input" value={aDept} onChange={(e) => setADept(e.target.value)} />
              </div>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Specialization</label>
              <input className="erp-input" value={aSpec} onChange={(e) => setASpec(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select className="erp-input" value={aStatus} onChange={(e) => setAStatus(e.target.value)}>
                <option value="active">Active</option>
                <option value="busy">Busy</option>
                <option value="offline">Offline</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setAgentModal(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Save Agent</button>
          </div>
        </form>
      </ModalDialog>
    </AppShell>
  );
}
