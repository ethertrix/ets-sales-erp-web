'use client';

import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { ModalDialog } from './ModalDialog';
import { apiFetch } from '@/lib/api';
import { formatINR } from '@/lib/format';

export interface PlanOption {
  id: number;
  productId: number;
  name: string;
  code: string;
  monthlyPrice: string;
  quarterlyPrice: string;
  annualPrice: string;
  setupFee: string;
}

export interface ProductOption {
  id: number;
  code: string;
  name: string;
  category: string;
  plans: PlanOption[];
}

export interface CustomerOption {
  id: number;
  companyName: string;
  contactName: string;
  city: string;
}

interface LineItemDraft {
  productId: number;
  planId: number;
  billingCycle: 'monthly' | 'quarterly' | 'annual';
  quantity: number;
}

interface NewSaleModalProps {
  open: boolean;
  onClose: () => void;
  products: ProductOption[];
  customers: CustomerOption[];
  defaultProductId?: number;
  defaultPlanId?: number;
  onCreated: () => void;
}

export function NewSaleModal({
  open,
  onClose,
  products,
  customers,
  defaultProductId,
  defaultPlanId,
  onCreated,
}: NewSaleModalProps) {
  const initialProduct =
    products.find((p) => p.id === defaultProductId) ?? products[0];
  const initialPlan =
    initialProduct?.plans.find((pl) => pl.id === defaultPlanId) ??
    initialProduct?.plans[0];

  const [customerId, setCustomerId] = useState<number>(customers[0]?.id ?? 0);
  const [stage, setStage] = useState<'quote' | 'negotiation' | 'confirmed'>('confirmed');
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [taxRate, setTaxRate] = useState<number>(18);
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<LineItemDraft[]>([
    {
      productId: initialProduct?.id ?? 1,
      planId: initialPlan?.id ?? 1,
      billingCycle: 'annual',
      quantity: 1,
    },
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const addItem = () => {
    const prod = products[0];
    if (!prod || !prod.plans[0]) return;
    setItems((prev) => [
      ...prev,
      {
        productId: prod.id,
        planId: prod.plans[0].id,
        billingCycle: 'annual',
        quantity: 1,
      },
    ]);
  };

  const updateItem = (idx: number, patch: Partial<LineItemDraft>) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const next = { ...item, ...patch };
        if (patch.productId !== undefined) {
          const prod = products.find((p) => p.id === patch.productId);
          next.planId = prod?.plans[0]?.id ?? next.planId;
        }
        return next;
      })
    );
  };

  const removeItem = (idx: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const subtotal = items.reduce((sum, item) => {
    const prod = products.find((p) => p.id === item.productId);
    const plan = prod?.plans.find((pl) => pl.id === item.planId);
    if (!plan) return sum;
    const unit =
      item.billingCycle === 'monthly'
        ? Number(plan.monthlyPrice)
        : item.billingCycle === 'quarterly'
          ? Number(plan.quarterlyPrice)
          : Number(plan.annualPrice);
    return sum + unit * item.quantity + Number(plan.setupFee);
  }, 0);

  const safeDiscount = Math.min(discountAmount, subtotal);
  const taxable = Math.max(0, subtotal - safeDiscount);
  const taxAmount = (taxable * taxRate) / 100;
  const grandTotal = taxable + taxAmount;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await apiFetch('/api/sales', {
        method: 'POST',
        body: JSON.stringify({
          customerId: customerId || customers[0]?.id,
          stage,
          discountAmount: safeDiscount,
          taxRate,
          notes: notes || null,
          items,
        }),
      });
      onCreated();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create sales order');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Create Sales Order / Quote"
      subtitle="Select customer, ERP products, subscription plans, and billing cycles"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div role="alert" className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="sale-customer" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Customer Organization *
            </label>
            <select
              id="sale-customer"
              className="erp-input"
              value={customerId || customers[0]?.id || ''}
              onChange={(e) => setCustomerId(Number(e.target.value))}
              required
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.companyName} ({c.city})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="sale-stage" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Order Stage *
            </label>
            <select
              id="sale-stage"
              className="erp-input"
              value={stage}
              onChange={(e) => setStage(e.target.value as 'quote' | 'negotiation' | 'confirmed')}
              required
            >
              <option value="confirmed">Confirmed Order (Auto-Generate Invoice &amp; Sub)</option>
              <option value="quote">Quote / Proposal</option>
              <option value="negotiation">In Negotiation</option>
            </select>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Product &amp; Plan Line Items
            </span>
            <button
              type="button"
              onClick={addItem}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              <Plus className="w-3.5 h-3.5" /> Add Product
            </button>
          </div>

          {items.map((item, idx) => {
            const prod = products.find((p) => p.id === item.productId);
            const plans = prod?.plans ?? [];
            return (
              <div
                key={idx}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
              >
                <div className="sm:col-span-4">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    ERP Product
                  </label>
                  <select
                    className="erp-input text-sm"
                    value={item.productId}
                    onChange={(e) =>
                      updateItem(idx, { productId: Number(e.target.value) })
                    }
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} — {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Plan Tier
                  </label>
                  <select
                    className="erp-input text-sm"
                    value={item.planId}
                    onChange={(e) =>
                      updateItem(idx, { planId: Number(e.target.value) })
                    }
                  >
                    {plans.map((pl) => (
                      <option key={pl.id} value={pl.id}>
                        {pl.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Billing Cycle
                  </label>
                  <select
                    className="erp-input text-sm"
                    value={item.billingCycle}
                    onChange={(e) =>
                      updateItem(idx, {
                        billingCycle: e.target.value as 'monthly' | 'quarterly' | 'annual',
                      })
                    }
                  >
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly (8% off)</option>
                    <option value="annual">Annual (20% off)</option>
                  </select>
                </div>

                <div className="sm:col-span-1">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Qty
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    className="erp-input text-sm"
                    value={item.quantity}
                    onChange={(e) =>
                      updateItem(idx, { quantity: Math.max(1, Number(e.target.value)) })
                    }
                  />
                </div>

                <div className="sm:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeItem(idx)}
                    disabled={items.length <= 1}
                    aria-label="Remove line item"
                    className="p-2.5 rounded-lg text-slate-400 hover:text-rose-600 disabled:opacity-30"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="sale-discount" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Discount (INR)
            </label>
            <input
              id="sale-discount"
              type="number"
              min={0}
              className="erp-input"
              value={discountAmount}
              onChange={(e) => setDiscountAmount(Math.max(0, Number(e.target.value)))}
            />
          </div>
          <div>
            <label htmlFor="sale-tax" className="block text-xs font-semibold text-slate-700 mb-1.5">
              GST / Tax Rate (%)
            </label>
            <input
              id="sale-tax"
              type="number"
              min={0}
              max={100}
              className="erp-input"
              value={taxRate}
              onChange={(e) => setTaxRate(Math.max(0, Number(e.target.value)))}
            />
          </div>
        </div>

        <div>
          <label htmlFor="sale-notes" className="block text-xs font-semibold text-slate-700 mb-1.5">
            Deal Notes
          </label>
          <textarea
            id="sale-notes"
            rows={2}
            className="erp-input"
            placeholder="Implementation timeline, custom onboarding terms..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <div className="p-4 rounded-xl bg-slate-900 text-white space-y-1.5 text-sm">
          <div className="flex justify-between text-slate-300">
            <span>Subtotal (incl. setup fees)</span>
            <span>{formatINR(subtotal)}</span>
          </div>
          {safeDiscount > 0 && (
            <div className="flex justify-between text-emerald-400">
              <span>Discount</span>
              <span>-{formatINR(safeDiscount)}</span>
            </div>
          )}
          <div className="flex justify-between text-slate-300">
            <span>GST ({taxRate}%)</span>
            <span>{formatINR(taxAmount)}</span>
          </div>
          <div className="flex justify-between font-bold text-base pt-2 border-t border-slate-700">
            <span>Total Payable</span>
            <span>{formatINR(grandTotal)}</span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60"
          >
            {submitting ? 'Creating Order...' : `Create Order (${formatINR(grandTotal)})`}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
