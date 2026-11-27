'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  QrCode,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { ModalDialog } from './ModalDialog';
import { apiFetch } from '@/lib/api';
import { formatINR } from '@/lib/format';

export interface PayableInvoice {
  id: number;
  invoiceNumber: string;
  totalAmount: string;
  paidAmount: string;
  customer?: { companyName: string } | null;
}

interface PaymentModalProps {
  open: boolean;
  onClose: () => void;
  invoice: PayableInvoice | null;
  onPaid: () => void;
}

type CheckoutStep = 'details' | 'gateway' | 'processing' | 'success' | 'failed' | 'pending';

interface PaymentResult {
  payment: {
    paymentNumber: string;
    amount: string;
    method: string;
    gatewayRef: string;
    status: string;
  };
  invoice: {
    invoiceNumber: string;
    status: string;
    paidAmount: string;
    totalAmount: string;
  };
}

export function PaymentModal({ open, onClose, invoice, onPaid }: PaymentModalProps) {
  const remaining = invoice
    ? Math.max(0, Number(invoice.totalAmount) - Number(invoice.paidAmount))
    : 0;

  const [step, setStep] = useState<CheckoutStep>('details');
  const [amount, setAmount] = useState<string>('');
  const [method, setMethod] = useState<'upi' | 'card' | 'netbanking' | 'bank_transfer' | 'wallet'>('upi');
  const [gatewayRef, setGatewayRef] = useState('');
  const [notes, setNotes] = useState('');
  const [demoOtp, setDemoOtp] = useState('123456');
  const [error, setError] = useState('');
  const [result, setResult] = useState<PaymentResult | null>(null);

  useEffect(() => {
    if (open && invoice) {
      const rem = Math.max(0, Number(invoice.totalAmount) - Number(invoice.paidAmount));
      setStep('details');
      setAmount(rem.toFixed(2));
      setGatewayRef('');
      setNotes('');
      setDemoOtp('123456');
      setError('');
      setResult(null);
    }
  }, [open, invoice]);

  if (!invoice) return null;

  const effectiveAmount = Number(amount || remaining);

  const handleProceedToGateway = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!Number.isFinite(effectiveAmount) || effectiveAmount <= 0 || effectiveAmount > remaining + 0.01) {
      setError(`Enter a valid amount between ₹1 and ${formatINR(remaining)}.`);
      return;
    }
    setStep('gateway');
  };

  const handleSimulateOutcome = async (outcome: 'success' | 'failed' | 'pending') => {
    setError('');
    setStep('processing');
    await new Promise((r) => setTimeout(r, 750));

    if (outcome === 'failed') {
      setStep('failed');
      return;
    }
    if (outcome === 'pending') {
      setStep('pending');
      return;
    }

    try {
      const res = await apiFetch<PaymentResult>('/api/payments', {
        method: 'POST',
        body: JSON.stringify({
          invoiceId: invoice.id,
          amount: effectiveAmount,
          method,
          gatewayRef: gatewayRef || undefined,
          notes: notes || null,
        }),
      });
      setResult(res);
      setStep('success');
      onPaid();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment processing failed');
      setStep('failed');
    }
  };

  const methodLabel =
    method === 'upi'
      ? 'UPI / QR'
      : method === 'card'
        ? 'Credit / Debit Card'
        : method === 'netbanking'
          ? 'NetBanking'
          : method === 'bank_transfer'
            ? 'NEFT / RTGS'
            : 'Corporate Wallet';

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={
        step === 'gateway'
          ? `Demo Payment Gateway — ${methodLabel}`
          : step === 'success'
            ? 'Payment Successful'
            : step === 'failed'
              ? 'Payment Declined / Failed'
              : step === 'pending'
                ? 'Payment Verification Pending'
                : `Process Payment — ${invoice.invoiceNumber}`
      }
      subtitle={`Customer: ${invoice.customer?.companyName ?? 'B2B Account'} • Balance Due: ${formatINR(remaining)}`}
    >
      {error && (
        <div role="alert" className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {step === 'details' && (
        <form onSubmit={handleProceedToGateway} className="space-y-4">
          <div>
            <label htmlFor="pay-amount" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Payment Amount (INR) *
            </label>
            <input
              id="pay-amount"
              type="number"
              step="0.01"
              min="1"
              max={remaining}
              className="erp-input"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
            <p className="text-xs text-slate-500 mt-1">
              Supports partial or full settlement up to {formatINR(remaining)}.
            </p>
          </div>

          <fieldset>
            <legend className="text-xs font-semibold text-slate-700 mb-2">
              Payment Method *
            </legend>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {[
                { id: 'upi', label: 'UPI / QR' },
                { id: 'card', label: 'Credit / Debit Card' },
                { id: 'netbanking', label: 'NetBanking' },
                { id: 'bank_transfer', label: 'NEFT / RTGS' },
                { id: 'wallet', label: 'Corporate Wallet' },
              ].map((m) => (
                <label
                  key={m.id}
                  className={`flex items-center gap-2 p-3 rounded-xl border cursor-pointer text-sm font-medium transition-colors ${
                    method === m.id
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment-method"
                    value={m.id}
                    checked={method === m.id}
                    onChange={() => setMethod(m.id as typeof method)}
                    className="accent-indigo-600"
                  />
                  <span>{m.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="pay-ref" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Transaction / UTR Reference (Optional)
            </label>
            <input
              id="pay-ref"
              type="text"
              className="erp-input"
              placeholder="Auto-generated if left blank (e.g. UTR8945123)"
              value={gatewayRef}
              onChange={(e) => setGatewayRef(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="pay-notes" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Receipt Notes
            </label>
            <input
              id="pay-notes"
              type="text"
              className="erp-input"
              placeholder="e.g. Annual subscription settlement"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={effectiveAmount <= 0}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60 inline-flex items-center gap-1.5"
            >
              <CreditCard className="w-4 h-4" /> Proceed to Pay {formatINR(effectiveAmount)}
            </button>
          </div>
        </form>
      )}

      {step === 'gateway' && (
        <div className="space-y-5">
          <div className="p-4 rounded-2xl bg-slate-900 text-white flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-400">Ethertrix Secure Demo Checkout</div>
              <div className="text-lg font-bold mt-0.5">{formatINR(effectiveAmount)}</div>
              <div className="text-xs text-indigo-300 mt-0.5">
                {invoice.invoiceNumber} • {methodLabel}
              </div>
            </div>
            <ShieldCheck className="w-9 h-9 text-emerald-400" />
          </div>

          {/* Method-specific demo gateway preview */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3 text-sm">
            {method === 'upi' && (
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0">
                  <QrCode className="w-10 h-10 text-slate-800" />
                </div>
                <div>
                  <div className="font-semibold text-slate-900">UPI Collect / QR Scan</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Merchant VPA: <span className="font-mono text-slate-700">ethertrix@okaxis</span>
                  </div>
                </div>
              </div>
            )}

            {method === 'card' && (
              <div className="space-y-2">
                <div className="font-semibold text-slate-900">3D Secure Demo OTP Verification</div>
                <div className="text-xs text-slate-500">Demo Card: •••• •••• •••• 4242 (Exp 12/28)</div>
                <input
                  type="text"
                  aria-label="Demo OTP"
                  className="erp-input max-w-48"
                  value={demoOtp}
                  onChange={(e) => setDemoOtp(e.target.value)}
                  placeholder="Enter 6-digit OTP"
                />
              </div>
            )}

            {method === 'netbanking' && (
              <div>
                <div className="font-semibold text-slate-900">Corporate NetBanking Redirect</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Bank: HDFC / ICICI / SBI Corporate Demo Gateway
                </div>
              </div>
            )}

            {method === 'bank_transfer' && (
              <div>
                <div className="font-semibold text-slate-900">Virtual NEFT / RTGS Settlement</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  A/C: <span className="font-mono">ETHERTRIX002026</span> • IFSC: <span className="font-mono">HDFC0000001</span>
                </div>
              </div>
            )}

            {method === 'wallet' && (
              <div>
                <div className="font-semibold text-slate-900">Corporate Wallet Balance</div>
                <div className="text-xs text-emerald-700 font-medium mt-0.5">
                  Available Demo Balance: ₹5,00,000.00
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Select Demo Gateway Outcome
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => handleSimulateOutcome('success')}
                className="py-2.5 px-3 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 inline-flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" /> Simulate Success
              </button>
              <button
                type="button"
                onClick={() => handleSimulateOutcome('pending')}
                className="py-2.5 px-3 rounded-xl bg-amber-500 text-white text-xs font-semibold hover:bg-amber-600 inline-flex items-center justify-center gap-1.5"
              >
                <Clock className="w-4 h-4" /> Simulate Pending
              </button>
              <button
                type="button"
                onClick={() => handleSimulateOutcome('failed')}
                className="py-2.5 px-3 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 inline-flex items-center justify-center gap-1.5"
              >
                <XCircle className="w-4 h-4" /> Simulate Failure
              </button>
            </div>
          </div>

          <div className="flex justify-between pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setStep('details')}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel Checkout
            </button>
          </div>
        </div>
      )}

      {step === 'processing' && (
        <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
          <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
          <div className="text-base font-semibold text-slate-900">
            Authorizing with Demo Payment Gateway...
          </div>
          <p className="text-xs text-slate-500">
            Verifying {methodLabel} settlement for {formatINR(effectiveAmount)}
          </p>
        </div>
      )}

      {step === 'success' && result && (
        <div className="space-y-5">
          <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col items-center text-center">
            <CheckCircle2 className="w-12 h-12 text-emerald-600" />
            <h2 className="text-lg font-bold text-emerald-900 mt-2">
              Payment Successful!
            </h2>
            <p className="text-xs text-emerald-700 mt-0.5">
              {formatINR(result.payment.amount)} has been settled against {result.invoice.invoiceNumber}.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Payment Receipt #</span>
              <span className="font-bold text-slate-900">{result.payment.paymentNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Gateway / UTR Reference</span>
              <span className="font-mono text-slate-800">{result.payment.gatewayRef}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Payment Method</span>
              <span className="uppercase font-semibold text-slate-800">
                {result.payment.method.replace('_', ' ')}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Updated Invoice Status</span>
              <span className="uppercase font-bold text-emerald-700">{result.invoice.status}</span>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
            >
              Done &amp; Close
            </button>
          </div>
        </div>
      )}

      {step === 'failed' && (
        <div className="space-y-5">
          <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 flex flex-col items-center text-center">
            <XCircle className="w-12 h-12 text-rose-600" />
            <h2 className="text-lg font-bold text-rose-900 mt-2">
              Payment Failed / Declined
            </h2>
            <p className="text-xs text-rose-700 mt-1">
              {error || 'The demo bank/gateway declined the transaction. No amount was recorded.'}
            </p>
          </div>
          <div className="flex justify-between">
            <button
              type="button"
              onClick={() => setStep('gateway')}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
            >
              Retry Payment
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {step === 'pending' && (
        <div className="space-y-5">
          <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col items-center text-center">
            <AlertTriangle className="w-12 h-12 text-amber-600" />
            <h2 className="text-lg font-bold text-amber-900 mt-2">
              Payment Pending Bank Confirmation
            </h2>
            <p className="text-xs text-amber-700 mt-1">
              The demo gateway timed out awaiting confirmation. You can retry or switch payment methods.
            </p>
          </div>
          <div className="flex justify-between">
            <button
              type="button"
              onClick={() => setStep('details')}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
            >
              Change Method / Retry
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </ModalDialog>
  );
}
