'use client';

import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, MessageCircle, Send } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ModalDialog } from '@/components/ModalDialog';
import { ResponsiveTable } from '@/components/ResponsiveTable';
import { apiFetch } from '@/lib/api';
import { formatDate, statusBadgeClass } from '@/lib/format';

interface WaNotification {
  id: number;
  eventType: string;
  recipientRole: string;
  recipientName: string;
  recipientPhone: string;
  message: string;
  channel: string;
  status: string;
  referenceCode: string | null;
  createdAt: string;
}

export default function WhatsappPage() {
  const [list, setList] = useState<WaNotification[]>([]);
  const [gatewayMode, setGatewayMode] = useState('sandbox_log');
  const [stats, setStats] = useState({ total: 0, customerAlerts: 0, staffAlerts: 0 });
  const [eventFilter, setEventFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');

  const [sendOpen, setSendOpen] = useState(false);
  const [rRole, setRRole] = useState<'customer' | 'sales' | 'telecaller' | 'admin' | 'support'>('customer');
  const [rName, setRName] = useState('');
  const [rPhone, setRPhone] = useState('');
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (eventFilter !== 'all') params.set('eventType', eventFilter);
    if (roleFilter !== 'all') params.set('recipientRole', roleFilter);

    const res = await apiFetch<{
      gatewayMode: string;
      notifications: WaNotification[];
      stats: typeof stats;
    }>(`/api/whatsapp/notifications?${params.toString()}`);
    setGatewayMode(res.gatewayMode);
    setList(res.notifications);
    setStats(res.stats);
  }, [eventFilter, roleFilter]);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/whatsapp/send', {
      method: 'POST',
      body: JSON.stringify({
        eventType: 'manual_alert',
        recipientRole: rRole,
        recipientName: rName,
        recipientPhone: rPhone,
        message: msg,
      }),
    });
    setSendOpen(false);
    setRName('');
    setRPhone('');
    setMsg('');
    await load();
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <MessageCircle className="w-6 h-6 text-emerald-600" />
              WhatsApp Notifications Center
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Automated WhatsApp alerts dispatched to Clients, Sales Reps, and Telecallers on payments, confirmed sales, targets, incentives, follow-ups, and complaints.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700">
              Mode: {gatewayMode === 'meta_cloud_api' ? 'Live Meta Cloud API' : 'Platform Queue + wa.me'}
            </span>
            <button
              type="button"
              onClick={() => setSendOpen(true)}
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 inline-flex items-center gap-1.5"
            >
              <Send className="w-4 h-4" /> Send WhatsApp Alert
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-white border border-slate-200">
            <div className="text-xs font-semibold text-slate-500 uppercase">Total Dispatched</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{stats.total}</div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200">
            <div className="text-xs font-semibold text-slate-500 uppercase">Client Alerts</div>
            <div className="text-2xl font-bold text-emerald-700 mt-1">{stats.customerAlerts}</div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200">
            <div className="text-xs font-semibold text-slate-500 uppercase">Sales / Telecaller Alerts</div>
            <div className="text-2xl font-bold text-indigo-700 mt-1">{stats.staffAlerts}</div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 grid sm:grid-cols-2 gap-3">
          <select value={eventFilter} onChange={(e) => setEventFilter(e.target.value)} className="erp-input">
            <option value="all">All Event Triggers</option>
            <option value="payment_made">Payment Made</option>
            <option value="sales_completed">Sales Completed</option>
            <option value="target_achieved">Target Achieved</option>
            <option value="incentive_calculated">Incentive Calculated</option>
            <option value="telecall_followup">Telecall Follow-Up</option>
            <option value="task_reassigned">Task Handover</option>
            <option value="complaint_raised">Complaint Raised</option>
            <option value="complaint_resolved">Complaint Resolved</option>
            <option value="manual_alert">Manual Alert</option>
          </select>
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="erp-input">
            <option value="all">All Recipients</option>
            <option value="customer">Customers</option>
            <option value="sales">Sales Reps</option>
            <option value="telecaller">Telecallers</option>
            <option value="support">Support</option>
          </select>
        </div>

        <ResponsiveTable
          caption="WhatsApp notifications log"
          headers={['Event & Ref', 'Recipient', 'WhatsApp Message', 'Status', 'Sent At', 'Open']}
        >
          {list.length === 0 ? (
            <tr>
              <td colSpan={6} className="text-center py-8 text-sm text-slate-400">No WhatsApp notifications logged yet.</td>
            </tr>
          ) : (
            list.map((n) => (
              <tr key={n.id}>
                <th>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 capitalize">
                    {n.eventType.replace(/_/g, ' ')}
                  </span>
                  {n.referenceCode && <div className="text-[11px] font-mono font-normal text-slate-500 mt-1">{n.referenceCode}</div>}
                </th>
                <td data-label="Recipient">
                  <div className="font-semibold text-slate-900">{n.recipientName}</div>
                  <div className="text-xs text-slate-500 capitalize">{n.recipientRole} • {n.recipientPhone}</div>
                </td>
                <td data-label="WhatsApp Message">
                  <p className="text-xs text-slate-700 max-w-md">{n.message}</p>
                </td>
                <td data-label="Status">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${statusBadgeClass(n.status === 'sent' ? 'active' : 'cancelled')}`}>{n.status}</span>
                </td>
                <td data-label="Sent At" className="text-xs text-slate-500">{formatDate(n.createdAt)}</td>
                <td data-label="Open">
                  <a
                    href={`https://wa.me/${n.recipientPhone.replace(/[^\d]/g, '')}?text=${encodeURIComponent(n.message)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100"
                  >
                    wa.me <ExternalLink className="w-3 h-3" />
                  </a>
                </td>
              </tr>
            ))
          )}
        </ResponsiveTable>
      </div>

      <ModalDialog open={sendOpen} onClose={() => setSendOpen(false)} title="Send Custom WhatsApp Alert">
        <form onSubmit={handleSend} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="erp-label">Recipient Role</label>
              <select value={rRole} onChange={(e) => setRRole(e.target.value as typeof rRole)} className="erp-input">
                <option value="customer">Customer</option>
                <option value="sales">Salesperson</option>
                <option value="telecaller">Telecaller</option>
                <option value="support">Support</option>
              </select>
            </div>
            <div><label className="erp-label">Recipient Name *</label><input required value={rName} onChange={(e) => setRName(e.target.value)} className="erp-input" /></div>
          </div>
          <div><label className="erp-label">WhatsApp Phone *</label><input required value={rPhone} onChange={(e) => setRPhone(e.target.value)} placeholder="+91 98450 00000" className="erp-input" /></div>
          <div><label className="erp-label">Message *</label><textarea required rows={3} value={msg} onChange={(e) => setMsg(e.target.value)} className="erp-input" /></div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSendOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold">Send Alert</button>
          </div>
        </form>
      </ModalDialog>
    </AppShell>
  );
}
