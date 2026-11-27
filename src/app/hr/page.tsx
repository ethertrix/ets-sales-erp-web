'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  Banknote,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Pencil,
  Plus,
  Printer,
  Star,
  Trash2,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ResponsiveTable } from '@/components/ResponsiveTable';
import { ModalDialog } from '@/components/ModalDialog';
import { apiFetch } from '@/lib/api';
import { formatINR, statusBadgeClass } from '@/lib/format';

interface RoleBadge {
  id: number;
  key: string;
  name: string;
  description?: string;
}

interface Department {
  id: number;
  code: string;
  name: string;
  description: string | null;
}

interface Designation {
  id: number;
  name: string;
  departmentId: number | null;
  departmentName: string;
  description: string | null;
}

interface Employee {
  id: number;
  employeeCode: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  employmentType: string;
  contractCompany: string | null;
  joinDate: string;
  baseSalary: string;
  hraAllowance: string;
  otherAllowance: string;
  bankAccount: string | null;
  panNumber: string | null;
  status: string;
  roleIds: number[];
  roles: RoleBadge[];
}

interface AttendanceRecord {
  id: number;
  employeeId: number;
  employeeName: string;
  employeeCode: string;
  department: string;
  attendanceDate: string;
  checkIn: string;
  checkOut: string;
  status: string;
  notes: string | null;
}

interface LeaveRecord {
  id: number;
  leaveNumber: string;
  employeeId: number;
  employeeName: string;
  department: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: string;
}

interface IncentiveRecord {
  id: number;
  employeeId: number;
  employeeName: string;
  department: string;
  title: string;
  category: string;
  amount: string;
  awardMonth: string;
  status: string;
  notes: string | null;
}

interface PerformanceReview {
  id: number;
  employeeId: number;
  employeeName: string;
  designation: string;
  reviewPeriod: string;
  reviewerName: string;
  kpiScore: number;
  rating: number;
  goalsMet: string;
  feedback: string | null;
}

interface PayrollRecord {
  id: number;
  payrollNumber: string;
  employeeId: number;
  employeeName: string;
  employeeCode: string;
  department: string;
  bankAccount: string;
  payMonth: string;
  basicSalary: string;
  allowances: string;
  incentivesAmount: string;
  deductions: string;
  netSalary: string;
  presentDays: number;
  status: string;
}

type HrTab = 'employees' | 'org' | 'payroll' | 'attendance' | 'leaves' | 'incentives' | 'incentive_rules' | 'performance';

interface IncentiveRule {
  id: number;
  name: string;
  description: string;
  ruleType: string;
  minTargetPercent: string;
  maxTargetPercent: string | null;
  minSalesAmount: string;
  incentivePercent: string;
  flatBonusAmount: string;
  appliesToRole: string;
  isActive: boolean;
}

interface AutoCalcRow {
  salesPersonId: number;
  employeeCode: string;
  name: string;
  monthlyTarget: number;
  achievedSales: number;
  achievementPct: number;
  matchedRuleName: string;
  calculatedAmount: number;
  savedIncentiveId: number | null;
}

export default function HrPage() {
  const [tab, setTab] = useState<HrTab>('employees');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [designations, setDesignations] = useState<Designation[]>([]);
  const [allRoles, setAllRoles] = useState<RoleBadge[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [leaves, setLeaves] = useState<LeaveRecord[]>([]);
  const [incentives, setIncentives] = useState<IncentiveRecord[]>([]);
  const [reviews, setReviews] = useState<PerformanceReview[]>([]);
  const [payroll, setPayroll] = useState<PayrollRecord[]>([]);
  const [rules, setRules] = useState<IncentiveRule[]>([]);
  const [autoCalcs, setAutoCalcs] = useState<AutoCalcRow[]>([]);
  const [calcMonth, setCalcMonth] = useState(new Date().toISOString().slice(0, 7));
  const [calcMsg, setCalcMsg] = useState('');
  const [ruleModal, setRuleModal] = useState(false);
  const [rName, setRName] = useState('');
  const [rDesc, setRDesc] = useState('');
  const [rMinPct, setRMinPct] = useState('100');
  const [rMaxPct, setRMaxPct] = useState('');
  const [rMinSales, setRMinSales] = useState('50000');
  const [rPct, setRPct] = useState('5');
  const [rFlat, setRFlat] = useState('5000');
  const [payMonth, setPayMonth] = useState(new Date().toISOString().slice(0, 7));
  const [payslipPreview, setPayslipPreview] = useState<PayrollRecord | null>(null);
  const [loading, setLoading] = useState(true);

  // Employee Modal
  const [empModal, setEmpModal] = useState(false);
  const [editingEmp, setEditingEmp] = useState<Employee | null>(null);
  const [eCode, setECode] = useState('');
  const [eName, setEName] = useState('');
  const [eEmail, setEEmail] = useState('');
  const [ePhone, setEPhone] = useState('');
  const [eDept, setEDept] = useState('');
  const [eDesig, setEDesig] = useState('');
  const [eType, setEType] = useState('full_time');
  const [eContractCo, setEContractCo] = useState('');
  const [eJoin, setEJoin] = useState(new Date().toISOString().slice(0, 10));
  const [eBase, setEBase] = useState('45000');
  const [eHra, setEHra] = useState('15000');
  const [eOther, setEOther] = useState('5000');
  const [eBank, setEBank] = useState('');
  const [ePan, setEPan] = useState('');
  const [eRoleIds, setERoleIds] = useState<number[]>([]);

  // Dept & Designation Modals
  const [deptModal, setDeptModal] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [dCode, setDCode] = useState('');
  const [dName, setDName] = useState('');
  const [dDesc, setDDesc] = useState('');

  const [desigModal, setDesigModal] = useState(false);
  const [editingDesig, setEditingDesig] = useState<Designation | null>(null);
  const [dgName, setDgName] = useState('');
  const [dgDeptId, setDgDeptId] = useState('');
  const [dgDesc, setDgDesc] = useState('');

  // Attendance Modal
  const [attModal, setAttModal] = useState(false);
  const [attEmpId, setAttEmpId] = useState('');
  const [attDate, setAttDate] = useState(new Date().toISOString().slice(0, 10));
  const [attIn, setAttIn] = useState('09:30');
  const [attOut, setAttOut] = useState('18:30');
  const [attStatus, setAttStatus] = useState('present');

  // Leave Modal
  const [leaveModal, setLeaveModal] = useState(false);
  const [lvEmpId, setLvEmpId] = useState('');
  const [lvType, setLvType] = useState('casual');
  const [lvStart, setLvStart] = useState(new Date().toISOString().slice(0, 10));
  const [lvEnd, setLvEnd] = useState(new Date().toISOString().slice(0, 10));
  const [lvDays, setLvDays] = useState('1');
  const [lvReason, setLvReason] = useState('');

  // Incentive Modal (Create & Edit)
  const [incModal, setIncModal] = useState(false);
  const [editingInc, setEditingInc] = useState<IncentiveRecord | null>(null);
  const [incEmpId, setIncEmpId] = useState('');
  const [incTitle, setIncTitle] = useState('');
  const [incCat, setIncCat] = useState('sales_bonus');
  const [incAmt, setIncAmt] = useState('10000');
  const [incMonth, setIncMonth] = useState(new Date().toISOString().slice(0, 7));
  const [incStatus, setIncStatus] = useState('approved');

  // Performance Modal (Create & Edit)
  const [perfModal, setPerfModal] = useState(false);
  const [editingPerf, setEditingPerf] = useState<PerformanceReview | null>(null);
  const [pfEmpId, setPfEmpId] = useState('');
  const [pfPeriod, setPfPeriod] = useState('Q4 2026');
  const [pfReviewer, setPfReviewer] = useState('Arjun Mehta');
  const [pfKpi, setPfKpi] = useState('88');
  const [pfRating, setPfRating] = useState('4');
  const [pfGoals, setPfGoals] = useState('');
  const [pfFeedback, setPfFeedback] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [eRes, dRes, dgRes, rRes, aRes, lRes, iRes, pRes, prRes, ruleRes] = await Promise.all([
        apiFetch<{ employees: Employee[] }>('/api/hr/employees'),
        apiFetch<{ departments: Department[] }>('/api/hr/departments'),
        apiFetch<{ designations: Designation[] }>('/api/hr/designations'),
        apiFetch<{ roles: RoleBadge[] }>('/api/rbac/roles'),
        apiFetch<{ attendance: AttendanceRecord[] }>('/api/hr/attendance'),
        apiFetch<{ leaves: LeaveRecord[] }>('/api/hr/leaves'),
        apiFetch<{ incentives: IncentiveRecord[] }>('/api/hr/incentives'),
        apiFetch<{ reviews: PerformanceReview[] }>('/api/hr/performance'),
        apiFetch<{ payroll: PayrollRecord[] }>('/api/hr/payroll'),
        apiFetch<{ rules: IncentiveRule[] }>('/api/incentive-rules').catch(() => ({ rules: [] })),
      ]);
      setEmployees(eRes.employees);
      setDepartments(dRes.departments);
      setDesignations(dgRes.designations);
      setAllRoles(rRes.roles);
      setAttendance(aRes.attendance);
      setLeaves(lRes.leaves);
      setIncentives(iRes.incentives);
      setReviews(pRes.reviews);
      setPayroll(prRes.payroll);
      setRules(ruleRes.rules);

      if (eRes.employees[0]) {
        const first = String(eRes.employees[0].id);
        setAttEmpId((v) => v || first);
        setLvEmpId((v) => v || first);
        setIncEmpId((v) => v || first);
        setPfEmpId((v) => v || first);
      }
      if (dRes.departments[0]) {
        setEDept((v) => v || dRes.departments[0].name);
        setDgDeptId((v) => v || String(dRes.departments[0].id));
      }
      if (dgRes.designations[0]) {
        setEDesig((v) => v || dgRes.designations[0].name);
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

  const toggleEmpRole = (roleId: number) => {
    setERoleIds((prev) =>
      prev.includes(roleId) ? prev.filter((id) => id !== roleId) : [...prev, roleId]
    );
  };

  const openNewEmp = () => {
    setEditingEmp(null);
    setECode(`EMP-${101 + employees.length}`);
    setEName('');
    setEEmail('');
    setEPhone('');
    setEDept(departments[0]?.name ?? 'Enterprise Sales');
    setEDesig(designations[0]?.name ?? 'Field Sales Executive');
    setEType('full_time');
    setEContractCo('');
    setEJoin(new Date().toISOString().slice(0, 10));
    setEBase('45000');
    setEHra('15000');
    setEOther('5000');
    setEBank('');
    setEPan('');
    setERoleIds([]);
    setEmpModal(true);
  };

  const openEditEmp = (emp: Employee) => {
    setEditingEmp(emp);
    setECode(emp.employeeCode);
    setEName(emp.name);
    setEEmail(emp.email);
    setEPhone(emp.phone);
    setEDept(emp.department);
    setEDesig(emp.designation);
    setEType(emp.employmentType);
    setEContractCo(emp.contractCompany ?? '');
    setEJoin(emp.joinDate);
    setEBase(emp.baseSalary);
    setEHra(emp.hraAllowance);
    setEOther(emp.otherAllowance);
    setEBank(emp.bankAccount ?? '');
    setEPan(emp.panNumber ?? '');
    setERoleIds(emp.roleIds ?? []);
    setEmpModal(true);
  };

  const saveEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      employeeCode: eCode,
      name: eName,
      email: eEmail,
      phone: ePhone,
      department: eDept,
      designation: eDesig,
      employmentType: eType,
      contractCompany: eType === 'contract' ? eContractCo : null,
      joinDate: eJoin,
      baseSalary: Number(eBase),
      hraAllowance: Number(eHra),
      otherAllowance: Number(eOther),
      bankAccount: eBank || null,
      panNumber: ePan || null,
      roleIds: eRoleIds,
    };
    try {
      if (editingEmp) {
        await apiFetch(`/api/hr/employees/${editingEmp.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/api/hr/employees', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setEmpModal(false);
      await loadAll();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to save employee');
    }
  };

  const deleteEmployee = async (emp: Employee) => {
    if (!confirm(`Remove employee ${emp.name}?`)) return;
    await apiFetch(`/api/hr/employees/${emp.id}`, { method: 'DELETE' });
    await loadAll();
  };

  const saveDept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingDept) {
      await apiFetch(`/api/hr/departments/${editingDept.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ code: dCode, name: dName, description: dDesc || null }),
      });
    } else {
      await apiFetch('/api/hr/departments', {
        method: 'POST',
        body: JSON.stringify({ code: dCode, name: dName, description: dDesc || null }),
      });
    }
    setDeptModal(false);
    await loadAll();
  };

  const deleteDept = async (id: number) => {
    if (!confirm('Delete this department?')) return;
    await apiFetch(`/api/hr/departments/${id}`, { method: 'DELETE' });
    await loadAll();
  };

  const saveDesig = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = { name: dgName, departmentId: dgDeptId ? Number(dgDeptId) : null, description: dgDesc || null };
    if (editingDesig) {
      await apiFetch(`/api/hr/designations/${editingDesig.id}`, { method: 'PATCH', body: JSON.stringify(body) });
    } else {
      await apiFetch('/api/hr/designations', { method: 'POST', body: JSON.stringify(body) });
    }
    setDesigModal(false);
    await loadAll();
  };

  const deleteDesig = async (id: number) => {
    if (!confirm('Delete this designation?')) return;
    await apiFetch(`/api/hr/designations/${id}`, { method: 'DELETE' });
    await loadAll();
  };

  const generatePayroll = async () => {
    try {
      const res = await apiFetch<{ generatedCount: number }>('/api/hr/payroll/generate', {
        method: 'POST',
        body: JSON.stringify({ payMonth }),
      });
      alert(`Generated ${res.generatedCount} attendance-adjusted payroll slip(s) for ${payMonth}.`);
      await loadAll();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Payroll generation failed');
    }
  };

  const markPayrollPaid = async (id: number) => {
    await apiFetch(`/api/hr/payroll/${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'paid' }) });
    await loadAll();
  };

  const saveAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/hr/attendance', {
      method: 'POST',
      body: JSON.stringify({
        employeeId: Number(attEmpId),
        attendanceDate: attDate,
        checkIn: attIn,
        checkOut: attOut,
        status: attStatus,
      }),
    });
    setAttModal(false);
    await loadAll();
  };

  const saveLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/hr/leaves', {
      method: 'POST',
      body: JSON.stringify({
        employeeId: Number(lvEmpId),
        leaveType: lvType,
        startDate: lvStart,
        endDate: lvEnd,
        days: Number(lvDays),
        reason: lvReason,
      }),
    });
    setLeaveModal(false);
    setLvReason('');
    await loadAll();
  };

  const updateLeaveStatus = async (id: number, status: 'approved' | 'rejected') => {
    await apiFetch(`/api/hr/leaves/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    await loadAll();
  };

  const openNewIncentive = () => {
    setEditingInc(null);
    setIncTitle('');
    setIncCat('sales_bonus');
    setIncAmt('10000');
    setIncMonth(new Date().toISOString().slice(0, 7));
    setIncStatus('approved');
    setIncModal(true);
  };

  const openEditIncentive = (i: IncentiveRecord) => {
    setEditingInc(i);
    setIncEmpId(String(i.employeeId));
    setIncTitle(i.title);
    setIncCat(i.category);
    setIncAmt(i.amount);
    setIncMonth(i.awardMonth);
    setIncStatus(i.status);
    setIncModal(true);
  };

  const saveIncentive = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      employeeId: Number(incEmpId),
      title: incTitle,
      category: incCat,
      amount: Number(incAmt),
      awardMonth: incMonth,
      status: incStatus,
    };
    if (editingInc) {
      await apiFetch(`/api/hr/incentives/${editingInc.id}`, { method: 'PATCH', body: JSON.stringify(payload) });
    } else {
      await apiFetch('/api/hr/incentives', { method: 'POST', body: JSON.stringify(payload) });
    }
    setIncModal(false);
    await loadAll();
  };

  const deleteIncentive = async (id: number) => {
    if (!confirm('Delete this incentive?')) return;
    await apiFetch(`/api/hr/incentives/${id}`, { method: 'DELETE' });
    await loadAll();
  };

  const openNewPerf = () => {
    setEditingPerf(null);
    setPfPeriod('Q4 2026');
    setPfReviewer('Arjun Mehta');
    setPfKpi('88');
    setPfRating('4');
    setPfGoals('');
    setPfFeedback('');
    setPerfModal(true);
  };

  const openEditPerf = (r: PerformanceReview) => {
    setEditingPerf(r);
    setPfEmpId(String(r.employeeId));
    setPfPeriod(r.reviewPeriod);
    setPfReviewer(r.reviewerName);
    setPfKpi(String(r.kpiScore));
    setPfRating(String(r.rating));
    setPfGoals(r.goalsMet);
    setPfFeedback(r.feedback ?? '');
    setPerfModal(true);
  };

  const savePerformance = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      employeeId: Number(pfEmpId),
      reviewPeriod: pfPeriod,
      reviewerName: pfReviewer,
      kpiScore: Number(pfKpi),
      rating: Number(pfRating),
      goalsMet: pfGoals,
      feedback: pfFeedback || null,
    };
    if (editingPerf) {
      await apiFetch(`/api/hr/performance/${editingPerf.id}`, { method: 'PATCH', body: JSON.stringify(payload) });
    } else {
      await apiFetch('/api/hr/performance', { method: 'POST', body: JSON.stringify(payload) });
    }
    setPerfModal(false);
    await loadAll();
  };

  const deletePerformance = async (id: number) => {
    if (!confirm('Delete this performance review?')) return;
    await apiFetch(`/api/hr/performance/${id}`, { method: 'DELETE' });
    await loadAll();
  };

  const saveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/incentive-rules', {
      method: 'POST',
      body: JSON.stringify({
        name: rName,
        description: rDesc,
        ruleType: 'tiered_slab',
        minTargetPercent: Number(rMinPct),
        maxTargetPercent: rMaxPct ? Number(rMaxPct) : null,
        minSalesAmount: Number(rMinSales),
        incentivePercent: Number(rPct),
        flatBonusAmount: Number(rFlat),
        appliesToRole: 'sales_rep',
        isActive: true,
      }),
    });
    setRuleModal(false);
    setRName('');
    setRDesc('');
    await loadAll();
  };

  const toggleRule = async (rule: IncentiveRule) => {
    await apiFetch(`/api/incentive-rules/${rule.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !rule.isActive }),
    });
    await loadAll();
  };

  const deleteRule = async (id: number) => {
    if (!confirm('Delete this incentive rule?')) return;
    await apiFetch(`/api/incentive-rules/${id}`, { method: 'DELETE' });
    await loadAll();
  };

  const runAutoCalculate = async (saveToHrIncentives: boolean) => {
    setCalcMsg('');
    const res = await apiFetch<{ calculations: AutoCalcRow[]; saved: boolean }>(
      '/api/incentive-rules/auto-calculate',
      {
        method: 'POST',
        body: JSON.stringify({ month: calcMonth, saveToHrIncentives }),
      }
    );
    setAutoCalcs(res.calculations);
    if (saveToHrIncentives) {
      const savedCount = res.calculations.filter((c) => c.savedIncentiveId).length;
      setCalcMsg(`Saved ${savedCount} auto-calculated incentive(s) to HR Payroll & sent WhatsApp notifications.`);
      await loadAll();
    } else {
      setCalcMsg(`Previewed auto-calculation for ${calcMonth}. Click "Apply & Save to Payroll" to credit incentives.`);
    }
  };

  const monthlyCTC = employees.reduce(
    (s, e) => s + Number(e.baseSalary) + Number(e.hraAllowance) + Number(e.otherAllowance),
    0
  );
  const totalIncentives = incentives.reduce((s, i) => s + Number(i.amount), 0);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              HR, Employer &amp; Payroll Management
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Central employee directory (synced with Sales &amp; Support), Departments/Designations, Multi-Role assignment, Attendance-adjusted Payroll, Incentives &amp; KPIs.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={openNewEmp} className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 inline-flex items-center gap-1.5">
              <UserPlus className="w-4 h-4" /> Add Employee
            </button>
            <button type="button" onClick={() => setAttModal(true)} className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5">
              <ClipboardCheck className="w-4 h-4" /> Mark Attendance
            </button>
            <button type="button" onClick={() => setLeaveModal(true)} className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5">
              <CalendarClock className="w-4 h-4" /> Apply Leave
            </button>
            <button type="button" onClick={openNewIncentive} className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-600" /> Award Incentive
            </button>
            <button type="button" onClick={openNewPerf} className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5">
              <Star className="w-4 h-4 text-indigo-600" /> Add Review
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-white border border-slate-200">
            <div className="text-xs font-semibold text-slate-500 uppercase">Total Employees</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{employees.length}</div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200">
            <div className="text-xs font-semibold text-slate-500 uppercase">Monthly Gross Payroll</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{formatINR(monthlyCTC)}</div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200">
            <div className="text-xs font-semibold text-slate-500 uppercase">Pending Leaves</div>
            <div className="text-2xl font-bold text-amber-600 mt-1">
              {leaves.filter((l) => l.status === 'pending').length}
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-white border border-slate-200">
            <div className="text-xs font-semibold text-slate-500 uppercase">Incentives Awarded</div>
            <div className="text-2xl font-bold text-emerald-700 mt-1">{formatINR(totalIncentives)}</div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {(
            [
              { key: 'employees', label: `Employees (${employees.length})` },
              { key: 'org', label: `Depts & Designations (${departments.length}/${designations.length})` },
              { key: 'payroll', label: `Payroll & Payslips (${payroll.length})` },
              { key: 'attendance', label: `Attendance (${attendance.length})` },
              { key: 'leaves', label: `Leaves (${leaves.length})` },
              { key: 'incentives', label: `Incentives (${incentives.length})` },
              { key: 'incentive_rules', label: `Incentive Rule Engine (${rules.length})` },
              { key: 'performance', label: `Performance (${reviews.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                tab === t.key ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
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
            {tab === 'employees' && (
              <ResponsiveTable
                caption="Employee directory"
                headers={['Code & Name', 'Department & Designation', 'Type & Roles', 'Gross Monthly', 'Status', 'Actions']}
              >
                {employees.map((e) => {
                  const gross = Number(e.baseSalary) + Number(e.hraAllowance) + Number(e.otherAllowance);
                  return (
                    <tr key={e.id}>
                      <th>
                        <div>{e.name}</div>
                        <div className="text-[11px] font-normal text-slate-500">{e.employeeCode} • {e.email}</div>
                      </th>
                      <td data-label="Department & Designation">
                        <div className="font-medium text-slate-900">{e.designation}</div>
                        <div className="text-xs text-slate-500">{e.department}</div>
                      </td>
                      <td data-label="Type & Roles">
                        <div className="text-xs font-medium capitalize text-slate-700">
                          {e.employmentType.replace('_', ' ')}
                          {e.contractCompany ? ` (${e.contractCompany})` : ''}
                        </div>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {(e.roles ?? []).map((r) => (
                            <span key={r.id} className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-semibold">
                              {r.name}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td data-label="Gross Monthly" className="font-semibold text-emerald-700">{formatINR(gross)}</td>
                      <td data-label="Status">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium border capitalize ${statusBadgeClass(e.status)}`}>
                          {e.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td data-label="Actions">
                        <div className="flex items-center gap-1.5">
                          <button type="button" onClick={() => openEditEmp(e)} title="Edit Employee" className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100">
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => deleteEmployee(e)} title="Delete Employee" className="p-1.5 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </ResponsiveTable>
            )}

            {tab === 'org' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-semibold text-slate-900">Departments ({departments.length})</h2>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingDept(null);
                        setDCode('');
                        setDName('');
                        setDDesc('');
                        setDeptModal(true);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Department
                    </button>
                  </div>
                  <ResponsiveTable caption="HR departments" headers={['Code', 'Department Name', 'Actions']}>
                    {departments.map((d) => (
                      <tr key={d.id}>
                        <th>{d.code}</th>
                        <td data-label="Department Name">
                          <div className="font-medium text-slate-900">{d.name}</div>
                          <div className="text-xs text-slate-500">{d.description}</div>
                        </td>
                        <td data-label="Actions">
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingDept(d);
                                setDCode(d.code);
                                setDName(d.name);
                                setDDesc(d.description ?? '');
                                setDeptModal(true);
                              }}
                              className="p-1.5 rounded-lg border border-slate-200 text-slate-600"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button type="button" onClick={() => deleteDept(d.id)} className="p-1.5 rounded-lg border border-slate-200 text-rose-600">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </ResponsiveTable>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-semibold text-slate-900">Designations ({designations.length})</h2>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingDesig(null);
                        setDgName('');
                        setDgDeptId(departments[0]?.id ? String(departments[0].id) : '');
                        setDgDesc('');
                        setDesigModal(true);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Designation
                    </button>
                  </div>
                  <ResponsiveTable caption="HR designations" headers={['Designation', 'Department', 'Actions']}>
                    {designations.map((dg) => (
                      <tr key={dg.id}>
                        <th>
                          <div>{dg.name}</div>
                          <div className="text-xs font-normal text-slate-500">{dg.description}</div>
                        </th>
                        <td data-label="Department">{dg.departmentName}</td>
                        <td data-label="Actions">
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingDesig(dg);
                                setDgName(dg.name);
                                setDgDeptId(dg.departmentId ? String(dg.departmentId) : '');
                                setDgDesc(dg.description ?? '');
                                setDesigModal(true);
                              }}
                              className="p-1.5 rounded-lg border border-slate-200 text-slate-600"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button type="button" onClick={() => deleteDesig(dg.id)} className="p-1.5 rounded-lg border border-slate-200 text-rose-600">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </ResponsiveTable>
                </div>
              </div>
            )}

            {tab === 'payroll' && (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <label className="text-xs font-semibold text-slate-700">Pay Month:</label>
                    <input type="month" className="erp-input w-44 py-1.5 min-h-9" value={payMonth} onChange={(e) => setPayMonth(e.target.value)} />
                  </div>
                  <button type="button" onClick={generatePayroll} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 inline-flex items-center gap-1.5">
                    <Banknote className="w-4 h-4" /> Run / Generate Attendance-Adjusted Payroll
                  </button>
                </div>

                <ResponsiveTable
                  caption="Monthly payroll slips"
                  headers={['Payslip #', 'Employee', 'Month (Days)', 'Basic + Allow.', 'Incentives', 'PF/TDS + LOP', 'Net Pay', 'Status', 'Action']}
                >
                  {payroll.map((p) => (
                    <tr key={p.id}>
                      <th>{p.payrollNumber}</th>
                      <td data-label="Employee">
                        <div className="font-medium text-slate-900">{p.employeeName}</div>
                        <div className="text-xs text-slate-500">{p.department}</div>
                      </td>
                      <td data-label="Month (Days)">{p.payMonth} ({p.presentDays}/22d)</td>
                      <td data-label="Basic + Allow.">{formatINR(Number(p.basicSalary) + Number(p.allowances))}</td>
                      <td data-label="Incentives" className="text-indigo-700 font-medium">{formatINR(p.incentivesAmount)}</td>
                      <td data-label="PF/TDS + LOP" className="text-rose-600">-{formatINR(p.deductions)}</td>
                      <td data-label="Net Pay" className="font-bold text-emerald-700">{formatINR(p.netSalary)}</td>
                      <td data-label="Status">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium border capitalize ${statusBadgeClass(p.status)}`}>
                          {p.status}
                        </span>
                      </td>
                      <td data-label="Action">
                        <div className="flex items-center gap-1.5">
                          <button type="button" onClick={() => setPayslipPreview(p)} className="px-2 py-1 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1">
                            <Printer className="w-3.5 h-3.5" /> Slip
                          </button>
                          {p.status !== 'paid' && (
                            <button type="button" onClick={() => markPayrollPaid(p.id)} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700">
                              Mark Paid
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </ResponsiveTable>
              </div>
            )}

            {tab === 'attendance' && (
              <ResponsiveTable
                caption="Daily attendance register"
                headers={['Date', 'Employee', 'Department', 'Check-In', 'Check-Out', 'Status']}
              >
                {attendance.map((a) => (
                  <tr key={a.id}>
                    <th>{a.attendanceDate}</th>
                    <td data-label="Employee" className="font-medium text-slate-900">{a.employeeName}</td>
                    <td data-label="Department">{a.department}</td>
                    <td data-label="Check-In">{a.checkIn}</td>
                    <td data-label="Check-Out">{a.checkOut}</td>
                    <td data-label="Status">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium border capitalize ${statusBadgeClass(a.status)}`}>
                        {a.status.replace('_', ' ')}
                      </span>
                    </td>
                  </tr>
                ))}
              </ResponsiveTable>
            )}

            {tab === 'leaves' && (
              <ResponsiveTable
                caption="Employee leave requests"
                headers={['Leave #', 'Employee', 'Type', 'Dates (Days)', 'Reason', 'Status', 'Action']}
              >
                {leaves.map((l) => (
                  <tr key={l.id}>
                    <th>{l.leaveNumber}</th>
                    <td data-label="Employee" className="font-medium text-slate-900">{l.employeeName}</td>
                    <td data-label="Type" className="capitalize">{l.leaveType}</td>
                    <td data-label="Dates (Days)">{l.startDate} to {l.endDate} ({l.days}d)</td>
                    <td data-label="Reason" className="text-xs">{l.reason}</td>
                    <td data-label="Status">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium border capitalize ${statusBadgeClass(l.status)}`}>
                        {l.status}
                      </span>
                    </td>
                    <td data-label="Action">
                      {l.status === 'pending' ? (
                        <div className="flex gap-1.5">
                          <button type="button" onClick={() => updateLeaveStatus(l.id, 'approved')} className="p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700" title="Approve">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => updateLeaveStatus(l.id, 'rejected')} className="p-1.5 rounded-lg bg-rose-600 text-white hover:bg-rose-700" title="Reject">
                            <XCircle className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </ResponsiveTable>
            )}

            {tab === 'incentives' && (
              <ResponsiveTable
                caption="Employee incentives and bonuses"
                headers={['Employee', 'Bonus Title', 'Category', 'Month', 'Amount', 'Status', 'Actions']}
              >
                {incentives.map((i) => (
                  <tr key={i.id}>
                    <th>{i.employeeName}</th>
                    <td data-label="Bonus Title" className="font-medium text-slate-900">{i.title}</td>
                    <td data-label="Category" className="capitalize text-xs">{i.category.replace('_', ' ')}</td>
                    <td data-label="Month">{i.awardMonth}</td>
                    <td data-label="Amount" className="font-semibold text-emerald-700">{formatINR(i.amount)}</td>
                    <td data-label="Status">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium border capitalize ${statusBadgeClass(i.status)}`}>
                        {i.status}
                      </span>
                    </td>
                    <td data-label="Actions">
                      <div className="flex gap-1.5">
                        <button type="button" onClick={() => openEditIncentive(i)} className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100">
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => deleteIncentive(i.id)} className="p-1.5 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </ResponsiveTable>
            )}

            {tab === 'incentive_rules' && (
              <div className="space-y-6">
                <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">Admin Incentive Auto-Calculation Rule Engine</h2>
                      <p className="text-xs text-slate-500">Define target achievement slabs (% of monthly sales target) to auto-calculate incentives &amp; send WhatsApp payouts.</p>
                    </div>
                    <button type="button" onClick={() => setRuleModal(true)} className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 inline-flex items-center gap-1.5">
                      <Plus className="w-4 h-4" /> Add Incentive Rule
                    </button>
                  </div>

                  <ResponsiveTable
                    caption="Admin incentive rules"
                    headers={['Rule Name', 'Target Slab %', 'Min Sales', 'Bonus Formula', 'Status', 'Actions']}
                  >
                    {rules.map((r) => (
                      <tr key={r.id}>
                        <th>
                          <div>{r.name}</div>
                          <div className="text-[11px] font-normal text-slate-500">{r.description}</div>
                        </th>
                        <td data-label="Target Slab %">{r.minTargetPercent}% – {r.maxTargetPercent ? `${r.maxTargetPercent}%` : '∞'}</td>
                        <td data-label="Min Sales">{formatINR(r.minSalesAmount)}</td>
                        <td data-label="Bonus Formula" className="font-semibold text-indigo-700">{r.incentivePercent}% + {formatINR(r.flatBonusAmount)}</td>
                        <td data-label="Status">
                          <button type="button" onClick={() => toggleRule(r)} className={`px-2 py-0.5 rounded-full text-xs font-semibold ${r.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                            {r.isActive ? 'Active' : 'Paused'}
                          </button>
                        </td>
                        <td data-label="Actions">
                          <button type="button" onClick={() => deleteRule(r.id)} className="p-1.5 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </ResponsiveTable>
                </div>

                <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <label className="text-xs font-semibold text-slate-700">Target Month:</label>
                      <input type="month" value={calcMonth} onChange={(e) => setCalcMonth(e.target.value)} className="erp-input w-44 py-1.5 min-h-9" />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => runAutoCalculate(false)} className="px-3.5 py-2 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100">
                        Preview Auto-Calculation
                      </button>
                      <button type="button" onClick={() => runAutoCalculate(true)} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700">
                        Apply &amp; Save to Payroll (+ WhatsApp)
                      </button>
                    </div>
                  </div>

                  {calcMsg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">{calcMsg}</div>}

                  {autoCalcs.length > 0 && (
                    <ResponsiveTable
                      caption="Auto-calculated sales incentives"
                      headers={['Sales Rep', 'Monthly Target', 'Achieved Sales', 'Achievement %', 'Matched Rule', 'Calculated Incentive']}
                    >
                      {autoCalcs.map((c) => (
                        <tr key={c.salesPersonId}>
                          <th>{c.name} <span className="text-[11px] font-normal text-slate-400">({c.employeeCode})</span></th>
                          <td data-label="Monthly Target">{formatINR(c.monthlyTarget)}</td>
                          <td data-label="Achieved Sales">{formatINR(c.achievedSales)}</td>
                          <td data-label="Achievement %" className={`font-bold ${c.achievementPct >= 100 ? 'text-emerald-700' : 'text-amber-600'}`}>{c.achievementPct}%</td>
                          <td data-label="Matched Rule" className="text-xs">{c.matchedRuleName}</td>
                          <td data-label="Calculated Incentive" className="font-bold text-indigo-700">{formatINR(c.calculatedAmount)}</td>
                        </tr>
                      ))}
                    </ResponsiveTable>
                  )}
                </div>
              </div>
            )}

            {tab === 'performance' && (
              <ResponsiveTable
                caption="Performance reviews and KPIs"
                headers={['Employee', 'Period', 'Reviewer', 'KPI Score', 'Rating', 'Goals & Feedback', 'Actions']}
              >
                {reviews.map((r) => (
                  <tr key={r.id}>
                    <th>
                      <div>{r.employeeName}</div>
                      <div className="text-[11px] font-normal text-slate-500">{r.designation}</div>
                    </th>
                    <td data-label="Period">{r.reviewPeriod}</td>
                    <td data-label="Reviewer">{r.reviewerName}</td>
                    <td data-label="KPI Score" className="font-bold text-indigo-700">{r.kpiScore}%</td>
                    <td data-label="Rating" className="font-semibold text-amber-600">{r.rating} / 5 ★</td>
                    <td data-label="Goals & Feedback" className="text-xs">
                      <div className="font-medium text-slate-800">{r.goalsMet}</div>
                      {r.feedback && <div className="text-slate-500">{r.feedback}</div>}
                    </td>
                    <td data-label="Actions">
                      <div className="flex gap-1.5">
                        <button type="button" onClick={() => openEditPerf(r)} className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100">
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => deletePerformance(r.id)} className="p-1.5 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </ResponsiveTable>
            )}
          </>
        )}
      </div>

      {/* Add / Edit Employee Modal */}
      <ModalDialog
        open={empModal}
        onClose={() => setEmpModal(false)}
        title={editingEmp ? `Edit Employee — ${editingEmp.name}` : 'Add New Employee'}
      >
        <form onSubmit={saveEmployee} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Employee Code *</label>
              <input className="erp-input" required value={eCode} onChange={(e) => setECode(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
              <input className="erp-input" required value={eName} onChange={(e) => setEName(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
              <input className="erp-input" type="email" required value={eEmail} onChange={(e) => setEEmail(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone *</label>
              <input className="erp-input" required value={ePhone} onChange={(e) => setEPhone(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Department *</label>
              <select className="erp-input" required value={eDept} onChange={(e) => setEDept(e.target.value)}>
                {departments.map((d) => (
                  <option key={d.id} value={d.name}>{d.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Designation *</label>
              <select className="erp-input" required value={eDesig} onChange={(e) => setEDesig(e.target.value)}>
                {designations.map((dg) => (
                  <option key={dg.id} value={dg.name}>{dg.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Employment Type</label>
              <select className="erp-input" value={eType} onChange={(e) => setEType(e.target.value)}>
                <option value="full_time">Full Time</option>
                <option value="part_time">Part Time</option>
                <option value="contract">Contract</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Join Date *</label>
              <input className="erp-input" type="date" required value={eJoin} onChange={(e) => setEJoin(e.target.value)} />
            </div>
            {eType === 'contract' && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Contract Company Name *</label>
                <input
                  className="erp-input"
                  required
                  placeholder="e.g. TeamLease Services / Randstad India"
                  value={eContractCo}
                  onChange={(e) => setEContractCo(e.target.value)}
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Base Salary (INR) *</label>
              <input className="erp-input" type="number" min="0" required value={eBase} onChange={(e) => setEBase(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">HRA Allowance (INR)</label>
              <input className="erp-input" type="number" min="0" value={eHra} onChange={(e) => setEHra(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Other Allowance (INR)</label>
              <input className="erp-input" type="number" min="0" value={eOther} onChange={(e) => setEOther(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Bank Account</label>
              <input className="erp-input" placeholder="HDFC-XXXX-1234" value={eBank} onChange={(e) => setEBank(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">PAN Number</label>
            <input className="erp-input" placeholder="ABCDE1234F" value={ePan} onChange={(e) => setEPan(e.target.value)} />
          </div>

          <fieldset className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <legend className="text-xs font-semibold text-slate-700 px-1">
              Assign Organization Roles (Multi-select)
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
              {allRoles.map((r) => (
                <label key={r.id} className="flex items-start gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={eRoleIds.includes(r.id)}
                    onChange={() => toggleEmpRole(r.id)}
                    className="accent-indigo-600 mt-0.5"
                  />
                  <span>
                    <strong className="text-slate-800">{r.name}</strong>
                    {r.description && <span className="block text-[11px] text-slate-500">{r.description}</span>}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setEmpModal(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Save Employee</button>
          </div>
        </form>
      </ModalDialog>

      {/* Department Modal */}
      <ModalDialog open={deptModal} onClose={() => setDeptModal(false)} title={editingDept ? 'Edit Department' : 'Add Department'}>
        <form onSubmit={saveDept} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Code *</label>
              <input className="erp-input" required placeholder="MKT" value={dCode} onChange={(e) => setDCode(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Name *</label>
              <input className="erp-input" required placeholder="Marketing" value={dName} onChange={(e) => setDName(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
            <input className="erp-input" value={dDesc} onChange={(e) => setDDesc(e.target.value)} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setDeptModal(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Save Department</button>
          </div>
        </form>
      </ModalDialog>

      {/* Designation Modal */}
      <ModalDialog open={desigModal} onClose={() => setDesigModal(false)} title={editingDesig ? 'Edit Designation' : 'Add Designation'}>
        <form onSubmit={saveDesig} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Designation Name *</label>
              <input className="erp-input" required placeholder="Senior Sales Executive" value={dgName} onChange={(e) => setDgName(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
              <select className="erp-input" value={dgDeptId} onChange={(e) => setDgDeptId(e.target.value)}>
                {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
            <input className="erp-input" value={dgDesc} onChange={(e) => setDgDesc(e.target.value)} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setDesigModal(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Save Designation</button>
          </div>
        </form>
      </ModalDialog>

      {/* Mark Attendance Modal */}
      <ModalDialog open={attModal} onClose={() => setAttModal(false)} title="Mark Employee Attendance">
        <form onSubmit={saveAttendance} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Employee</label>
              <select className="erp-input" value={attEmpId} onChange={(e) => setAttEmpId(e.target.value)}>
                {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Date</label>
              <input className="erp-input" type="date" required value={attDate} onChange={(e) => setAttDate(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Check-In</label>
              <input className="erp-input" type="time" value={attIn} onChange={(e) => setAttIn(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Check-Out</label>
              <input className="erp-input" type="time" value={attOut} onChange={(e) => setAttOut(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
            <select className="erp-input" value={attStatus} onChange={(e) => setAttStatus(e.target.value)}>
              <option value="present">Present</option>
              <option value="wfh">Work From Home</option>
              <option value="half_day">Half Day (0.5d LOP in Payroll)</option>
              <option value="leave">On Leave</option>
              <option value="absent">Absent (1d LOP in Payroll)</option>
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setAttModal(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Save Attendance</button>
          </div>
        </form>
      </ModalDialog>

      {/* Apply Leave Modal */}
      <ModalDialog open={leaveModal} onClose={() => setLeaveModal(false)} title="Apply for Leave">
        <form onSubmit={saveLeave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Employee</label>
              <select className="erp-input" value={lvEmpId} onChange={(e) => setLvEmpId(e.target.value)}>
                {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Leave Type</label>
              <select className="erp-input" value={lvType} onChange={(e) => setLvType(e.target.value)}>
                <option value="casual">Casual Leave</option>
                <option value="sick">Sick Leave</option>
                <option value="earned">Earned Leave</option>
                <option value="unpaid">Unpaid Leave</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Start Date</label>
              <input className="erp-input" type="date" required value={lvStart} onChange={(e) => setLvStart(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">End Date</label>
              <input className="erp-input" type="date" required value={lvEnd} onChange={(e) => setLvEnd(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Days</label>
            <input className="erp-input" type="number" min="1" required value={lvDays} onChange={(e) => setLvDays(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Reason *</label>
            <input className="erp-input" required value={lvReason} onChange={(e) => setLvReason(e.target.value)} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setLeaveModal(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Submit Leave</button>
          </div>
        </form>
      </ModalDialog>

      {/* Incentive Modal (Create & Edit) */}
      <ModalDialog open={incModal} onClose={() => setIncModal(false)} title={editingInc ? 'Edit Incentive' : 'Award Employee Incentive / Bonus'}>
        <form onSubmit={saveIncentive} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Employee</label>
              <select className="erp-input" value={incEmpId} onChange={(e) => setIncEmpId(e.target.value)}>
                {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select className="erp-input" value={incCat} onChange={(e) => setIncCat(e.target.value)}>
                <option value="sales_bonus">Sales Bonus</option>
                <option value="performance_bonus">Performance Bonus</option>
                <option value="festival_bonus">Festival Bonus</option>
                <option value="referral">Referral Bonus</option>
                <option value="overtime">Overtime</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Amount (INR) *</label>
              <input className="erp-input" type="number" min="1" required value={incAmt} onChange={(e) => setIncAmt(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Award Month *</label>
              <input className="erp-input" type="month" required value={incMonth} onChange={(e) => setIncMonth(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select className="erp-input" value={incStatus} onChange={(e) => setIncStatus(e.target.value)}>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="paid">Paid</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Bonus Title *</label>
            <input className="erp-input" required placeholder="e.g. Monthly Sales Target Achiever" value={incTitle} onChange={(e) => setIncTitle(e.target.value)} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setIncModal(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Save Incentive</button>
          </div>
        </form>
      </ModalDialog>

      {/* Performance Review Modal (Create & Edit) */}
      <ModalDialog open={perfModal} onClose={() => setPerfModal(false)} title={editingPerf ? 'Edit Performance Review' : 'Add Performance & KPI Review'}>
        <form onSubmit={savePerformance} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Employee</label>
              <select className="erp-input" value={pfEmpId} onChange={(e) => setPfEmpId(e.target.value)}>
                {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Review Period *</label>
              <input className="erp-input" required value={pfPeriod} onChange={(e) => setPfPeriod(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Reviewer Name *</label>
              <input className="erp-input" required value={pfReviewer} onChange={(e) => setPfReviewer(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">KPI Score (0–100)</label>
              <input className="erp-input" type="number" min="0" max="100" required value={pfKpi} onChange={(e) => setPfKpi(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Rating (1–5)</label>
              <input className="erp-input" type="number" min="1" max="5" required value={pfRating} onChange={(e) => setPfRating(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Goals Met *</label>
            <input className="erp-input" required value={pfGoals} onChange={(e) => setPfGoals(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Manager Feedback</label>
            <textarea className="erp-input" rows={2} value={pfFeedback} onChange={(e) => setPfFeedback(e.target.value)} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setPerfModal(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Save Review</button>
          </div>
        </form>
      </ModalDialog>

      {/* Printable Payslip Modal */}
      <ModalDialog
        open={Boolean(payslipPreview)}
        onClose={() => setPayslipPreview(null)}
        title={payslipPreview ? `Payslip ${payslipPreview.payrollNumber}` : ''}
        subtitle={payslipPreview ? `Pay Month: ${payslipPreview.payMonth}` : ''}
      >
        {payslipPreview && (
          <div className="space-y-4 text-sm">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex justify-between">
              <div>
                <div className="font-bold text-slate-900">{payslipPreview.employeeName}</div>
                <div className="text-xs text-slate-500">{payslipPreview.employeeCode} • {payslipPreview.department}</div>
              </div>
              <div className="text-right text-xs text-slate-600">
                <div>Bank: {payslipPreview.bankAccount}</div>
                <div>Payable Days: {payslipPreview.presentDays} / 22</div>
              </div>
            </div>
            <div className="space-y-2 border-t border-slate-200 pt-3">
              <div className="flex justify-between"><span>Basic Salary</span><span>{formatINR(payslipPreview.basicSalary)}</span></div>
              <div className="flex justify-between"><span>HRA &amp; Allowances</span><span>{formatINR(payslipPreview.allowances)}</span></div>
              <div className="flex justify-between text-indigo-700"><span>Incentives &amp; Bonuses</span><span>+{formatINR(payslipPreview.incentivesAmount)}</span></div>
              <div className="flex justify-between text-rose-600"><span>PF / TDS &amp; Attendance LOP Deductions</span><span>-{formatINR(payslipPreview.deductions)}</span></div>
              <div className="flex justify-between text-base font-bold pt-2 border-t border-slate-200">
                <span>Net Salary Payable</span>
                <span className="text-emerald-700">{formatINR(payslipPreview.netSalary)}</span>
              </div>
            </div>
            <div className="no-print flex justify-end pt-2">
              <button type="button" onClick={() => window.print()} className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold inline-flex items-center gap-1.5">
                <Printer className="w-3.5 h-3.5" /> Print Payslip
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
      {/* Add Incentive Rule Modal */}
      <ModalDialog open={ruleModal} onClose={() => setRuleModal(false)} title="Create Admin Incentive Rule">
        <form onSubmit={saveRule} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Rule Name *</label>
            <input className="erp-input" required value={rName} onChange={(e) => setRName(e.target.value)} placeholder="e.g. Q4 Super Achiever 110%+" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description *</label>
            <input className="erp-input" required value={rDesc} onChange={(e) => setRDesc(e.target.value)} placeholder="Rule criteria & payout description" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-xs font-semibold text-slate-700 mb-1">Min Target % *</label><input type="number" step="0.01" className="erp-input" required value={rMinPct} onChange={(e) => setRMinPct(e.target.value)} /></div>
            <div><label className="block text-xs font-semibold text-slate-700 mb-1">Max Target % (blank = ∞)</label><input type="number" step="0.01" className="erp-input" value={rMaxPct} onChange={(e) => setRMaxPct(e.target.value)} /></div>
            <div><label className="block text-xs font-semibold text-slate-700 mb-1">Min Sales (INR)</label><input type="number" className="erp-input" value={rMinSales} onChange={(e) => setRMinSales(e.target.value)} /></div>
            <div><label className="block text-xs font-semibold text-slate-700 mb-1">Commission %</label><input type="number" step="0.1" className="erp-input" value={rPct} onChange={(e) => setRPct(e.target.value)} /></div>
            <div className="col-span-2"><label className="block text-xs font-semibold text-slate-700 mb-1">Flat Bonus (INR)</label><input type="number" className="erp-input" value={rFlat} onChange={(e) => setRFlat(e.target.value)} /></div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setRuleModal(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Save Rule</button>
          </div>
        </form>
      </ModalDialog>
    </AppShell>
  );
}
