'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  IndianRupee,
  Package,
  TrendingUp,
  Users,
  Clock,
  ArrowUpRight,
  RefreshCw,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ResponsiveTable } from '@/components/ResponsiveTable';
import { apiFetch } from '@/lib/api';
import { formatDate, formatINR, statusBadgeClass } from '@/lib/format';

interface DashboardData {
  kpis: {
    totalProducts: number;
    totalPlans: number;
    totalCustomers: number;
    activeSubscriptions: number;
    totalRevenue: number;
    mrr: number;
    arr: number;
    pendingReceivables: number;
    pipelineValue: number;
  };
  salesCritical?: {
    fieldReps: number;
    totalVisits: number;
    totalDemosGiven: number;
    totalFieldConversions: number;
    conversionRate: number;
    fieldRevenueClosed: number;
    totalCommissions: number;
    openCrmLeads: number;
    openCrmValue: number;
    newInquiries: number;
    activeTempLogins: number;
  };
  recentInquiries?: Array<{
    id: number;
    inquiryNumber: string;
    senderName: string;
    companyName: string;
    productName: string;
    targetTeam: string;
    message: string;
    status: string;
    createdAt: string;
  }>;
  categoryBreakdown: Array<{ category: string; annualValue: number }>;
  recentPayments: Array<{
    id: number;
    paymentNumber: string;
    customerName: string;
    amount: string;
    method: string;
    status: string;
    paidAt: string;
  }>;
  recentSales: Array<{
    id: number;
    orderNumber: string;
    customerName: string;
    stage: string;
    totalAmount: string;
    paymentStatus: string;
    createdAt: string;
  }>;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<DashboardData>('/api/dashboard')
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const kpis = data?.kpis;
  const maxCatVal = Math.max(
    ...(data?.categoryBreakdown.map((c) => c.annualValue) ?? [1]),
    1
  );

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Executive Sales &amp; Product ERP
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Real-time overview across all 20 ERP products, multi-plan subscriptions, and portal payments.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              href="/products"
              className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Browse 20 Products
            </Link>
            <Link
              href="/sales"
              className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 inline-flex items-center gap-1.5"
            >
              New Sale <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-28 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
                  <span>Collected Revenue</span>
                  <IndianRupee className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-2xl font-bold text-slate-900 mt-2">
                  {formatINR(kpis?.totalRevenue)}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  ARR: {formatINR(kpis?.arr)}
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
                  <span>Monthly Recurring (MRR)</span>
                  <TrendingUp className="w-4 h-4 text-indigo-600" />
                </div>
                <div className="text-2xl font-bold text-slate-900 mt-2">
                  {formatINR(kpis?.mrr)}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {kpis?.activeSubscriptions ?? 0} active subscriptions
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
                  <span>Pending Receivables</span>
                  <Clock className="w-4 h-4 text-amber-600" />
                </div>
                <div className="text-2xl font-bold text-slate-900 mt-2">
                  {formatINR(kpis?.pendingReceivables)}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Pipeline: {formatINR(kpis?.pipelineValue)}
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
                  <span>Product Portfolio</span>
                  <Package className="w-4 h-4 text-violet-600" />
                </div>
                <div className="text-2xl font-bold text-slate-900 mt-2">
                  {kpis?.totalProducts ?? 20} Products
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {kpis?.totalPlans ?? 60} plans • {kpis?.totalCustomers ?? 0} B2B clients
                </p>
              </div>
            </div>

            {/* Sales Critical Data Section */}
            {data?.salesCritical && (
              <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Sales Critical Intelligence
                    </h2>
                    <p className="text-xs text-slate-500">
                      Field sales conversions, CRM lead pipeline, customer inquiries, and active 24h temp portals.
                    </p>
                  </div>
                  <Link href="/sales-team" className="text-xs font-semibold text-indigo-600 hover:underline">
                    Open Field Sales Ops →
                  </Link>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[11px] font-semibold text-slate-500 uppercase">Field Demos</div>
                    <div className="text-lg font-bold text-slate-900 mt-0.5">{data.salesCritical.totalDemosGiven}</div>
                    <div className="text-[11px] text-slate-500">{data.salesCritical.fieldReps} active reps</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[11px] font-semibold text-slate-500 uppercase">Field Win Rate</div>
                    <div className="text-lg font-bold text-emerald-700 mt-0.5">{data.salesCritical.conversionRate}%</div>
                    <div className="text-[11px] text-slate-500">{data.salesCritical.totalFieldConversions} closed</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[11px] font-semibold text-slate-500 uppercase">Field Revenue</div>
                    <div className="text-lg font-bold text-slate-900 mt-0.5">{formatINR(data.salesCritical.fieldRevenueClosed)}</div>
                    <div className="text-[11px] text-indigo-600">Comm: {formatINR(data.salesCritical.totalCommissions)}</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[11px] font-semibold text-slate-500 uppercase">CRM Pipeline</div>
                    <div className="text-lg font-bold text-slate-900 mt-0.5">{formatINR(data.salesCritical.openCrmValue)}</div>
                    <div className="text-[11px] text-slate-500">{data.salesCritical.openCrmLeads} open leads</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[11px] font-semibold text-slate-500 uppercase">New Inquiries</div>
                    <div className="text-lg font-bold text-amber-600 mt-0.5">{data.salesCritical.newInquiries}</div>
                    <div className="text-[11px] text-slate-500">From Open Showcase</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[11px] font-semibold text-slate-500 uppercase">24h Temp Logins</div>
                    <div className="text-lg font-bold text-indigo-700 mt-0.5">{data.salesCritical.activeTempLogins}</div>
                    <div className="text-[11px] text-slate-500">Active customer links</div>
                  </div>
                </div>

                {data.recentInquiries && data.recentInquiries.length > 0 && (
                  <div className="pt-2">
                    <div className="text-xs font-semibold text-slate-700 mb-2">
                      Latest Customer Product Interest Messages
                    </div>
                    <ResponsiveTable
                      caption="Latest customer product inquiries"
                      headers={['Inquiry #', 'Company / Contact', 'Product', 'Target Team', 'Message', 'Status']}
                    >
                      {data.recentInquiries.map((inq) => (
                        <tr key={inq.id}>
                          <th>{inq.inquiryNumber}</th>
                          <td data-label="Company / Contact">
                            <div className="font-medium text-slate-900">{inq.companyName}</div>
                            <div className="text-xs text-slate-500">{inq.senderName}</div>
                          </td>
                          <td data-label="Product">{inq.productName}</td>
                          <td data-label="Target Team" className="uppercase text-xs font-semibold text-indigo-700">
                            {inq.targetTeam.replace('_', ' ')}
                          </td>
                          <td data-label="Message" className="text-xs text-slate-600 max-w-xs truncate">
                            {inq.message}
                          </td>
                          <td data-label="Status">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium border capitalize ${statusBadgeClass(inq.status)}`}>
                              {inq.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </ResponsiveTable>
                  </div>
                )}
              </div>
            )}

            {/* Category Breakdown & Quick Links */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
                <h2 className="text-base font-semibold text-slate-900 mb-4">
                  Annualized Subscription Value by Industry
                </h2>
                <div className="space-y-3">
                  {data?.categoryBreakdown.map((item) => (
                    <div key={item.category} className="space-y-1">
                      <div className="flex justify-between text-xs font-medium">
                        <span className="text-slate-700">{item.category}</span>
                        <span className="text-slate-900 font-semibold">
                          {formatINR(item.annualValue)}
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-indigo-600"
                          style={{
                            width: `${Math.max(6, (item.annualValue / maxCatVal) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                  {(!data?.categoryBreakdown || data.categoryBreakdown.length === 0) && (
                    <p className="text-sm text-slate-500">No active subscriptions yet.</p>
                  )}
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-slate-900 text-white flex flex-col justify-between gap-4">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                    Portal Quick Actions
                  </span>
                  <h2 className="text-lg font-bold mt-1">
                    End-to-End Sales &amp; Settlement
                  </h2>
                  <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                    Configure any of the 20 vertical ERP products, issue GST invoices, and collect payments directly via UPI, Card, or Bank Transfer.
                  </p>
                </div>
                <div className="space-y-2">
                  <Link
                    href="/payments"
                    className="w-full px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold flex items-center justify-between"
                  >
                    <span>Collect Invoice Payment</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/subscriptions"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-medium flex items-center justify-between"
                  >
                    <span className="inline-flex items-center gap-2">
                      <RefreshCw className="w-4 h-4 text-indigo-400" /> Manage Renewals
                    </span>
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/customers"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-medium flex items-center justify-between"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Users className="w-4 h-4 text-indigo-400" /> B2B Customer Directory
                    </span>
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>

            {/* Recent Sales & Payments */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-slate-900">
                    Recent Sales Orders
                  </h2>
                  <Link href="/sales" className="text-xs font-semibold text-indigo-600 hover:underline">
                    View all
                  </Link>
                </div>
                <ResponsiveTable
                  caption="Recent sales orders"
                  headers={['Order #', 'Customer', 'Stage', 'Total', 'Payment']}
                >
                  {data?.recentSales.map((s) => (
                    <tr key={s.id}>
                      <th>{s.orderNumber}</th>
                      <td data-label="Customer">{s.customerName}</td>
                      <td data-label="Stage">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium border capitalize ${statusBadgeClass(s.stage)}`}>
                          {s.stage}
                        </span>
                      </td>
                      <td data-label="Total" className="font-semibold">
                        {formatINR(s.totalAmount)}
                      </td>
                      <td data-label="Payment">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium border capitalize ${statusBadgeClass(s.paymentStatus)}`}>
                          {s.paymentStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </ResponsiveTable>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-slate-900">
                    Recent Portal Payments
                  </h2>
                  <Link href="/payments" className="text-xs font-semibold text-indigo-600 hover:underline">
                    View all
                  </Link>
                </div>
                <ResponsiveTable
                  caption="Recent portal payments"
                  headers={['Payment #', 'Customer', 'Method', 'Amount', 'Date']}
                >
                  {data?.recentPayments.map((p) => (
                    <tr key={p.id}>
                      <th>{p.paymentNumber}</th>
                      <td data-label="Customer">{p.customerName}</td>
                      <td data-label="Method" className="uppercase text-xs font-semibold">
                        {p.method.replace('_', ' ')}
                      </td>
                      <td data-label="Amount" className="font-semibold text-emerald-700">
                        {formatINR(p.amount)}
                      </td>
                      <td data-label="Date">{formatDate(p.paidAt)}</td>
                    </tr>
                  ))}
                </ResponsiveTable>
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
