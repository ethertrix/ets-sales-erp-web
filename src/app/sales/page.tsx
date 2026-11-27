'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, CreditCard, Pencil, Plus, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ResponsiveTable } from '@/components/ResponsiveTable';
import { ModalDialog } from '@/components/ModalDialog';
import { NewSaleModal, type CustomerOption, type ProductOption } from '@/components/NewSaleModal';
import { apiFetch } from '@/lib/api';
import { formatDate, formatINR, statusBadgeClass } from '@/lib/format';

interface SaleItem {
  id: number;
  productName: string;
  productCode: string;
  planName: string;
  billingCycle: string;
  quantity: number;
  lineTotal: string;
}

interface SalesOrder {
  id: number;
  orderNumber: string;
  stage: string;
  subtotal: string;
  discountAmount: string;
  taxRate: string;
  taxAmount: string;
  totalAmount: string;
  paidAmount: string;
  paymentStatus: string;
  notes: string | null;
  createdAt: string;
  customer: { companyName: string; city: string } | null;
  items: SaleItem[];
}

export default function SalesPage() {
  const [sales, setSales] = useState<SalesOrder[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [stageFilter, setStageFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<SalesOrder | null>(null);
  const [editStage, setEditStage] = useState('confirmed');
  const [editDiscount, setEditDiscount] = useState('0');
  const [editTaxRate, setEditTaxRate] = useState('18');
  const [editNotes, setEditNotes] = useState('');
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [salesRes, prodRes, custRes] = await Promise.all([
        apiFetch<{ sales: SalesOrder[] }>('/api/sales'),
        apiFetch<{ products: ProductOption[] }>('/api/products'),
        apiFetch<{ customers: CustomerOption[] }>('/api/customers'),
      ]);
      setSales(salesRes.sales);
      setProducts(prodRes.products);
      setCustomers(custRes.customers);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const confirmOrder = async (orderId: number) => {
    try {
      await apiFetch(`/api/sales/${orderId}/stage`, {
        method: 'PATCH',
        body: JSON.stringify({ stage: 'confirmed' }),
      });
      await loadAll();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to confirm order');
    }
  };

  const openEdit = (order: SalesOrder) => {
    setEditingOrder(order);
    setEditStage(order.stage);
    setEditDiscount(order.discountAmount ?? '0');
    setEditTaxRate(order.taxRate ?? '18');
    setEditNotes(order.notes ?? '');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder) return;
    try {
      await apiFetch(`/api/sales/${editingOrder.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          stage: editStage,
          discountAmount: Number(editDiscount),
          taxRate: Number(editTaxRate),
          notes: editNotes || null,
        }),
      });
      setEditingOrder(null);
      await loadAll();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update order');
    }
  };

  const handleDeleteOrder = async (order: SalesOrder) => {
    if (!confirm(`Delete sales order ${order.orderNumber}?`)) return;
    try {
      await apiFetch(`/api/sales/${order.id}`, { method: 'DELETE' });
      await loadAll();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete order');
    }
  };

  const filtered = sales.filter(
    (s) => stageFilter === 'all' || s.stage === stageFilter
  );

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Sales Orders &amp; Deal Pipeline
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Create quotes, negotiate deals, edit discounts/taxes, and confirm orders to auto-generate GST invoices.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 inline-flex items-center gap-1.5 self-start"
          >
            <Plus className="w-4 h-4" /> New Sales Order
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {['all', 'quote', 'negotiation', 'confirmed', 'cancelled'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStageFilter(st)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize border transition-colors ${
                stageFilter === st
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {st === 'all' ? `All Orders (${sales.length})` : st}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse" />
        ) : (
          <ResponsiveTable
            caption="Sales orders and pipeline"
            headers={[
              'Order #',
              'Customer',
              'Products & Plans',
              'Stage',
              'Total (incl. GST)',
              'Payment',
              'Date',
              'Action',
            ]}
          >
            {filtered.map((order) => (
              <tr key={order.id}>
                <th>{order.orderNumber}</th>
                <td data-label="Customer">
                  <div className="font-medium text-slate-900">
                    {order.customer?.companyName ?? 'Unknown'}
                  </div>
                  <div className="text-xs text-slate-500">{order.customer?.city}</div>
                </td>
                <td data-label="Products & Plans">
                  <div className="space-y-1">
                    {order.items.map((item) => (
                      <div key={item.id} className="text-xs">
                        <span className="font-semibold text-slate-800">
                          {item.productName}
                        </span>{' '}
                        <span className="text-slate-500">
                          ({item.planName} • {item.billingCycle} × {item.quantity})
                        </span>
                      </div>
                    ))}
                  </div>
                </td>
                <td data-label="Stage">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${statusBadgeClass(
                      order.stage
                    )}`}
                  >
                    {order.stage}
                  </span>
                </td>
                <td data-label="Total (incl. GST)" className="font-semibold text-slate-900">
                  {formatINR(order.totalAmount)}
                </td>
                <td data-label="Payment">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${statusBadgeClass(
                      order.paymentStatus
                    )}`}
                  >
                    {order.paymentStatus}
                  </span>
                </td>
                <td data-label="Date">{formatDate(order.createdAt)}</td>
                <td data-label="Action">
                  <div className="flex items-center gap-1.5">
                    {order.stage !== 'confirmed' && order.stage !== 'cancelled' && (
                      <button
                        type="button"
                        onClick={() => confirmOrder(order.id)}
                        title="Confirm Order"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Confirm
                      </button>
                    )}
                    {order.stage === 'confirmed' && order.paymentStatus !== 'paid' && (
                      <Link
                        href="/payments"
                        title="Collect Payment"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                      >
                        <CreditCard className="w-3.5 h-3.5" /> Pay
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => openEdit(order)}
                      title="Edit Order"
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteOrder(order)}
                      title="Delete Order"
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

      {modalOpen && (
        <NewSaleModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          products={products}
          customers={customers}
          onCreated={loadAll}
        />
      )}

      <ModalDialog
        open={Boolean(editingOrder)}
        onClose={() => setEditingOrder(null)}
        title={editingOrder ? `Edit Sales Order — ${editingOrder.orderNumber}` : ''}
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Stage</label>
              <select className="erp-input" value={editStage} onChange={(e) => setEditStage(e.target.value)}>
                <option value="lead">Lead</option>
                <option value="quote">Quote</option>
                <option value="negotiation">Negotiation</option>
                <option value="confirmed">Confirmed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Discount (INR)</label>
              <input className="erp-input" type="number" min="0" value={editDiscount} onChange={(e) => setEditDiscount(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tax Rate (%)</label>
              <input className="erp-input" type="number" min="0" max="100" value={editTaxRate} onChange={(e) => setEditTaxRate(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
            <textarea className="erp-input" rows={2} value={editNotes} onChange={(e) => setEditNotes(e.target.value)} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setEditingOrder(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Save Changes</button>
          </div>
        </form>
      </ModalDialog>
    </AppShell>
  );
}
