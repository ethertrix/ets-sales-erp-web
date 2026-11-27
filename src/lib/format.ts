export function formatINR(value: number | string | null | undefined): string {
  const num = Number(value ?? 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number.isFinite(num) ? num : 0);
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function statusBadgeClass(status: string): string {
  switch (status) {
    case 'paid':
    case 'active':
    case 'confirmed':
    case 'completed':
    case 'converted':
    case 'demo_certified':
    case 'expert':
    case 'won':
    case 'resolved':
    case 'low':
    case 'present':
    case 'wfh':
    case 'approved':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'partial':
    case 'trialing':
    case 'negotiation':
    case 'issued':
    case 'in_progress':
    case 'in_training':
    case 'follow_up':
    case 'demo_done':
    case 'contacted':
    case 'proposal':
    case 'waiting_customer':
    case 'medium':
    case 'busy':
    case 'half_day':
    case 'processed':
    case 'draft':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'quote':
    case 'lead':
    case 'pending':
    case 'assigned':
    case 'scheduled':
    case 'new':
    case 'qualified':
    case 'open':
    case 'leave':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'overdue':
    case 'past_due':
    case 'cancelled':
    case 'failed':
    case 'churned':
    case 'void':
    case 'not_interested':
    case 'inactive':
    case 'lost':
    case 'critical':
    case 'high':
    case 'offline':
    case 'absent':
    case 'rejected':
    case 'terminated':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}
