'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  CalendarCheck,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  UserPlus,
  CheckCircle2,
  TrendingUp,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ResponsiveTable } from '@/components/ResponsiveTable';
import { ModalDialog } from '@/components/ModalDialog';
import { apiFetch } from '@/lib/api';
import { formatINR, statusBadgeClass } from '@/lib/format';

interface SalesPerson {
  id: number;
  employeeCode: string;
  name: string;
  email: string;
  phone: string;
  territory: string;
  dailyTargetAmount: string;
  commissionRate: string;
  status: string;
  trainedProductsCount: number;
  certifiedProductsCount: number;
  totalAssignments: number;
  totalVisits: number;
  demosGiven: number;
  conversions: number;
  conversionRate: number;
  revenueClosed: number;
  commissionEarned: number;
}

interface TrainingRecord {
  id: number;
  salesPersonId: number;
  salesPersonName: string;
  employeeCode: string;
  productId: number;
  productName: string;
  productCode: string;
  trainingStatus: 'assigned' | 'in_training' | 'demo_certified' | 'expert';
  demoScore: number;
  notes: string | null;
}

interface DailyAssignment {
  id: number;
  assignmentDate: string;
  salesPersonId: number;
  salesPersonName: string;
  territory: string;
  productId: number;
  productName: string;
  productCode: string;
  targetVisits: number;
  targetDemos: number;
  targetConversions: number;
  status: 'assigned' | 'in_progress' | 'completed';
  notes: string | null;
  actualVisits: number;
  actualDemos: number;
  actualConversions: number;
  revenueAchieved: number;
}

interface FieldVisit {
  id: number;
  visitNumber: string;
  salesPersonId: number;
  salesPersonName: string;
  productId: number;
  productName: string;
  prospectName: string;
  prospectCompany: string;
  prospectPhone: string;
  location: string;
  visitDate: string;
  demoGiven: boolean;
  outcome: string;
  dealValue: string;
  commissionEarned: string;
  remarks: string | null;
}

interface ProductItem {
  id: number;
  code: string;
  name: string;
}

interface HrEmployeeOption {
  id: number;
  employeeCode: string;
  name: string;
  department: string;
  designation: string;
}

type TabKey = 'reps' | 'training' | 'assignments' | 'visits';

export default function SalesTeamPage() {
  const [activeTab, setActiveTab] = useState<TabKey>('assignments');
  const [reps, setReps] = useState<SalesPerson[]>([]);
  const [trainings, setTrainings] = useState<TrainingRecord[]>([]);
  const [assignments, setAssignments] = useState<DailyAssignment[]>([]);
  const [visits, setVisits] = useState<FieldVisit[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [hrEmployees, setHrEmployees] = useState<HrEmployeeOption[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [repModalOpen, setRepModalOpen] = useState(false);
  const [trainingModalOpen, setTrainingModalOpen] = useState(false);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [visitModalOpen, setVisitModalOpen] = useState(false);

  // Rep Form (linked from HR Employee)
  const [selectedEmpId, setSelectedEmpId] = useState<string>('');
  const [repTerritory, setRepTerritory] = useState('');
  const [repTarget, setRepTarget] = useState('40000');
  const [repComm, setRepComm] = useState('5');

  // Training Form
  const [trRepId, setTrRepId] = useState<number>(0);
  const [trProdId, setTrProdId] = useState<number>(0);
  const [trStatus, setTrStatus] = useState<'assigned' | 'in_training' | 'demo_certified' | 'expert'>('demo_certified');
  const [trScore, setTrScore] = useState('90');
  const [trNotes, setTrNotes] = useState('');

  // Assignment Form
  const [asDate, setAsDate] = useState(new Date().toISOString().slice(0, 10));
  const [asRepId, setAsRepId] = useState<number>(0);
  const [asProdId, setAsProdId] = useState<number>(0);
  const [asVisits, setAsVisits] = useState('6');
  const [asDemos, setAsDemos] = useState('4');
  const [asConv, setAsConv] = useState('1');
  const [asNotes, setAsNotes] = useState('');

  // Visit Form
  const [visRepId, setVisRepId] = useState<number>(0);
  const [visProdId, setVisProdId] = useState<number>(0);
  const [visProspect, setVisProspect] = useState('');
  const [visCompany, setVisCompany] = useState('');
  const [visPhone, setVisPhone] = useState('');
  const [visLocation, setVisLocation] = useState('');
  const [visDate, setVisDate] = useState(new Date().toISOString().slice(0, 10));
  const [visDemo, setVisDemo] = useState(true);
  const [visOutcome, setVisOutcome] = useState<'demo_done' | 'follow_up' | 'converted' | 'not_interested'>('converted');
  const [visDealValue, setVisDealValue] = useState('35000');
  const [visRemarks, setVisRemarks] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [repRes, trRes, asRes, visRes, prodRes, hrRes] = await Promise.all([
        apiFetch<{ salesPersons: SalesPerson[] }>('/api/sales-team'),
        apiFetch<{ trainings: TrainingRecord[] }>('/api/sales-team/training'),
        apiFetch<{ assignments: DailyAssignment[] }>('/api/assignments'),
        apiFetch<{ visits: FieldVisit[] }>('/api/field-visits'),
        apiFetch<{ products: ProductItem[] }>('/api/products'),
        apiFetch<{ employees: HrEmployeeOption[] }>('/api/hr/employees'),
      ]);
      setReps(repRes.salesPersons);
      setTrainings(trRes.trainings);
      setAssignments(asRes.assignments);
      setVisits(visRes.visits);
      setProducts(prodRes.products);
      setHrEmployees(hrRes.employees);
      if (hrRes.employees[0]) {
        setSelectedEmpId((v) => v || String(hrRes.employees[0].id));
      }

      if (repRes.salesPersons[0]) {
        const firstRepId = repRes.salesPersons[0].id;
        setTrRepId((v) => v || firstRepId);
        setAsRepId((v) => v || firstRepId);
        setVisRepId((v) => v || firstRepId);
      }
      if (prodRes.products[0]) {
        const firstProdId = prodRes.products[0].id;
        setTrProdId((v) => v || firstProdId);
        setAsProdId((v) => v || firstProdId);
        setVisProdId((v) => v || firstProdId);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreateRep = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/sales-team', {
        method: 'POST',
        body: JSON.stringify({
          employeeId: Number(selectedEmpId),
          territory: repTerritory,
          dailyTargetAmount: Number(repTarget),
          commissionRate: Number(repComm),
        }),
      });
      setRepModalOpen(false);
      setRepTerritory('');
      await loadAll();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to assign HR employee to sales team');
    }
  };

  const handleSaveTraining = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch(`/api/sales-team/${trRepId}/training`, {
        method: 'POST',
        body: JSON.stringify({
          productId: trProdId,
          trainingStatus: trStatus,
          demoScore: Number(trScore),
          notes: trNotes || null,
        }),
      });
      setTrainingModalOpen(false);
      setTrNotes('');
      await loadAll();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update training');
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/assignments', {
        method: 'POST',
        body: JSON.stringify({
          assignmentDate: asDate,
          salesPersonId: asRepId,
          productId: asProdId,
          targetVisits: Number(asVisits),
          targetDemos: Number(asDemos),
          targetConversions: Number(asConv),
          notes: asNotes || null,
        }),
      });
      setAssignModalOpen(false);
      setAsNotes('');
      await loadAll();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to create assignment');
    }
  };

  const handleCompleteAssignment = async (id: number) => {
    try {
      await apiFetch(`/api/assignments/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'completed' }),
      });
      await loadAll();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteAssignment = async (id: number) => {
    if (!confirm('Delete this daily assignment?')) return;
    await apiFetch(`/api/assignments/${id}`, { method: 'DELETE' });
    await loadAll();
  };

  const handleDeleteVisit = async (id: number) => {
    if (!confirm('Delete this field visit?')) return;
    await apiFetch(`/api/field-visits/${id}`, { method: 'DELETE' });
    await loadAll();
  };

  const handleDeleteRep = async (id: number) => {
    if (!confirm('Delete this salesperson?')) return;
    await apiFetch(`/api/sales-team/${id}`, { method: 'DELETE' });
    await loadAll();
  };

  const handleCreateVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/field-visits', {
        method: 'POST',
        body: JSON.stringify({
          salesPersonId: visRepId,
          productId: visProdId,
          prospectName: visProspect,
          prospectCompany: visCompany,
          prospectPhone: visPhone,
          location: visLocation,
          visitDate: visDate,
          demoGiven: visDemo,
          outcome: visOutcome,
          dealValue: visOutcome === 'converted' ? Number(visDealValue) : 0,
          remarks: visRemarks || null,
        }),
      });
      setVisitModalOpen(false);
      setVisProspect('');
      setVisCompany('');
      setVisPhone('');
      setVisLocation('');
      setVisRemarks('');
      await loadAll();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to log field visit');
    }
  };

  const totalRevenueClosed = reps.reduce((s, r) => s + r.revenueClosed, 0);
  const totalCommission = reps.reduce((s, r) => s + r.commissionEarned, 0);
  const totalDemos = reps.reduce((s, r) => s + r.demosGiven, 0);
  const totalConversions = reps.reduce((s, r) => s + r.conversions, 0);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Sales Team, Demo Training &amp; Field Operations
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Certify reps on product demos, assign daily product targets, track field visits, and calculate sales commissions.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setRepModalOpen(true)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
            >
              <UserPlus className="w-4 h-4" /> Add Salesperson
            </button>
            <button
              type="button"
              onClick={() => setTrainingModalOpen(true)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
            >
              <Award className="w-4 h-4 text-indigo-600" /> Assign Product Training
            </button>
            <button
              type="button"
              onClick={() => setAssignModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 inline-flex items-center gap-1.5"
            >
              <CalendarCheck className="w-4 h-4" /> Daily Assignment
            </button>
            <button
              type="button"
              onClick={() => setVisitModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Log Field Visit
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-white border border-slate-200">
            <div className="text-xs font-semibold text-slate-500 uppercase">Active Field Reps</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{reps.length}</div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200">
            <div className="text-xs font-semibold text-slate-500 uppercase">Product Demos / Closed</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">
              {totalDemos} <span className="text-sm font-medium text-emerald-600">/ {totalConversions} won</span>
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200">
            <div className="text-xs font-semibold text-slate-500 uppercase">Field Revenue Closed</div>
            <div className="text-2xl font-bold text-emerald-700 mt-1">
              {formatINR(totalRevenueClosed)}
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200">
            <div className="text-xs font-semibold text-slate-500 uppercase">Rep Commissions Earned</div>
            <div className="text-2xl font-bold text-indigo-700 mt-1">
              {formatINR(totalCommission)}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {[
            { key: 'assignments', label: `Daily Product Assignments (${assignments.length})` },
            { key: 'visits', label: `Field Visits & Conversions (${visits.length})` },
            { key: 'training', label: `Product Demo Training (${trainings.length})` },
            { key: 'reps', label: `Salespersons & Leaderboard (${reps.length})` },
          ].map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key as TabKey)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
                activeTab === t.key
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse" />
        ) : (
          <>
            {activeTab === 'assignments' && (
              <ResponsiveTable
                caption="Daily product sales assignments"
                headers={[
                  'Date',
                  'Salesperson',
                  'Assigned Product',
                  'Visits (Act/Tgt)',
                  'Demos (Act/Tgt)',
                  'Closed (Act/Tgt)',
                  'Revenue',
                  'Status',
                  'Action',
                ]}
              >
                {assignments.map((a) => (
                  <tr key={a.id}>
                    <th>{a.assignmentDate}</th>
                    <td data-label="Salesperson">
                      <div className="font-semibold text-slate-900">{a.salesPersonName}</div>
                      <div className="text-xs text-slate-500">{a.territory}</div>
                    </td>
                    <td data-label="Assigned Product">
                      <span className="font-medium text-indigo-700">{a.productName}</span>
                    </td>
                    <td data-label="Visits (Act/Tgt)">
                      {a.actualVisits} / {a.targetVisits}
                    </td>
                    <td data-label="Demos (Act/Tgt)">
                      {a.actualDemos} / {a.targetDemos}
                    </td>
                    <td data-label="Closed (Act/Tgt)" className="font-semibold">
                      {a.actualConversions} / {a.targetConversions}
                    </td>
                    <td data-label="Revenue" className="font-semibold text-emerald-700">
                      {formatINR(a.revenueAchieved)}
                    </td>
                    <td data-label="Status">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${statusBadgeClass(
                          a.status
                        )}`}
                      >
                        {a.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td data-label="Action">
                      <div className="flex items-center gap-1.5">
                        {a.status !== 'completed' && (
                          <button
                            type="button"
                            onClick={() => handleCompleteAssignment(a.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Complete
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteAssignment(a.id)}
                          title="Delete Assignment"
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

            {activeTab === 'visits' && (
              <ResponsiveTable
                caption="Field visits and demo conversions"
                headers={[
                  'Visit #',
                  'Date',
                  'Salesperson',
                  'Product Demoed',
                  'Prospect & Location',
                  'Outcome',
                  'Deal Value',
                  'Commission',
                  'Action',
                ]}
              >
                {visits.map((v) => (
                  <tr key={v.id}>
                    <th>{v.visitNumber}</th>
                    <td data-label="Date">{v.visitDate}</td>
                    <td data-label="Salesperson" className="font-medium text-slate-900">
                      {v.salesPersonName}
                    </td>
                    <td data-label="Product Demoed">{v.productName}</td>
                    <td data-label="Prospect & Location">
                      <div className="font-medium text-slate-900">
                        {v.prospectCompany} ({v.prospectName})
                      </div>
                      <div className="text-xs text-slate-500 inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {v.location}
                      </div>
                    </td>
                    <td data-label="Outcome">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${statusBadgeClass(
                          v.outcome
                        )}`}
                      >
                        {v.outcome.replace('_', ' ')}
                      </span>
                    </td>
                    <td data-label="Deal Value" className="font-semibold">
                      {Number(v.dealValue) > 0 ? formatINR(v.dealValue) : '—'}
                    </td>
                    <td data-label="Commission" className="font-semibold text-indigo-700">
                      {Number(v.commissionEarned) > 0 ? formatINR(v.commissionEarned) : '—'}
                    </td>
                    <td data-label="Action">
                      <button
                        type="button"
                        onClick={() => handleDeleteVisit(v.id)}
                        title="Delete Visit"
                        className="p-1.5 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </ResponsiveTable>
            )}

            {activeTab === 'training' && (
              <ResponsiveTable
                caption="Salesperson product demo training"
                headers={[
                  'Employee',
                  'Product',
                  'Training Status',
                  'Demo Score',
                  'Notes',
                ]}
              >
                {trainings.map((t) => (
                  <tr key={t.id}>
                    <th>
                      <div>{t.salesPersonName}</div>
                      <div className="text-[11px] font-normal text-slate-500">
                        {t.employeeCode}
                      </div>
                    </th>
                    <td data-label="Product">
                      <span className="font-medium text-slate-900">{t.productName}</span>{' '}
                      <span className="text-xs text-slate-500">({t.productCode})</span>
                    </td>
                    <td data-label="Training Status">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${statusBadgeClass(
                          t.trainingStatus
                        )}`}
                      >
                        {t.trainingStatus.replace('_', ' ')}
                      </span>
                    </td>
                    <td data-label="Demo Score" className="font-semibold">
                      {t.demoScore > 0 ? `${t.demoScore}%` : 'Pending'}
                    </td>
                    <td data-label="Notes" className="text-xs text-slate-600">
                      {t.notes ?? '—'}
                    </td>
                  </tr>
                ))}
              </ResponsiveTable>
            )}

            {activeTab === 'reps' && (
              <ResponsiveTable
                caption="Salesperson performance leaderboard"
                headers={[
                  'Rep',
                  'Territory',
                  'Certified Products',
                  'Visits / Demos',
                  'Conversions',
                  'Revenue Closed',
                  'Commission',
                  'Action',
                ]}
              >
                {reps.map((r) => (
                  <tr key={r.id}>
                    <th>
                      <div>{r.name}</div>
                      <div className="text-[11px] font-normal text-slate-500">
                        {r.employeeCode} • {r.commissionRate}% comm.
                      </div>
                    </th>
                    <td data-label="Territory">{r.territory}</td>
                    <td data-label="Certified Products">
                      {r.certifiedProductsCount} / {r.trainedProductsCount} assigned
                    </td>
                    <td data-label="Visits / Demos">
                      {r.totalVisits} visits • {r.demosGiven} demos
                    </td>
                    <td data-label="Conversions">
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                        <TrendingUp className="w-3.5 h-3.5" /> {r.conversions} ({r.conversionRate}%)
                      </span>
                    </td>
                    <td data-label="Revenue Closed" className="font-semibold">
                      {formatINR(r.revenueClosed)}
                    </td>
                    <td data-label="Commission" className="font-semibold text-indigo-700">
                      {formatINR(r.commissionEarned)}
                    </td>
                    <td data-label="Action">
                      <button
                        type="button"
                        onClick={() => handleDeleteRep(r.id)}
                        title="Delete Salesperson"
                        className="p-1.5 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </ResponsiveTable>
            )}
          </>
        )}
      </div>

      {/* Assign HR Employee to Sales Team Modal */}
      <ModalDialog
        open={repModalOpen}
        onClose={() => setRepModalOpen(false)}
        title="Assign HR Employee to Sales Team"
        subtitle="Select an existing employee from HR & Payroll and assign their territory & commission"
      >
        <form onSubmit={handleCreateRep} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">HR Employee *</label>
            <select className="erp-input" required value={selectedEmpId} onChange={(e) => setSelectedEmpId(e.target.value)}>
              {hrEmployees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.employeeCode} — {emp.name} ({emp.department} • {emp.designation})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Territory *</label>
              <input className="erp-input" required placeholder="e.g. Hyderabad East" value={repTerritory} onChange={(e) => setRepTerritory(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Commission Rate (%)</label>
              <input className="erp-input" type="number" step="0.5" min="0" max="50" value={repComm} onChange={(e) => setRepComm(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Daily Revenue Target (INR)</label>
              <input className="erp-input" type="number" min="0" value={repTarget} onChange={(e) => setRepTarget(e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setRepModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Assign to Sales Team</button>
          </div>
        </form>
      </ModalDialog>

      {/* Product Demo Training Modal */}
      <ModalDialog
        open={trainingModalOpen}
        onClose={() => setTrainingModalOpen(false)}
        title="Assign / Certify Product Demo Training"
        subtitle="Track which of the 20 ERP products each salesperson is trained and certified to demo"
      >
        <form onSubmit={handleSaveTraining} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Salesperson *</label>
              <select className="erp-input" value={trRepId} onChange={(e) => setTrRepId(Number(e.target.value))}>
                {reps.map((r) => (
                  <option key={r.id} value={r.id}>{r.name} ({r.employeeCode})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">ERP Product *</label>
              <select className="erp-input" value={trProdId} onChange={(e) => setTrProdId(Number(e.target.value))}>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.code} — {p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Training Stage *</label>
              <select className="erp-input" value={trStatus} onChange={(e) => setTrStatus(e.target.value as typeof trStatus)}>
                <option value="assigned">Assigned for Training</option>
                <option value="in_training">In Training</option>
                <option value="demo_certified">Demo Certified</option>
                <option value="expert">Product Expert</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mock Demo Score (0–100)</label>
              <input className="erp-input" type="number" min="0" max="100" value={trScore} onChange={(e) => setTrScore(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Trainer Notes</label>
            <input className="erp-input" placeholder="e.g. Cleared live billing & GST demo" value={trNotes} onChange={(e) => setTrNotes(e.target.value)} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setTrainingModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Save Training</button>
          </div>
        </form>
      </ModalDialog>

      {/* Daily Assignment Modal */}
      <ModalDialog
        open={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        title="Assign Daily Product Sales Target"
        subtitle="Allocate a salesperson to pitch & demo a specific product for the day"
      >
        <form onSubmit={handleCreateAssignment} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Assignment Date *</label>
              <input className="erp-input" type="date" required value={asDate} onChange={(e) => setAsDate(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Salesperson *</label>
              <select className="erp-input" value={asRepId} onChange={(e) => setAsRepId(Number(e.target.value))}>
                {reps.map((r) => (
                  <option key={r.id} value={r.id}>{r.name} ({r.territory})</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Product to Pitch *</label>
              <select className="erp-input" value={asProdId} onChange={(e) => setAsProdId(Number(e.target.value))}>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.code} — {p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Target Field Visits</label>
              <input className="erp-input" type="number" min="1" value={asVisits} onChange={(e) => setAsVisits(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Target Product Demos</label>
              <input className="erp-input" type="number" min="1" value={asDemos} onChange={(e) => setAsDemos(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Target Conversions</label>
              <input className="erp-input" type="number" min="0" value={asConv} onChange={(e) => setAsConv(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Route / Beat Notes</label>
            <input className="erp-input" placeholder="Area or prospect cluster focus..." value={asNotes} onChange={(e) => setAsNotes(e.target.value)} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setAssignModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold">Assign Target</button>
          </div>
        </form>
      </ModalDialog>

      {/* Field Visit & Conversion Modal */}
      <ModalDialog
        open={visitModalOpen}
        onClose={() => setVisitModalOpen(false)}
        title="Log Field Visit & Product Demo"
        subtitle="Record prospect visit, demo completion, and sales conversion"
      >
        <form onSubmit={handleCreateVisit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Salesperson *</label>
              <select className="erp-input" value={visRepId} onChange={(e) => setVisRepId(Number(e.target.value))}>
                {reps.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Product Demoed *</label>
              <select className="erp-input" value={visProdId} onChange={(e) => setVisProdId(Number(e.target.value))}>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.code} — {p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Prospect Company *</label>
              <input className="erp-input" required value={visCompany} onChange={(e) => setVisCompany(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Person *</label>
              <input className="erp-input" required value={visProspect} onChange={(e) => setVisProspect(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone *</label>
              <input className="erp-input" type="tel" required value={visPhone} onChange={(e) => setVisPhone(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Visit Location *</label>
              <input className="erp-input" required value={visLocation} onChange={(e) => setVisLocation(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Visit Date *</label>
              <input className="erp-input" type="date" required value={visDate} onChange={(e) => setVisDate(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Outcome *</label>
              <select className="erp-input" value={visOutcome} onChange={(e) => setVisOutcome(e.target.value as typeof visOutcome)}>
                <option value="demo_done">Demo Completed</option>
                <option value="follow_up">Follow-up Scheduled</option>
                <option value="converted">Converted (Sale Closed)</option>
                <option value="not_interested">Not Interested</option>
              </select>
            </div>
            {visOutcome === 'converted' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Closed Deal Value (INR) *</label>
                <input className="erp-input" type="number" min="1" required value={visDealValue} onChange={(e) => setVisDealValue(e.target.value)} />
              </div>
            )}
            <div className="flex items-center gap-2 pt-4">
              <input id="vis-demo-chk" type="checkbox" checked={visDemo} onChange={(e) => setVisDemo(e.target.checked)} className="w-4 h-4 accent-indigo-600" />
              <label htmlFor="vis-demo-chk" className="text-sm font-medium text-slate-700">Live Product Demo Given</label>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Visit Remarks</label>
            <input className="erp-input" placeholder="Key objections, next steps, or plan selected..." value={visRemarks} onChange={(e) => setVisRemarks(e.target.value)} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setVisitModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Save Field Visit</button>
          </div>
        </form>
      </ModalDialog>
    </AppShell>
  );
}
