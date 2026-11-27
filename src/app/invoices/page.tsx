'use client';

import { useCallback, useEffect, useState } from 'react';
import { CreditCard, Printer } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ResponsiveTable } from '@/components/ResponsiveTable';
import { ModalDialog } from '@/components/ModalDialog';
import { PaymentModal } from '@/components/PaymentModal';
import { apiFetch } from '@/lib/api';
import { formatDate, formatINR, statusBadgeClass } from '@/lib/format';

interface Invoice {
  id: number;
  invoiceNumber: string;
  orderNumber: string;
  issueDate: string;
  dueDate: string;
  subtotal: string;
  discountAmount: string;
  taxAmount: string;
  totalAmount: string;
  paidAmount: string;
  status: string;
  customer: {
    companyName: string;
    contactName: string;
    email: string;
    gstin: string | null;
    billingAddress: string;
    city: string;
    state: string;
  } | null;
}

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);
  const [payInvoice, setPayInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);

  const loadInvoices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ invoices: Invoice[] }>('/api/invoices');
      setInvoices(res.invoices);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            GST Invoices &amp; Receipts
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            View, print, and settle tax invoices automatically generated from confirmed sales orders.
          </p>
        </div>

        {loading ? (
          <div className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse" />
        ) : (
          <ResponsiveTable
            caption="Tax invoices"
            headers={[
              'Invoice #',
              'Order #',
              'Customer',
              'Total',
              'Paid',
              'Status',
              'Due Date',
              'Actions',
            ]}
          >
            {invoices.map((inv) => {
              const due = Number(inv.totalAmount) - Number(inv.paidAmount);
              return (
                <tr key={inv.id}>
                  <th>{inv.invoiceNumber}</th>
                  <td data-label="Order #">{inv.orderNumber}</td>
                  <td data-label="Customer" className="font-medium text-slate-900">
                    {inv.customer?.companyName ?? 'Unknown'}
                  </td>
                  <td data-label="Total" className="font-semibold">
                    {formatINR(inv.totalAmount)}
                  </td>
                  <td data-label="Paid" className="text-emerald-700 font-medium">
                    {formatINR(inv.paidAmount)}
                  </td>
                  <td data-label="Status">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${statusBadgeClass(
                        inv.status
                      )}`}
                    >
                      {inv.status}
                    </span>
                  </td>
                  <td data-label="Due Date">{formatDate(inv.dueDate)}</td>
                  <td data-label="Actions">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewInvoice(inv)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1"
                      >
                        <Printer className="w-3.5 h-3.5" /> View
                      </button>
                      {due > 0.01 && (
                        <button
                          type="button"
                          onClick={() => setPayInvoice(inv)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 inline-flex items-center gap-1"
                        >
                          <CreditCard className="w-3.5 h-3.5" /> Pay
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </ResponsiveTable>
        )}
      </div>

      {/* Printable Invoice Modal */}
      <ModalDialog
        open={Boolean(previewInvoice)}
        onClose={() => setPreviewInvoice(null)}
        title={previewInvoice ? `Tax Invoice ${previewInvoice.invoiceNumber}` : ''}
        subtitle={previewInvoice ? `Order Ref: ${previewInvoice.orderNumber}` : ''}
      >
        {previewInvoice && (
          <div className="space-y-5 text-sm">
            <div className="flex flex-col sm:flex-row justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <div className="font-bold text-slate-900">Ethertrix Technologies</div>
                <div className="text-xs text-slate-500">
                  Sales &amp; Product ERP Division • GSTIN: 29AAACE1234F1Z5
                </div>
              </div>
              <div className="text-xs text-slate-600 sm:text-right">
                <div>Issue Date: {formatDate(previewInvoice.issueDate)}</div>
                <div>Due Date: {formatDate(previewInvoice.dueDate)}</div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Billed To
              </div>
              <div className="font-bold text-slate-900 mt-1">
                {previewInvoice.customer?.companyName}
              </div>
              <div className="text-xs text-slate-600 mt-0.5">
                {previewInvoice.customer?.billingAddress}, {previewInvoice.customer?.city},{' '}
                {previewInvoice.customer?.state}
              </div>
              {previewInvoice.customer?.gstin && (
                <div className="text-xs font-mono text-slate-600 mt-1">
                  GSTIN: {previewInvoice.customer.gstin}
                </div>
              )}
            </div>

            <div className="space-y-2 border-t border-slate-200 pt-4">
              <div className="flex justify-between">
                <span className="text-slate-600">Subtotal</span>
                <span className="font-medium">{formatINR(previewInvoice.subtotal)}</span>
              </div>
              {Number(previewInvoice.discountAmount) > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span>-{formatINR(previewInvoice.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-600">GST (18%)</span>
                <span className="font-medium">{formatINR(previewInvoice.taxAmount)}</span>
              </div>
              <div className="flex justify-between text-base font-bold pt-2 border-t border-slate-200">
                <span>Total Invoice Amount</span>
                <span>{formatINR(previewInvoice.totalAmount)}</span>
              </div>
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Paid to Date</span>
                <span>{formatINR(previewInvoice.paidAmount)}</span>
              </div>
            </div>

            <div className="no-print flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 inline-flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" /> Print Invoice
              </button>
            </div>
          </div>
        )}
      </ModalDialog>

      <PaymentModal
        open={Boolean(payInvoice)}
        onClose={() => setPayInvoice(null)}
        invoice={payInvoice}
        onPaid={loadInvoices}
      />
    </AppShell>
  );
}
