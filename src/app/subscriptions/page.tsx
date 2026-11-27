'use client';

import { useCallback, useEffect, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { ResponsiveTable } from '@/components/ResponsiveTable';
import { apiFetch } from '@/lib/api';
import { formatDate, formatINR, statusBadgeClass } from '@/lib/format';

interface Subscription {
  id: number;
  subscriptionNumber: string;
  customerName: string;
  productName: string;
  productCode: string;
  planName: string;
  billingCycle: string;
  unitPrice: string;
  seats: number;
  status: string;
  currentPeriodEnd: string;
  autoRenew: boolean;
}

export default function SubscriptionsPage() {
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const loadSubs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ subscriptions: Subscription[] }>('/api/subscriptions');
      setSubs(res.subscriptions);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSubs();
  }, [loadSubs]);

  const toggleAutoRenew = async (sub: Subscription) => {
    try {
      await apiFetch(`/api/subscriptions/${sub.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ autoRenew: !sub.autoRenew }),
      });
      await loadSubs();
    } catch (err) {
      console.error(err);
    }
  };

  const filtered = subs.filter(
    (s) => statusFilter === 'all' || s.status === statusFilter
  );

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Active Subscriptions &amp; Renewals
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track customer product licenses, seat counts, billing cycles, and auto-renewal settings.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {['all', 'active', 'trialing', 'past_due', 'cancelled'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize border ${
                statusFilter === st
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {st.replace('_', ' ')}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse" />
        ) : (
          <ResponsiveTable
            caption="Customer subscriptions"
            headers={[
              'Sub #',
              'Customer',
              'Product & Plan',
              'Cycle / Seats',
              'Recurring Price',
              'Status',
              'Renewal Date',
              'Auto-Renew',
            ]}
          >
            {filtered.map((s) => (
              <tr key={s.id}>
                <th>{s.subscriptionNumber}</th>
                <td data-label="Customer" className="font-medium text-slate-900">
                  {s.customerName}
                </td>
                <td data-label="Product & Plan">
                  <div className="font-semibold text-slate-800">{s.productName}</div>
                  <div className="text-xs text-slate-500">{s.planName}</div>
                </td>
                <td data-label="Cycle / Seats" className="capitalize">
                  {s.billingCycle} • {s.seats} seat(s)
                </td>
                <td data-label="Recurring Price" className="font-semibold">
                  {formatINR(Number(s.unitPrice) * s.seats)}
                </td>
                <td data-label="Status">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${statusBadgeClass(
                      s.status
                    )}`}
                  >
                    {s.status.replace('_', ' ')}
                  </span>
                </td>
                <td data-label="Renewal Date">{formatDate(s.currentPeriodEnd)}</td>
                <td data-label="Auto-Renew">
                  <button
                    type="button"
                    onClick={() => toggleAutoRenew(s)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                      s.autoRenew
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                  >
                    {s.autoRenew ? 'Enabled' : 'Disabled'}
                  </button>
                </td>
              </tr>
            ))}
          </ResponsiveTable>
        )}
      </div>
    </AppShell>
  );
}
