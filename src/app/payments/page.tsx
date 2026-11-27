'use client';

import { useCallback, useEffect, useState } from 'react';
import { CreditCard, CheckCircle2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ResponsiveTable } from '@/components/ResponsiveTable';
import { PaymentModal, type PayableInvoice } from '@/components/PaymentModal';
import { apiFetch } from '@/lib/api';
import { formatDate, formatINR, statusBadgeClass } from '@/lib/format';

interface PaymentRecord {
  id: number;
  paymentNumber: string;
  invoiceNumber: string;
  customerName: string;
  amount: string;
  method: string;
  gatewayRef: string;
  status: string;
  paidAt: string;
}

interface InvoiceRecord extends PayableInvoice {
  status: string;
  dueDate: string;
}

export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [openInvoices, setOpenInvoices] = useState<InvoiceRecord[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceRecord | null>(null);
  const [methodFilter, setMethodFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [payRes, invRes] = await Promise.all([
        apiFetch<{ payments: PaymentRecord[] }>('/api/payments'),
        apiFetch<{ invoices: InvoiceRecord[] }>('/api/invoices'),
      ]);
      setPayments(payRes.payments);
      setOpenInvoices(
        invRes.invoices.filter(
          (i) => i.status === 'issued' || i.status === 'partial' || i.status === 'overdue'
        )
      );
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredPayments = payments.filter(
    (p) => methodFilter === 'all' || p.method === methodFilter
  );

  return (
    <AppShell>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Integrated Payment Portal
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Collect full or partial invoice settlements via UPI, Card, NetBanking, or NEFT/RTGS and track all gateway transactions.
          </p>
        </div>

        {/* Open Invoices Ready for Payment */}
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-slate-900">
            Pending &amp; Partial Invoices Ready for Payment ({openInvoices.length})
          </h2>

          {openInvoices.length === 0 ? (
            <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              All issued invoices are fully settled!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {openInvoices.map((inv) => {
                const due = Number(inv.totalAmount) - Number(inv.paidAmount);
                return (
                  <div
                    key={inv.id}
                    className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-slate-900">
                          {inv.invoiceNumber}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-medium border capitalize ${statusBadgeClass(
                            inv.status
                          )}`}
                        >
                          {inv.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">
                        {inv.customer?.companyName ?? 'B2B Customer'}
                      </p>
                      <div className="mt-3 text-xs text-slate-500 space-y-0.5">
                        <div>Total: {formatINR(inv.totalAmount)}</div>
                        <div>Paid: {formatINR(inv.paidAmount)}</div>
                        <div className="text-sm font-bold text-rose-700 pt-1">
                          Balance Due: {formatINR(due)}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedInvoice(inv)}
                      className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 inline-flex items-center justify-center gap-1.5"
                    >
                      <CreditCard className="w-4 h-4" /> Pay {formatINR(due)}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Transaction Ledger */}
        <section className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-slate-900">
              Completed Payment Ledger
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {['all', 'upi', 'card', 'netbanking', 'bank_transfer', 'wallet'].map(
                (m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMethodFilter(m)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold uppercase border ${
                      methodFilter === m
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {m.replace('_', ' ')}
                  </button>
                )
              )}
            </div>
          </div>

          {loading ? (
            <div className="h-56 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          ) : (
            <ResponsiveTable
              caption="Portal payment transactions"
              headers={[
                'Payment #',
                'Invoice #',
                'Customer',
                'Method',
                'Gateway / UTR Ref',
                'Amount',
                'Status',
                'Paid Date',
              ]}
            >
              {filteredPayments.map((p) => (
                <tr key={p.id}>
                  <th>{p.paymentNumber}</th>
                  <td data-label="Invoice #">{p.invoiceNumber}</td>
                  <td data-label="Customer" className="font-medium text-slate-900">
                    {p.customerName}
                  </td>
                  <td data-label="Method" className="uppercase text-xs font-semibold">
                    {p.method.replace('_', ' ')}
                  </td>
                  <td data-label="Gateway / UTR Ref" className="font-mono text-xs">
                    {p.gatewayRef}
                  </td>
                  <td data-label="Amount" className="font-semibold text-emerald-700">
                    {formatINR(p.amount)}
                  </td>
                  <td data-label="Status">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${statusBadgeClass(
                        p.status
                      )}`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td data-label="Paid Date">{formatDate(p.paidAt)}</td>
                </tr>
              ))}
            </ResponsiveTable>
          )}
        </section>
      </div>

      <PaymentModal
        open={Boolean(selectedInvoice)}
        onClose={() => setSelectedInvoice(null)}
        invoice={selectedInvoice}
        onPaid={loadData}
      />
    </AppShell>
  );
}
