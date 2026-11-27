'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRightLeft,
  BarChart3,
  Download,
  MessageSquarePlus,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ModalDialog } from '@/components/ModalDialog';
import { ResponsiveTable } from '@/components/ResponsiveTable';
import { apiFetch } from '@/lib/api';
import { formatDate, formatINR, statusBadgeClass } from '@/lib/format';

interface AnalyticsResponse {
  summary: {
    totalOrders: number;
    confirmedOrders: number;
    totalRevenue: number;
    collectedRevenue: number;
    pendingReceivables: number;
    avgDealSize: number;
    conversionRate: number;
    activeSubscriptions: number;
    avgCustomerRating: number;
    feedbackCount: number;
  };
  stageBreakdown: Array<{ stage: string; count: number; amount: number }>;
  paymentBreakdown: Array<{ status: string; count: number; amount: number }>;
  productPerformance: Array<{
    productId: number;
    code: string;
    name: string;
    category: string;
    orders: number;
    units: number;
    revenue: number;
  }>;
  repLeaderboard: Array<{
    id: number;
    employeeCode: string;
    name: string;
    phone: string;
    territory: string;
    status: string;
    ordersCount: number;
    visitsCount: number;
    conversionsCount: number;
    monthlyTarget: number;
    achievedRevenue: number;
    targetAchievementPct: number;
    incentivesEarned: number;
    openAssignments: number;
  }>;
  orders: Array<{
    id: number;
    orderNumber: string;
    customerName: string;
    salesRepName: string;
    stage: string;
    paymentStatus: string;
    totalAmount: string;
    paidAmount: string;
    createdAt: string;
  }>;
  feedback: Array<{
    id: number;
    customerName: string;
    productName: string;
    salesPersonName: string;
    rating: number;
    sentiment: string;
    feedbackText: string;
    followUpRequired: boolean;
    recordedBy: string;
    createdAt: string;
  }>;
  assignments: Array<{
    id: number;
    assignmentDate: string;
    salesPersonId: number;
    salesPersonName: string;
    salesPersonStatus: string;
    productId: number;
    productName: string;
    customerName: string;
    targetVisits: number;
    targetDemos: number;
    targetConversions: number;
    status: string;
    notes: string | null;
  }>;
}

export default function SalesReportsPage() {
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [products, setProducts] = useState<Array<{ id: number; name: string }>>([]);
  const [customers, setCustomers] = useState<Array<{ id: number; companyName: string }>>([]);
  const [tab, setTab] = useState<'overview' | 'reps' | 'feedback' | 'handover'>('overview');

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [repFilter, setRepFilter] = useState('all');
  const [prodFilter, setProdFilter] = useState('all');
  const [stageFilter, setStageFilter] = useState('all');
  const [payFilter, setPayFilter] = useState('all');

  // Feedback Modal
  const [fbModal, setFbModal] = useState(false);
  const [fbCustomerId, setFbCustomerId] = useState('');
  const [fbProductId, setFbProductId] = useState('');
  const [fbRepId, setFbRepId] = useState('');
  const [fbRating, setFbRating] = useState('5');
  const [fbSentiment, setFbSentiment] = useState<'positive' | 'neutral' | 'negative'>('positive');
  const [fbText, setFbText] = useState('');
  const [fbFollowUp, setFbFollowUp] = useState(false);

  // Handover Export / Import
  const [fromRepId, setFromRepId] = useState('');
  const [toRepId, setToRepId] = useState('');
  const [handoverReason, setHandoverReason] = useState('Salesperson on leave / unavailable');
  const [importJsonText, setImportJsonText] = useState('');
  const [handoverMsg, setHandoverMsg] = useState('');

  const loadAnalytics = useCallback(async () => {
    const params = new URLSearchParams();
    if (startDate) params.set('startDate', startDate);
    if (endDate) params.set('endDate', endDate);
    if (repFilter !== 'all') params.set('salesPersonId', repFilter);
    if (prodFilter !== 'all') params.set('productId', prodFilter);
    if (stageFilter !== 'all') params.set('stage', stageFilter);
    if (payFilter !== 'all') params.set('paymentStatus', payFilter);

    const [analytics, prodRes, custRes] = await Promise.all([
      apiFetch<AnalyticsResponse>(`/api/sales-reports/analytics?${params.toString()}`),
      apiFetch<{ products: Array<{ id: number; name: string }> }>('/api/products'),
      apiFetch<{ customers: Array<{ id: number; companyName: string }> }>('/api/customers'),
    ]);
    setData(analytics);
    setProducts(prodRes.products);
    setCustomers(custRes.customers);
    if (!fromRepId && analytics.repLeaderboard.length > 0) {
      setFromRepId(String(analytics.repLeaderboard[0].id));
    }
    if (!toRepId && analytics.repLeaderboard.length > 1) {
      setToRepId(String(analytics.repLeaderboard[1].id));
    }
  }, [startDate, endDate, repFilter, prodFilter, stageFilter, payFilter, fromRepId, toRepId]);

  useEffect(() => {
    loadAnalytics().catch(() => {});
  }, [loadAnalytics]);

  const exportCsv = () => {
    if (!data) return;
    const header = ['Order #', 'Customer', 'Sales Rep', 'Stage', 'Payment', 'Total', 'Paid', 'Created'];
    const lines = data.orders.map((o) =>
      [o.orderNumber, `"${o.customerName}"`, `"${o.salesRepName}"`, o.stage, o.paymentStatus, o.totalAmount, o.paidAmount, o.createdAt.slice(0, 10)].join(',')
    );
    const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ethertrix-sales-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/sales-reports/feedback', {
      method: 'POST',
      body: JSON.stringify({
        customerId: fbCustomerId ? Number(fbCustomerId) : null,
        productId: fbProductId ? Number(fbProductId) : null,
        salesPersonId: fbRepId ? Number(fbRepId) : null,
        rating: Number(fbRating),
        sentiment: fbSentiment,
        feedbackText: fbText,
        followUpRequired: fbFollowUp,
      }),
    });
    setFbModal(false);
    setFbText('');
    await loadAnalytics();
  };

  const handleDeleteFeedback = async (id: number) => {
    if (!confirm('Delete this feedback entry?')) return;
    await apiFetch(`/api/sales-reports/feedback/${id}`, { method: 'DELETE' });
    await loadAnalytics();
  };

  const handleExportTasks = async () => {
    if (!fromRepId) return;
    const res = await apiFetch<{ tasks: unknown[]; count: number }>(
      `/api/sales-reports/assignments/export?salesPersonId=${fromRepId}`
    );
    const json = JSON.stringify(res, null, 2);
    setImportJsonText(json);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales-tasks-rep-${fromRepId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setHandoverMsg(`Exported ${res.count} open task(s). You can download or directly import them to another salesperson below.`);
  };

  const handleDirectReassign = async () => {
    if (!fromRepId || !toRepId || fromRepId === toRepId) {
      setHandoverMsg('Select two different salespersons for handover.');
      return;
    }
    const res = await apiFetch<{ transferredCount: number; assignedTo: string }>(
      '/api/sales-reports/assignments/import',
      {
        method: 'POST',
        body: JSON.stringify({
          fromSalesPersonId: Number(fromRepId),
          toSalesPersonId: Number(toRepId),
          reason: handoverReason,
        }),
      }
    );
    setHandoverMsg(`Transferred ${res.transferredCount} open assignment(s) to ${res.assignedTo} (+ WhatsApp alert sent).`);
    await loadAnalytics();
  };

  const handleImportJson = async () => {
    if (!toRepId || !importJsonText.trim()) return;
    try {
      const parsed = JSON.parse(importJsonText);
      const tasks = Array.isArray(parsed) ? parsed : parsed.tasks ?? [];
      const res = await apiFetch<{ transferredCount: number; assignedTo: string }>(
        '/api/sales-reports/assignments/import',
        {
          method: 'POST',
          body: JSON.stringify({
            toSalesPersonId: Number(toRepId),
            importedTasks: tasks,
            reason: handoverReason,
          }),
        }
      );
      setHandoverMsg(`Imported ${res.transferredCount} task(s) to ${res.assignedTo} (+ WhatsApp alert sent).`);
      await loadAnalytics();
    } catch {
      setHandoverMsg('Invalid JSON payload. Paste an exported task JSON file.');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setImportJsonText(String(reader.result ?? ''));
    reader.readAsText(file);
  };

  const summary = data?.summary;

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-6 h-6 text-indigo-600" />
              Advanced Sales Report &amp; Task Handover
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Sales funnel status, revenue collections, rep target achievement, customer feedback, and assignment export/import handover.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setFbModal(true)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
            >
              <MessageSquarePlus className="w-4 h-4 text-indigo-600" /> Add Customer Feedback
            </button>
            <button
              type="button"
              onClick={exportCsv}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 inline-flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" /> Export Sales CSV
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <div>
            <label className="text-[11px] font-semibold text-slate-500 uppercase">From Date</label>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="erp-input mt-1" />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-500 uppercase">To Date</label>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="erp-input mt-1" />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-500 uppercase">Salesperson</label>
            <select value={repFilter} onChange={(e) => setRepFilter(e.target.value)} className="erp-input mt-1">
              <option value="all">All Reps</option>
              {data?.repLeaderboard.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-500 uppercase">Product</label>
            <select value={prodFilter} onChange={(e) => setProdFilter(e.target.value)} className="erp-input mt-1">
              <option value="all">All 20 Products</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-500 uppercase">Sale Stage</label>
            <select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)} className="erp-input mt-1">
              <option value="all">All Stages</option>
              <option value="lead">Lead</option>
              <option value="quote">Quote</option>
              <option value="negotiation">Negotiation</option>
              <option value="confirmed">Confirmed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-500 uppercase">Payment Status</label>
            <select value={payFilter} onChange={(e) => setPayFilter(e.target.value)} className="erp-input mt-1">
              <option value="all">All Payments</option>
              <option value="paid">Paid</option>
              <option value="partial">Partial</option>
              <option value="unpaid">Unpaid</option>
            </select>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
          <div className="p-4 rounded-2xl bg-white border border-slate-200">
            <div className="text-[11px] font-semibold text-slate-500 uppercase">Total Sales</div>
            <div className="text-xl font-bold text-slate-900 mt-1">{formatINR(summary?.totalRevenue ?? 0)}</div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200">
            <div className="text-[11px] font-semibold text-slate-500 uppercase">Collected</div>
            <div className="text-xl font-bold text-emerald-700 mt-1">{formatINR(summary?.collectedRevenue ?? 0)}</div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200">
            <div className="text-[11px] font-semibold text-slate-500 uppercase">Receivables</div>
            <div className="text-xl font-bold text-amber-600 mt-1">{formatINR(summary?.pendingReceivables ?? 0)}</div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200">
            <div className="text-[11px] font-semibold text-slate-500 uppercase">Win Rate</div>
            <div className="text-xl font-bold text-indigo-700 mt-1">{summary?.conversionRate ?? 0}%</div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200">
            <div className="text-[11px] font-semibold text-slate-500 uppercase">Avg Deal Size</div>
            <div className="text-xl font-bold text-slate-900 mt-1">{formatINR(summary?.avgDealSize ?? 0)}</div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200">
            <div className="text-[11px] font-semibold text-slate-500 uppercase">Customer CSAT</div>
            <div className="text-xl font-bold text-amber-600 mt-1 flex items-center gap-1">
              {summary?.avgCustomerRating ?? 5.0} <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {(
            [
              { key: 'overview', label: `Sales Status & Funnel (${data?.orders.length ?? 0})` },
              { key: 'reps', label: `Rep & Product Performance` },
              { key: 'feedback', label: `Customer Feedback (${data?.feedback.length ?? 0})` },
              { key: 'handover', label: `Task Export & Import (${data?.assignments.length ?? 0})` },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold ${
                tab === t.key
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'overview' && data && (
          <div className="space-y-6">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-3">
                <h2 className="text-sm font-bold text-slate-900">Sales Pipeline Status Breakdown</h2>
                {data.stageBreakdown.map((s) => (
                  <div key={s.stage} className="flex items-center justify-between text-sm py-1.5 border-b border-slate-100 last:border-0">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${statusBadgeClass(s.stage)}`}>
                        {s.stage}
                      </span>
                      <span className="text-slate-500 text-xs">{s.count} order(s)</span>
                    </div>
                    <span className="font-semibold text-slate-900">{formatINR(s.amount)}</span>
                  </div>
                ))}
              </div>
              <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-3">
                <h2 className="text-sm font-bold text-slate-900">Payment Collection Breakdown</h2>
                {data.paymentBreakdown.map((p) => (
                  <div key={p.status} className="flex items-center justify-between text-sm py-1.5 border-b border-slate-100 last:border-0">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${statusBadgeClass(p.status)}`}>
                        {p.status}
                      </span>
                      <span className="text-slate-500 text-xs">{p.count} order(s)</span>
                    </div>
                    <span className="font-semibold text-slate-900">{formatINR(p.amount)}</span>
                  </div>
                ))}
              </div>
            </div>

            <ResponsiveTable
              caption="Sales orders status ledger"
              headers={['Order #', 'Customer', 'Sales Rep', 'Stage', 'Payment', 'Total / Paid', 'Date']}
            >
              {data.orders.map((o) => (
                <tr key={o.id}>
                  <th className="font-mono font-semibold text-slate-900">{o.orderNumber}</th>
                  <td data-label="Customer" className="font-medium text-slate-900">{o.customerName}</td>
                  <td data-label="Sales Rep" className="text-slate-600">{o.salesRepName}</td>
                  <td data-label="Stage"><span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${statusBadgeClass(o.stage)}`}>{o.stage}</span></td>
                  <td data-label="Payment"><span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${statusBadgeClass(o.paymentStatus)}`}>{o.paymentStatus}</span></td>
                  <td data-label="Total / Paid"><div><div className="font-semibold">{formatINR(o.totalAmount)}</div><div className="text-[11px] text-emerald-700">Paid: {formatINR(o.paidAmount)}</div></div></td>
                  <td data-label="Date" className="text-xs text-slate-500">{formatDate(o.createdAt)}</td>
                </tr>
              ))}
            </ResponsiveTable>
          </div>
        )}

        {tab === 'reps' && data && (
          <div className="space-y-6">
            <ResponsiveTable
              caption="Salesperson leaderboard"
              headers={['Salesperson', 'Status', 'Monthly Target', 'Achieved', 'Target %', 'Incentives', 'Open Tasks']}
            >
              {data.repLeaderboard.map((r) => (
                <tr key={r.id}>
                  <th><div>{r.name}</div><div className="text-xs font-normal text-slate-500">{r.employeeCode} • {r.territory}</div></th>
                  <td data-label="Status"><span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${statusBadgeClass(r.status)}`}>{r.status.replace('_', ' ')}</span></td>
                  <td data-label="Monthly Target">{formatINR(r.monthlyTarget)}</td>
                  <td data-label="Achieved" className="font-semibold text-slate-900">{formatINR(r.achievedRevenue)}</td>
                  <td data-label="Target %" className={`font-bold ${r.targetAchievementPct >= 100 ? 'text-emerald-700' : 'text-amber-600'}`}>{r.targetAchievementPct}%</td>
                  <td data-label="Incentives" className="text-emerald-700 font-semibold">{formatINR(r.incentivesEarned)}</td>
                  <td data-label="Open Tasks">{r.openAssignments}</td>
                </tr>
              ))}
            </ResponsiveTable>

            <div className="space-y-2">
              <h2 className="text-sm font-bold text-slate-900">Product-Wise Sales Performance</h2>
              <ResponsiveTable
                caption="Product revenue breakdown"
                headers={['Code', 'Product', 'Category', 'Orders', 'Seats/Units', 'Revenue']}
              >
                {data.productPerformance.map((p) => (
                  <tr key={p.productId}>
                    <th className="font-mono text-xs font-semibold">{p.code}</th>
                    <td data-label="Product" className="font-semibold text-slate-900">{p.name}</td>
                    <td data-label="Category">{p.category}</td>
                    <td data-label="Orders">{p.orders}</td>
                    <td data-label="Seats/Units">{p.units}</td>
                    <td data-label="Revenue" className="font-bold text-indigo-700">{formatINR(p.revenue)}</td>
                  </tr>
                ))}
              </ResponsiveTable>
            </div>
          </div>
        )}

        {tab === 'feedback' && data && (
          <ResponsiveTable
            caption="Customer sales feedback"
            headers={['Customer', 'Rating', 'Sentiment', 'Feedback', 'Sales Rep', 'Actions']}
          >
            {data.feedback.map((f) => (
              <tr key={f.id}>
                <th><div>{f.customerName}</div><div className="text-xs font-normal text-slate-500">{f.productName || 'General'}</div></th>
                <td data-label="Rating" className="font-semibold text-amber-600">{f.rating} / 5 ★</td>
                <td data-label="Sentiment"><span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${statusBadgeClass(f.sentiment === 'positive' ? 'active' : f.sentiment === 'negative' ? 'cancelled' : 'pending')}`}>{f.sentiment}</span></td>
                <td data-label="Feedback" className="text-sm text-slate-700">{f.feedbackText}</td>
                <td data-label="Sales Rep">{f.salesPersonName || f.recordedBy}</td>
                <td data-label="Actions"><button type="button" onClick={() => handleDeleteFeedback(f.id)} className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50" aria-label="Delete feedback"><Trash2 className="w-4 h-4" /></button></td>
              </tr>
            ))}
          </ResponsiveTable>
        )}

        {tab === 'handover' && data && (
          <div className="space-y-6">
            <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <ArrowRightLeft className="w-4 h-4 text-indigo-600" />
                  Export &amp; Import Sales Assignments (Unavailable Salesperson Handover)
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  If an assigned salesperson is on leave or unavailable, export their open tasks as JSON or transfer them directly to an available salesperson.
                </p>
              </div>

              {handoverMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
                  {handoverMsg}
                </div>
              )}

              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <label className="erp-label">From (Unavailable Salesperson)</label>
                  <select value={fromRepId} onChange={(e) => setFromRepId(e.target.value)} className="erp-input">
                    {data.repLeaderboard.map((r) => (
                      <option key={r.id} value={r.id}>{r.name} ({r.openAssignments} open)</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="erp-label">To (Available Salesperson)</label>
                  <select value={toRepId} onChange={(e) => setToRepId(e.target.value)} className="erp-input">
                    {data.repLeaderboard.map((r) => (
                      <option key={r.id} value={r.id}>{r.name} ({r.status})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="erp-label">Handover Reason</label>
                  <input value={handoverReason} onChange={(e) => setHandoverReason(e.target.value)} className="erp-input" />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={handleExportTasks} className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5">
                  <Download className="w-4 h-4" /> Export Tasks (JSON)
                </button>
                <button type="button" onClick={handleDirectReassign} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 inline-flex items-center gap-1.5">
                  <ArrowRightLeft className="w-4 h-4" /> Transfer All Open Tasks Now
                </button>
                <label className="px-4 py-2 rounded-xl border border-indigo-200 bg-indigo-50 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 inline-flex items-center gap-1.5 cursor-pointer">
                  <Upload className="w-4 h-4" /> Load Exported JSON File
                  <input type="file" accept=".json" onChange={handleFileUpload} className="hidden" />
                </label>
              </div>

              {importJsonText && (
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <label className="erp-label">Exported / Import Task JSON Preview</label>
                  <textarea
                    rows={5}
                    value={importJsonText}
                    onChange={(e) => setImportJsonText(e.target.value)}
                    className="erp-input font-mono text-xs"
                  />
                  <button type="button" onClick={handleImportJson} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700">
                    Import Tasks to Selected Target Salesperson
                  </button>
                </div>
              )}
            </div>

            <ResponsiveTable
              caption="Sales assignments handover queue"
              headers={['Date', 'Assigned To', 'Product', 'Targets (V/D/C)', 'Status', 'Handover / Notes']}
            >
              {data.assignments.map((a) => (
                <tr key={a.id}>
                  <th>{a.assignmentDate}</th>
                  <td data-label="Assigned To"><div><div className="font-semibold">{a.salesPersonName}</div><div className="text-xs text-slate-500 capitalize">{a.salesPersonStatus}</div></div></td>
                  <td data-label="Product">{a.productName}</td>
                  <td data-label="Targets (V/D/C)">{a.targetVisits} / {a.targetDemos} / {a.targetConversions}</td>
                  <td data-label="Status"><span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${statusBadgeClass(a.status)}`}>{a.status.replace('_', ' ')}</span></td>
                  <td data-label="Handover / Notes" className="text-xs text-slate-600">{a.notes || '—'}</td>
                </tr>
              ))}
            </ResponsiveTable>
          </div>
        )}
      </div>

      <ModalDialog open={fbModal} onClose={() => setFbModal(false)} title="Record Customer Sales Feedback">
        <form onSubmit={handleSaveFeedback} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="erp-label">Customer</label>
              <select value={fbCustomerId} onChange={(e) => setFbCustomerId(e.target.value)} className="erp-input">
                <option value="">General / Prospect</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.companyName}</option>)}
              </select>
            </div>
            <div>
              <label className="erp-label">Product</label>
              <select value={fbProductId} onChange={(e) => setFbProductId(e.target.value)} className="erp-input">
                <option value="">All / General</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="erp-label">Salesperson</label>
              <select value={fbRepId} onChange={(e) => setFbRepId(e.target.value)} className="erp-input">
                <option value="">Unassigned</option>
                {data?.repLeaderboard.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="erp-label">Rating (1-5)</label>
                <select value={fbRating} onChange={(e) => setFbRating(e.target.value)} className="erp-input">
                  {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}
                </select>
              </div>
              <div>
                <label className="erp-label">Sentiment</label>
                <select value={fbSentiment} onChange={(e) => setFbSentiment(e.target.value as 'positive' | 'neutral' | 'negative')} className="erp-input">
                  <option value="positive">Positive</option>
                  <option value="neutral">Neutral</option>
                  <option value="negative">Negative</option>
                </select>
              </div>
            </div>
          </div>
          <div>
            <label className="erp-label">Feedback Details *</label>
            <textarea required rows={3} value={fbText} onChange={(e) => setFbText(e.target.value)} className="erp-input" placeholder="Enter client feedback on demo, pricing, or onboarding..." />
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-slate-700">
            <input type="checkbox" checked={fbFollowUp} onChange={(e) => setFbFollowUp(e.target.checked)} />
            Follow-up action required
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setFbModal(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700">Save Feedback</button>
          </div>
        </form>
      </ModalDialog>
    </AppShell>
  );
}
