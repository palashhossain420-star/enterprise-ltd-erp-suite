import {
  ArrowLeft,
  BookOpen,
  Briefcase,
  Calendar,
  CreditCard,
  Download,
  Edit3,
  Mail,
  MapPin,
  Phone,
  Plus,
  Printer,
  Shield,
  User,
  Users,
  Wallet,
} from 'lucide-react';
import React, { useMemo, useRef, useState } from 'react';
import { Modal } from '../../components/Modal';
import { useErp } from '../../store/ErpContext';
import { formatBdt } from '../../utils/currency';
import { exportRowsToCsv } from '../../utils/csvExport';

export interface EmployeeDetailRecord {
  id: string;
  code: string;
  barcodeUid: string;
  companyCode: string;
  name: string;
  designation: string;
  department: string;
  section: string;
  grade: string;
  joinDate: string;
  bloodGroup: string;
  phone: string;
  basicBdt: number;
  grossBdt: number;
  status: 'ACTIVE' | 'ON_LEAVE' | 'SUSPENDED';
  // Extended Employee Details fields
  email?: string;
  nidPassport?: string;
  gender?: string;
  dateOfBirth?: string;
  linkedUser?: string;
  floor?: string;
  line?: string;
  skills?: string;
  warehouse?: string;
  assignedShift?: string;
  employeeType?: string;
  biometricDeviceId?: string;
  streetAddress?: string;
  location?: string;
  emergencyContactName?: string;
  emergencyRelation?: string;
  emergencyPhone?: string;
  nomineeName?: string;
  nomineePhone?: string;
  nomineeAddress?: string;
  salaryPayableAccount?: string;
  advanceAccount?: string;
  createdAt?: string;
  updatedAt?: string;
  casualLeaveUsed?: number;
  casualLeaveTotal?: number;
  sickLeaveUsed?: number;
  sickLeaveTotal?: number;
  finesMonthly?: number;
  finesTotal?: number;
  advanceDueBdt?: number;
  dailyStatus?: string;
  paymentType?: 'CASH' | 'BANK' | 'MFS';
  bankAccountNumber?: string;
  walletNumber?: string;
  division?: string;
  district?: string;
  upazilaThana?: string;
  postOffice?: string;
  unionWard?: string;
  village?: string;
}

interface EmployeeLedgerEntry {
  id: string;
  date: string;
  refNo: string;
  entryType: 'SALARY_ACCRUAL' | 'SALARY_DISBURSEMENT' | 'ADVANCE_ISSUED' | 'ADVANCE_RECOVERY' | 'BONUS' | 'FINE';
  description: string;
  debitBdt: number;
  creditBdt: number;
  channel: string;
}

interface PayrollHistoryRow {
  id: string;
  month: string;
  policyLabel: string;
  grossBdt: number;
  otHours: number;
  otPayBdt: number;
  attendanceBonusBdt: number;
  deductionsBdt: number;
  netPaidBdt: number;
  channel: string;
  paidDate: string;
  status: 'POSTED' | 'APPROVED';
}

interface EmployeeDetailsViewProps {
  employee: EmployeeDetailRecord;
  onBack: () => void;
  onUpdateEmployee: (updated: EmployeeDetailRecord) => void;
}

export const EmployeeDetailsView: React.FC<EmployeeDetailsViewProps> = ({
  employee,
  onBack,
  onUpdateEmployee,
}) => {
  const { activeCompany, activeRole, showToast } = useErp();
  const ledgerRef = useRef<HTMLDivElement | null>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [idCardOpen, setIdCardOpen] = useState(false);
  const [ledgerModalOpen, setLedgerModalOpen] = useState(false);

  // Edit form state
  const [formState, setFormState] = useState<EmployeeDetailRecord>(employee);

  // New ledger entry form state
  const [ledgerEntryType, setLedgerEntryType] = useState<'ADVANCE_ISSUED' | 'ADVANCE_RECOVERY' | 'BONUS' | 'FINE'>('ADVANCE_ISSUED');
  const [ledgerAmount, setLedgerAmount] = useState<number>(2000);
  const [ledgerNote, setLedgerNote] = useState<string>('');

  const paymentChannelLabel = useMemo(() => {
    if (employee.paymentType === 'BANK') {
      return employee.bankAccountNumber ? `Bank (${employee.bankAccountNumber})` : 'Bank Transfer';
    }
    if (employee.paymentType === 'MFS') {
      return employee.walletNumber ? `MFS (${employee.walletNumber})` : 'Mobile Banking (MFS)';
    }
    return 'Cash Counter';
  }, [employee.paymentType, employee.bankAccountNumber, employee.walletNumber]);

  const [customLedgerEntries, setCustomLedgerEntries] = useState<EmployeeLedgerEntry[]>([]);

  const baseLedgerEntries = useMemo<EmployeeLedgerEntry[]>(() => {
    const gross = Math.max(0, employee.grossBdt || 0);
    const codeDigits = employee.code.replace(/\D/g, '').slice(-4) || '1001';
    const entries: EmployeeLedgerEntry[] = [
      {
        id: `${employee.id}-led-1`,
        date: '2026-03-31',
        refNo: `PAY-2026-03-${codeDigits}`,
        entryType: 'SALARY_ACCRUAL',
        description: 'Monthly Salary Accrual (March 2026 · BD RMG 2023)',
        debitBdt: 0,
        creditBdt: gross,
        channel: 'GL Salary Payable',
      },
      {
        id: `${employee.id}-led-2`,
        date: '2026-04-05',
        refNo: `DISB-2026-04-${codeDigits}`,
        entryType: 'SALARY_DISBURSEMENT',
        description: `March 2026 Salary Disbursement via ${paymentChannelLabel}`,
        debitBdt: gross,
        creditBdt: 0,
        channel: paymentChannelLabel,
      },
    ];
    if ((employee.advanceDueBdt ?? 0) > 0) {
      entries.push({
        id: `${employee.id}-led-adv`,
        date: '2026-04-12',
        refNo: `ADV-2026-04-${codeDigits}`,
        entryType: 'ADVANCE_ISSUED',
        description: 'Approved Staff Salary Advance',
        debitBdt: employee.advanceDueBdt ?? 0,
        creditBdt: 0,
        channel: paymentChannelLabel,
      });
    }
    return entries;
  }, [employee.id, employee.code, employee.grossBdt, employee.advanceDueBdt, paymentChannelLabel]);

  const ledgerRows = useMemo(() => {
    const combined = [...baseLedgerEntries, ...customLedgerEntries];
    let running = 0;
    return combined.map((entry) => {
      running = Number((running + entry.creditBdt - entry.debitBdt).toFixed(2));
      return { ...entry, runningBalanceBdt: running };
    });
  }, [baseLedgerEntries, customLedgerEntries]);

  const payrollHistory = useMemo<PayrollHistoryRow[]>(() => {
    const gross = Math.max(0, employee.grossBdt || 0);
    const basic = Math.max(0, employee.basicBdt || Math.round(gross * 0.55));
    const otRate = Number(((basic / 208) * 2).toFixed(2));
    const months = [
      { month: '2026-03', paidDate: '2026-04-05', otHours: 14, bonus: 1000, ded: 0, status: 'POSTED' as const },
      { month: '2026-02', paidDate: '2026-03-05', otHours: 10, bonus: 1000, ded: 0, status: 'POSTED' as const },
      { month: '2026-01', paidDate: '2026-02-05', otHours: 18, bonus: 1000, ded: 250, status: 'POSTED' as const },
      { month: '2025-12', paidDate: '2026-01-05', otHours: 12, bonus: 1000, ded: 0, status: 'POSTED' as const },
    ];
    return months.map((m, idx) => {
      const otPay = Number((m.otHours * otRate).toFixed(2));
      const net = Number((gross + otPay + m.bonus - m.ded).toFixed(2));
      return {
        id: `${employee.id}-pay-${idx}`,
        month: m.month,
        policyLabel: 'BD RMG 2023',
        grossBdt: gross,
        otHours: m.otHours,
        otPayBdt: otPay,
        attendanceBonusBdt: m.bonus,
        deductionsBdt: m.ded,
        netPaidBdt: net,
        channel: paymentChannelLabel,
        paidDate: m.paidDate,
        status: m.status,
      };
    });
  }, [employee.id, employee.grossBdt, employee.basicBdt, paymentChannelLabel]);

  const openEditModal = () => {
    setFormState({ ...employee });
    setEditOpen(true);
  };

  // Salary structure breakdown derived from employee.grossBdt (Default policy: 55% / 25% / 5% / 5% / 10%)
  const salaryBreakdown = useMemo(() => {
    const gross = Math.max(0, employee.grossBdt || 0);
    const basic = Math.round(gross * 0.55 * 100) / 100;
    const houseRent = Math.round(gross * 0.25 * 100) / 100;
    const medical = Math.round(gross * 0.05 * 100) / 100;
    const transport = Math.round(gross * 0.05 * 100) / 100;
    const food = Math.round((gross - basic - houseRent - medical - transport) * 100) / 100;

    return [
      { label: 'Basic Salary', pct: '55%', amount: basic },
      { label: 'House Rent', pct: '25%', amount: houseRent },
      { label: 'Medical Allowance', pct: '5%', amount: medical },
      { label: 'Transport Allowance', pct: '5%', amount: transport },
      { label: 'Food Allowance', pct: '10%', amount: food },
    ];
  }, [employee.grossBdt]);

  const handleExportAttendance = () => {
    exportRowsToCsv(
      `attendance_${employee.code.toLowerCase()}`,
      [employee],
      [
        { header: 'Employee Code', accessor: (r) => r.code },
        { header: 'Full Name', accessor: (r) => r.name },
        { header: 'Department', accessor: (r) => r.department },
        { header: 'Shift', accessor: (r) => r.assignedShift || 'Day Shift (09:00 - 18:00)' },
        { header: 'Biometric ID', accessor: (r) => r.biometricDeviceId || '1209' },
        {
          header: 'Casual Leave',
          accessor: (r) => `${r.casualLeaveTotal ?? 10} / ${r.casualLeaveTotal ?? 10}`,
        },
        {
          header: 'Sick Leave',
          accessor: (r) => `${r.sickLeaveTotal ?? 14} / ${r.sickLeaveTotal ?? 14}`,
        },
        { header: 'Daily Status', accessor: (r) => r.dailyStatus || 'No Data' },
      ]
    );
    showToast(`Exported attendance log for ${employee.name} (${employee.code}).`, 'success');
  };

  const handleExportLedger = () => {
    exportRowsToCsv(
      `ledger_${employee.code.toLowerCase()}`,
      ledgerRows,
      [
        { header: 'Date', accessor: (r) => r.date },
        { header: 'Reference', accessor: (r) => r.refNo },
        { header: 'Type', accessor: (r) => r.entryType },
        { header: 'Description', accessor: (r) => r.description },
        { header: 'Channel', accessor: (r) => r.channel },
        { header: 'Debit (BDT)', accessor: (r) => r.debitBdt.toFixed(2) },
        { header: 'Credit (BDT)', accessor: (r) => r.creditBdt.toFixed(2) },
        { header: 'Running Balance (BDT)', accessor: (r) => r.runningBalanceBdt.toFixed(2) },
      ]
    );
    showToast(`Exported employee ledger for ${employee.name} (${employee.code}).`, 'success');
  };

  const handleExportPayrollHistory = () => {
    exportRowsToCsv(
      `payroll_history_${employee.code.toLowerCase()}`,
      payrollHistory,
      [
        { header: 'Month', accessor: (r) => r.month },
        { header: 'Policy', accessor: (r) => r.policyLabel },
        { header: 'Gross (BDT)', accessor: (r) => r.grossBdt.toFixed(2) },
        { header: 'OT Hours', accessor: (r) => r.otHours },
        { header: 'OT Pay (BDT)', accessor: (r) => r.otPayBdt.toFixed(2) },
        { header: 'Attendance Bonus (BDT)', accessor: (r) => r.attendanceBonusBdt.toFixed(2) },
        { header: 'Deductions (BDT)', accessor: (r) => r.deductionsBdt.toFixed(2) },
        { header: 'Net Paid (BDT)', accessor: (r) => r.netPaidBdt.toFixed(2) },
        { header: 'Channel', accessor: (r) => r.channel },
        { header: 'Paid Date', accessor: (r) => r.paidDate },
        { header: 'Status', accessor: (r) => r.status },
      ]
    );
    showToast(`Exported payroll history for ${employee.name} (${employee.code}).`, 'success');
  };

  const handleAddLedgerEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeRole.code === 'AUDITOR') {
      showToast('RBAC Guard: Auditor role is read-only.', 'error');
      return;
    }
    if (!Number.isFinite(ledgerAmount) || ledgerAmount <= 0) {
      showToast('Please enter a valid positive BDT amount.', 'error');
      return;
    }

    const isCredit = ledgerEntryType === 'BONUS' || ledgerEntryType === 'ADVANCE_RECOVERY';
    const refPrefix =
      ledgerEntryType === 'ADVANCE_ISSUED'
        ? 'ADV'
        : ledgerEntryType === 'ADVANCE_RECOVERY'
          ? 'REC'
          : ledgerEntryType === 'BONUS'
            ? 'BON'
            : 'FIN';

    const newEntry: EmployeeLedgerEntry = {
      id: `led-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      refNo: `${refPrefix}-2026-${String(ledgerRows.length + 1).padStart(3, '0')}`,
      entryType: ledgerEntryType,
      description:
        ledgerNote.trim() ||
        (ledgerEntryType === 'ADVANCE_ISSUED'
          ? 'Staff Salary Advance Disbursed'
          : ledgerEntryType === 'ADVANCE_RECOVERY'
            ? 'Advance Installment Recovered'
            : ledgerEntryType === 'BONUS'
              ? 'Performance / Attendance Bonus'
              : 'Disciplinary Fine / Deduction'),
      debitBdt: isCredit ? 0 : ledgerAmount,
      creditBdt: isCredit ? ledgerAmount : 0,
      channel: paymentChannelLabel,
    };

    setCustomLedgerEntries((prev) => [...prev, newEntry]);
    if (ledgerEntryType === 'ADVANCE_ISSUED') {
      onUpdateEmployee({
        ...employee,
        advanceDueBdt: (employee.advanceDueBdt ?? 0) + ledgerAmount,
      });
    } else if (ledgerEntryType === 'ADVANCE_RECOVERY') {
      onUpdateEmployee({
        ...employee,
        advanceDueBdt: Math.max(0, (employee.advanceDueBdt ?? 0) - ledgerAmount),
      });
    } else if (ledgerEntryType === 'FINE') {
      onUpdateEmployee({
        ...employee,
        finesMonthly: (employee.finesMonthly ?? 0) + 1,
        finesTotal: (employee.finesTotal ?? 0) + 1,
      });
    }

    setLedgerNote('');
    setLedgerAmount(2000);
    setLedgerModalOpen(false);
    showToast(`Posted ${newEntry.refNo} (${formatBdt(ledgerAmount)}) to employee ledger.`, 'success');
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeRole.code === 'AUDITOR') {
      showToast('RBAC Guard: Auditor role is read-only.', 'error');
      return;
    }
    const geoParts = [
      formState.village,
      formState.unionWard,
      formState.postOffice,
      formState.upazilaThana,
      formState.district,
      formState.division,
    ].filter(Boolean);

    const updated: EmployeeDetailRecord = {
      ...formState,
      location: geoParts.length > 0 ? geoParts.join(', ') : formState.location,
      bankAccountNumber: formState.paymentType === 'BANK' ? formState.bankAccountNumber : undefined,
      walletNumber: formState.paymentType === 'MFS' ? formState.walletNumber : undefined,
      basicBdt: Math.round((formState.grossBdt || 0) * 0.55),
      updatedAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      }),
    };
    onUpdateEmployee(updated);
    setEditOpen(false);
    showToast(`Updated profile for ${updated.name} (${updated.code}).`, 'success');
  };

  const initials = employee.name
    .split(' ')
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const payableAccount =
    employee.salaryPayableAccount || `SP-2026-${employee.code.replace(/\D/g, '').slice(-4) || '0205'} · Salary Payable - ${employee.name}`;

  const createdLabel = employee.createdAt || 'Dec 22, 2025';
  const updatedLabel = employee.updatedAt || 'Dec 23, 2025';

  return (
    <div className="space-y-4">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-white/80 hover:text-[#1d1d1f]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Employees
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              ledgerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              showToast(`Viewing Employee Ledger for ${employee.name}`, 'info');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <BookOpen className="h-3.5 w-3.5 text-slate-500" />
            Employee Ledger
          </button>
          <button
            type="button"
            onClick={() => setIdCardOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5 text-slate-500" />
            Print ID Card
          </button>
          <button
            type="button"
            onClick={handleExportAttendance}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            Export Attendance
          </button>
          <button
            type="button"
            onClick={openEditModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1d1d1f] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Edit Employee
          </button>
        </div>
      </div>

      {/* Main Employee Details Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-xl sm:p-6">
        <div className="mb-6">
          <h2 className="text-base font-bold text-[#1d1d1f]">Employee Details</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            View complete information about this employee
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT MAIN INFORMATION SECTIONS (9 cols on desktop) */}
          <div className="space-y-7 lg:col-span-9">
            {/* 1. Personal Information */}
            <section>
              <div className="flex items-center gap-2 border-b border-slate-200/80 pb-2 text-xs font-bold text-[#1d1d1f]">
                <User className="h-4 w-4 text-slate-500" />
                <span>Personal Information</span>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-3">
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Employee Code
                  </div>
                  <div className="mt-1">
                    <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-[#1d1d1f]">
                      {employee.code}
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Full Name
                  </div>
                  <div className="mt-1 text-xs font-semibold text-[#1d1d1f]">{employee.name}</div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Email Address
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-700">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="truncate">
                      {employee.email || `${employee.code.toLowerCase()}@enterprise-ltd.com`}
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Phone Number
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-700 tabular-nums">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{employee.phone || '-'}</span>
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    National ID / Passport
                  </div>
                  <div className="mt-1 font-mono text-xs text-slate-700 tabular-nums">
                    {employee.nidPassport || '20044414240005371'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Status
                  </div>
                  <div className="mt-1">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        employee.status === 'ACTIVE'
                          ? 'bg-[#1d1d1f] text-white'
                          : employee.status === 'ON_LEAVE'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {employee.status === 'ACTIVE' ? 'Active' : employee.status}
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Gender
                  </div>
                  <div className="mt-1 text-xs font-medium text-slate-700">
                    {employee.gender || 'Male'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Blood Group
                  </div>
                  <div className="mt-1 text-xs font-bold text-[#0071e3]">
                    {employee.bloodGroup || 'B+'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Date of Birth
                  </div>
                  <div className="mt-1 text-xs text-slate-700 tabular-nums">
                    {employee.dateOfBirth || 'Feb 20, 2000'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Linked User
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    {employee.linkedUser || 'Not linked'}
                  </div>
                </div>
              </div>
            </section>

            {/* 2. Job Information */}
            <section>
              <div className="flex items-center gap-2 border-b border-slate-200/80 pb-2 text-xs font-bold text-[#1d1d1f]">
                <Briefcase className="h-4 w-4 text-slate-500" />
                <span>Job Information</span>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-3">
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Designation
                  </div>
                  <div className="mt-1 text-xs font-semibold text-[#1d1d1f]">
                    {employee.designation}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Department
                  </div>
                  <div className="mt-1 text-xs font-medium text-slate-700">
                    {employee.department} ({employee.companyCode})
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Floor
                  </div>
                  <div className="mt-1 text-xs text-slate-600">{employee.floor || '-'}</div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Line
                  </div>
                  <div className="mt-1 text-xs text-slate-600">{employee.line || '-'}</div>
                </div>
                <div className="sm:col-span-2">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Employee Skills
                  </div>
                  <div className="mt-1 text-xs text-slate-600">{employee.skills || '-'}</div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Monthly Salary
                  </div>
                  <div className="mt-1 text-xs font-bold text-[#1d1d1f] tabular-nums">
                    {formatBdt(employee.grossBdt)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Joining Date
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-700 tabular-nums">
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{employee.joinDate}</span>
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Warehouse
                  </div>
                  <div className="mt-1 text-xs font-medium text-slate-700">
                    {employee.warehouse || `${employee.section} · Central Hub`}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Assigned Shift
                  </div>
                  <div className="mt-1 text-xs font-medium text-slate-700">
                    {employee.assignedShift || 'Regular Shift (08:00 - 17:00)'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Type
                  </div>
                  <div className="mt-1 text-xs font-medium text-slate-700">
                    {employee.employeeType || `Grade ${employee.grade}`}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Biometric Device ID
                  </div>
                  <div className="mt-1 font-mono text-xs font-bold text-[#1d1d1f] tabular-nums">
                    {employee.biometricDeviceId || employee.barcodeUid}
                  </div>
                </div>
              </div>
            </section>

            {/* 3. Address Information */}
            <section>
              <div className="flex items-center gap-2 border-b border-slate-200/80 pb-2 text-xs font-bold text-[#1d1d1f]">
                <MapPin className="h-4 w-4 text-slate-500" />
                <span>Address Information (Bangladesh Geo)</span>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-3">
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Division
                  </div>
                  <div className="mt-1 text-xs font-medium text-slate-700">{employee.division || '-'}</div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    District (Zila)
                  </div>
                  <div className="mt-1 text-xs font-medium text-slate-700">{employee.district || '-'}</div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Upazila / Thana
                  </div>
                  <div className="mt-1 text-xs font-medium text-slate-700">{employee.upazilaThana || '-'}</div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Post Office
                  </div>
                  <div className="mt-1 text-xs text-slate-600">{employee.postOffice || '-'}</div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Union / Ward
                  </div>
                  <div className="mt-1 text-xs text-slate-600">{employee.unionWard || '-'}</div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Village / Road / Holding
                  </div>
                  <div className="mt-1 text-xs text-slate-600">{employee.village || '-'}</div>
                </div>
                <div className="sm:col-span-2">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Street Address
                  </div>
                  <div className="mt-1 text-xs text-slate-600">{employee.streetAddress || '-'}</div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Formatted Location
                  </div>
                  <div className="mt-1 text-xs text-slate-600">{employee.location || '-'}</div>
                </div>
              </div>
            </section>

            {/* 4. Emergency Contact */}
            <section>
              <div className="flex items-center gap-2 border-b border-slate-200/80 pb-2 text-xs font-bold text-[#1d1d1f]">
                <Phone className="h-4 w-4 text-slate-500" />
                <span>Emergency Contact</span>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-3">
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Contact Name
                  </div>
                  <div className="mt-1 text-xs text-slate-600">
                    {employee.emergencyContactName || '-'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Relation
                  </div>
                  <div className="mt-1 text-xs text-slate-600">
                    {employee.emergencyRelation || '-'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Phone Number
                  </div>
                  <div className="mt-1 text-xs text-slate-600 tabular-nums">
                    {employee.emergencyPhone || '-'}
                  </div>
                </div>
              </div>
            </section>

            {/* 5. Nominee Information */}
            <section>
              <div className="flex items-center gap-2 border-b border-slate-200/80 pb-2 text-xs font-bold text-[#1d1d1f]">
                <Users className="h-4 w-4 text-slate-500" />
                <span>Nominee Information</span>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-3">
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Nominee Name
                  </div>
                  <div className="mt-1 text-xs text-slate-600">{employee.nomineeName || '-'}</div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Phone Number
                  </div>
                  <div className="mt-1 text-xs text-slate-600 tabular-nums">
                    {employee.nomineePhone || '-'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Address
                  </div>
                  <div className="mt-1 text-xs text-slate-600">{employee.nomineeAddress || '-'}</div>
                </div>
              </div>
            </section>

            {/* 6. Accounting & Payment Disbursement */}
            <section>
              <div className="flex items-center gap-2 border-b border-slate-200/80 pb-2 text-xs font-bold text-[#1d1d1f]">
                <CreditCard className="h-4 w-4 text-slate-500" />
                <span>Accounting &amp; Payment Disbursement</span>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-3">
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Payment Type
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="inline-flex rounded-full bg-[#0071e3]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#0071e3]">
                      {employee.paymentType === 'BANK'
                        ? 'Bank Transfer'
                        : employee.paymentType === 'MFS'
                          ? 'Mobile Banking (MFS)'
                          : 'Cash Counter'}
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    {employee.paymentType === 'BANK'
                      ? 'Bank Account Number'
                      : employee.paymentType === 'MFS'
                        ? 'MFS Wallet Number'
                        : 'Disbursement Channel'}
                  </div>
                  <div className="mt-1.5 font-mono text-xs font-semibold text-[#1d1d1f] tabular-nums">
                    {employee.paymentType === 'BANK'
                      ? employee.bankAccountNumber || 'Not configured'
                      : employee.paymentType === 'MFS'
                        ? employee.walletNumber || 'Not configured'
                        : 'Factory Payroll Cash Desk'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Advance Account
                  </div>
                  <div className="mt-1.5 text-xs text-slate-600">
                    {employee.advanceAccount || '1140 · Staff Advances & Loans'}
                  </div>
                </div>
                <div className="sm:col-span-3">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Salary Payable Account
                  </div>
                  <div className="mt-1.5 rounded-xl border border-slate-200/90 bg-slate-50/70 px-3.5 py-2.5">
                    <div className="text-xs font-semibold text-[#1d1d1f]">{payableAccount}</div>
                    <div className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Payable Liability
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 7. Salary Structure Breakdown */}
            <section>
              <div className="flex items-center gap-2 border-b border-slate-200/80 pb-2 text-xs font-bold text-[#1d1d1f]">
                <Wallet className="h-4 w-4 text-slate-500" />
                <span>Salary Structure Breakdown</span>
              </div>

              <div className="mt-4 overflow-hidden rounded-xl border border-slate-200/80">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50/80 px-4 py-3">
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Structure Policy
                    </div>
                    <div className="mt-0.5 text-xs font-bold text-[#1d1d1f]">Default</div>
                    <div className="text-[11px] text-slate-400">
                      Using assigned employee type policy
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Gross Salary
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-[#1d1d1f] tabular-nums">
                      {formatBdt(employee.grossBdt)}
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto bg-white">
                  <table className="w-full min-w-[420px] text-left text-xs">
                    <thead className="border-b border-slate-100 bg-white text-[11px] font-semibold text-slate-400">
                      <tr>
                        <th className="px-4 py-2.5">Salary Component</th>
                        <th className="px-4 py-2.5 text-center">Percentage</th>
                        <th className="px-4 py-2.5 text-right">Amount (BDT)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {salaryBreakdown.map((item) => (
                        <tr key={item.label}>
                          <td className="px-4 py-2.5 font-medium text-[#1d1d1f]">{item.label}</td>
                          <td className="px-4 py-2.5 text-center text-slate-500 tabular-nums">
                            {item.pct}
                          </td>
                          <td className="px-4 py-2.5 text-right font-semibold text-[#1d1d1f] tabular-nums">
                            {formatBdt(item.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="border-t border-slate-200 bg-slate-50/70 font-bold text-[#1d1d1f]">
                      <tr>
                        <td className="px-4 py-2.5">Base Gross Salary</td>
                        <td className="px-4 py-2.5 text-center tabular-nums">100%</td>
                        <td className="px-4 py-2.5 text-right tabular-nums">
                          {formatBdt(employee.grossBdt)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              <p className="mt-2 text-[11px] italic text-slate-400">
                *This breakdown is generated from the assigned salary structure. Payroll uses the
                same structure during payroll generation.*
              </p>
            </section>
          </div>

          {/* RIGHT SIDEBAR (3 cols on desktop) */}
          <div className="space-y-4 lg:col-span-3">
            {/* Employee Photo Card */}
            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 text-center shadow-sm">
              <div className="relative mx-auto flex aspect-[3/4] max-w-[190px] flex-col items-center justify-center overflow-hidden rounded-xl border border-slate-200/80 bg-gradient-to-b from-slate-100 to-slate-200/70">
                <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-slate-600 shadow-sm">
                  <Shield className="h-2.5 w-2.5 text-[#0071e3]" />
                  ID
                </span>
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white text-2xl font-bold text-[#1d1d1f] shadow-sm ring-1 ring-slate-200">
                  {initials}
                </div>
                <span className="mt-2 font-mono text-[10px] font-semibold text-slate-500">
                  {employee.code}
                </span>
              </div>
              <div className="mt-3 text-sm font-bold text-[#1d1d1f]">{employee.name}</div>
              <div className="mt-0.5 text-xs text-slate-500">{employee.designation}</div>
            </div>

            {/* SYSTEM INFO Card */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                System Info
              </div>
              <div className="mt-3 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Created</span>
                  <span className="font-semibold text-[#1d1d1f] tabular-nums">{createdLabel}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Updated</span>
                  <span className="font-semibold text-[#1d1d1f] tabular-nums">{updatedLabel}</span>
                </div>
              </div>
            </div>

            {/* ATTENDANCE STATUS (2026) Card */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-1.5 border-b border-slate-100 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                <span>Attendance Status (2026)</span>
              </div>
              <div className="mt-3 space-y-3 text-xs">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-semibold text-[#1d1d1f]">Casual Leave</div>
                    <div className="text-[10px] text-slate-400">Annual quota</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-[#1d1d1f] tabular-nums">
                      {(employee.casualLeaveTotal ?? 10) - (employee.casualLeaveUsed ?? 0)} /{' '}
                      {employee.casualLeaveTotal ?? 10}
                    </div>
                    <div className="text-[10px] text-slate-400">Available</div>
                  </div>
                </div>

                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-semibold text-[#1d1d1f]">Sick Leave</div>
                    <div className="text-[10px] text-slate-400">Medical quota</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-[#1d1d1f] tabular-nums">
                      {(employee.sickLeaveTotal ?? 14) - (employee.sickLeaveUsed ?? 0)} /{' '}
                      {employee.sickLeaveTotal ?? 14}
                    </div>
                    <div className="text-[10px] text-slate-400">Available</div>
                  </div>
                </div>

                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-semibold text-[#1d1d1f]">Fines &amp; Penalties</div>
                    <div className="text-[10px] text-slate-400">Monthly / Total</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-[#1d1d1f] tabular-nums">
                      {employee.finesMonthly ?? 0} / {employee.finesTotal ?? 0}
                    </div>
                    <div className="text-[10px] text-slate-400">Current month</div>
                  </div>
                </div>

                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-semibold text-[#1d1d1f]">Advance / Loan Due</div>
                    <div className="text-[10px] text-slate-400">Outstanding balance</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-[#1d1d1f] tabular-nums">
                      {formatBdt(employee.advanceDueBdt ?? 0)}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {(employee.advanceDueBdt ?? 0) === 0 ? 'No pending dues' : 'Active balance'}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-2.5">
                  <div>
                    <div className="font-semibold text-[#1d1d1f]">Daily Status</div>
                    <div className="text-[10px] text-slate-400">Today&apos;s attendance</div>
                  </div>
                  <div className="text-right">
                    <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">
                      {employee.dailyStatus || 'No Data'}
                    </span>
                    <div className="mt-0.5 text-[10px] text-slate-400">No attendance logged</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Full-Width Card 1: Ledger */}
      <div
        ref={ledgerRef}
        className="rounded-2xl border border-slate-200/80 bg-white/95 p-5 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#1d1d1f]">Employee Ledger</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Salary accruals, disbursements, advances, recoveries &amp; running payable balance
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportLedger}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5 text-slate-500" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => setLedgerModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0071e3] px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#0077ed]"
            >
              <Plus className="h-3.5 w-3.5" />
              Record Ledger Entry
            </button>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200/80">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-3.5 py-2.5">Date</th>
                <th className="px-3.5 py-2.5">Reference</th>
                <th className="px-3.5 py-2.5">Description</th>
                <th className="px-3.5 py-2.5">Channel</th>
                <th className="px-3.5 py-2.5 text-right">Debit (BDT)</th>
                <th className="px-3.5 py-2.5 text-right">Credit (BDT)</th>
                <th className="px-3.5 py-2.5 text-right">Balance (BDT)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {ledgerRows.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/60">
                  <td className="px-3.5 py-2.5 font-mono text-[11px] text-slate-600 tabular-nums">
                    {row.date}
                  </td>
                  <td className="px-3.5 py-2.5 font-mono text-[11px] font-semibold text-[#1d1d1f]">
                    {row.refNo}
                  </td>
                  <td className="px-3.5 py-2.5 text-slate-700">{row.description}</td>
                  <td className="px-3.5 py-2.5 text-slate-500">{row.channel}</td>
                  <td className="px-3.5 py-2.5 text-right font-medium text-rose-600 tabular-nums">
                    {row.debitBdt > 0 ? formatBdt(row.debitBdt) : '—'}
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-medium text-emerald-700 tabular-nums">
                    {row.creditBdt > 0 ? formatBdt(row.creditBdt) : '—'}
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-bold text-[#1d1d1f] tabular-nums">
                    {formatBdt(row.runningBalanceBdt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Full-Width Card 2: Payroll History */}
      <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#1d1d1f]">Payroll History</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Historical monthly salary sheets (BD RMG 2023 statutory OT &amp; attendance bonus)
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportPayrollHistory}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            Export Payroll CSV
          </button>
        </div>

        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200/80">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-3.5 py-2.5">Month</th>
                <th className="px-3.5 py-2.5 text-right">Gross (BDT)</th>
                <th className="px-3.5 py-2.5 text-right">OT (Hrs / BDT)</th>
                <th className="px-3.5 py-2.5 text-right">Att. Bonus</th>
                <th className="px-3.5 py-2.5 text-right">Deductions</th>
                <th className="px-3.5 py-2.5 text-right">Net Paid</th>
                <th className="px-3.5 py-2.5">Channel</th>
                <th className="px-3.5 py-2.5">Status</th>
                <th className="px-3.5 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {payrollHistory.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/60">
                  <td className="px-3.5 py-2.5 font-mono font-semibold text-[#1d1d1f]">
                    {row.month}
                    <div className="font-sans text-[10px] font-normal text-slate-400">
                      Paid {row.paidDate}
                    </div>
                  </td>
                  <td className="px-3.5 py-2.5 text-right tabular-nums">{formatBdt(row.grossBdt)}</td>
                  <td className="px-3.5 py-2.5 text-right tabular-nums">
                    <div>{formatBdt(row.otPayBdt)}</div>
                    <div className="text-[10px] text-slate-400">{row.otHours} hrs</div>
                  </td>
                  <td className="px-3.5 py-2.5 text-right text-emerald-700 tabular-nums">
                    {formatBdt(row.attendanceBonusBdt)}
                  </td>
                  <td className="px-3.5 py-2.5 text-right text-rose-600 tabular-nums">
                    {row.deductionsBdt > 0 ? formatBdt(row.deductionsBdt) : '—'}
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-bold text-[#1d1d1f] tabular-nums">
                    {formatBdt(row.netPaidBdt)}
                  </td>
                  <td className="px-3.5 py-2.5 text-slate-600">{row.channel}</td>
                  <td className="px-3.5 py-2.5">
                    <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                      {row.status}
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        showToast(
                          `Preparing A4 payslip for ${employee.name} (${row.month})`,
                          'info'
                        );
                        window.print();
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      <Printer className="h-3 w-3" />
                      Payslip
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Employee Ledger Entry Modal */}
      <Modal
        open={ledgerModalOpen}
        title={`Record Ledger Entry — ${employee.name}`}
        subtitle={`Employee Code: ${employee.code} · Channel: ${paymentChannelLabel}`}
        onClose={() => setLedgerModalOpen(false)}
        maxWidthClass="sm:max-w-md"
      >
        <form onSubmit={handleAddLedgerEntry} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Entry Type</label>
            <select
              value={ledgerEntryType}
              onChange={(e) =>
                setLedgerEntryType(
                  e.target.value as 'ADVANCE_ISSUED' | 'ADVANCE_RECOVERY' | 'BONUS' | 'FINE'
                )
              }
              className="erp-input text-base sm:text-sm"
            >
              <option value="ADVANCE_ISSUED">Salary Advance Issued (Debit)</option>
              <option value="ADVANCE_RECOVERY">Advance Recovery Installment (Credit)</option>
              <option value="BONUS">Special / Attendance Bonus (Credit)</option>
              <option value="FINE">Fine / Penalty Deduction (Debit)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Amount (BDT)</label>
            <input
              type="number"
              min={1}
              required
              value={ledgerAmount}
              onChange={(e) => setLedgerAmount(Math.max(0, Number(e.target.value) || 0))}
              className="erp-input text-base tabular-nums sm:text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Narration / Remarks
            </label>
            <input
              type="text"
              value={ledgerNote}
              onChange={(e) => setLedgerNote(e.target.value)}
              placeholder="e.g., Festival advance approved by HR Manager"
              className="erp-input text-base sm:text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setLedgerModalOpen(false)}
              className="erp-btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" className="erp-btn-primary">
              Post Entry
            </button>
          </div>
        </form>
      </Modal>

      {/* Print CR80 ID Card Modal */}
      <Modal
        open={idCardOpen}
        title={`CR80 PVC ID Card — ${employee.name}`}
        subtitle="85.6 × 53.98 mm · 300 DPI · USB HID Barcode Ready"
        onClose={() => setIdCardOpen(false)}
        maxWidthClass="sm:max-w-md"
      >
        <div className="space-y-4">
          <div className="mx-auto max-w-sm rounded-xl border border-blue-200 bg-gradient-to-br from-white to-blue-50/70 p-4 shadow-sm">
            <div className="flex items-center justify-between border-b border-blue-100 pb-2">
              <span className="text-xs font-bold uppercase tracking-wide text-[#1d1d1f]">
                {activeCompany.name}
              </span>
              <span className="rounded-full bg-[#0071e3]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#0071e3]">
                {employee.code}
              </span>
            </div>
            <div className="mt-3 flex items-center gap-3.5">
              <div className="flex h-20 w-16 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-sm font-bold text-[#1d1d1f]">
                {initials}
              </div>
              <div className="space-y-0.5 text-xs">
                <div className="text-sm font-bold text-[#1d1d1f]">{employee.name}</div>
                <div className="text-slate-600">{employee.designation}</div>
                <div className="text-slate-500">
                  Dept: {employee.department} · Blood: {employee.bloodGroup}
                </div>
                <div className="pt-1 font-mono text-[11px] tracking-widest text-slate-700">
                  ||| |||| ||| {employee.barcodeUid}
                </div>
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setIdCardOpen(false)} className="erp-btn-secondary">
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                showToast(`Printing CR80 ID Card for ${employee.name} (${employee.code})`, 'success');
                window.print();
              }}
              className="erp-btn-primary"
            >
              <Printer className="h-4 w-4" />
              Print ID Card
            </button>
          </div>
        </div>
      </Modal>

      {/* Edit Employee Modal */}
      <Modal
        open={editOpen}
        title={`Edit Employee — ${employee.name}`}
        subtitle={`Employee Code: ${employee.code}`}
        onClose={() => setEditOpen(false)}
        maxWidthClass="sm:max-w-2xl"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Full Name</label>
              <input
                type="text"
                required
                value={formState.name}
                onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
                className="erp-input text-base sm:text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Employment Status</label>
              <select
                value={formState.status}
                onChange={(e) =>
                  setFormState((s) => ({
                    ...s,
                    status: e.target.value as 'ACTIVE' | 'ON_LEAVE' | 'SUSPENDED',
                  }))
                }
                className="erp-input text-base sm:text-sm"
              >
                <option value="ACTIVE">Active</option>
                <option value="ON_LEAVE">On Leave</option>
                <option value="SUSPENDED">Suspended</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Email Address</label>
              <input
                type="email"
                value={formState.email || ''}
                onChange={(e) => setFormState((s) => ({ ...s, email: e.target.value }))}
                className="erp-input text-base sm:text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Phone Number</label>
              <input
                type="text"
                value={formState.phone}
                onChange={(e) => setFormState((s) => ({ ...s, phone: e.target.value }))}
                className="erp-input text-base sm:text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                National ID / Passport
              </label>
              <input
                type="text"
                value={formState.nidPassport || ''}
                onChange={(e) => setFormState((s) => ({ ...s, nidPassport: e.target.value }))}
                className="erp-input text-base sm:text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Designation</label>
              <input
                type="text"
                value={formState.designation}
                onChange={(e) => setFormState((s) => ({ ...s, designation: e.target.value }))}
                className="erp-input text-base sm:text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Monthly Gross Salary (BDT)
              </label>
              <input
                type="number"
                min={0}
                value={formState.grossBdt}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, grossBdt: Math.max(0, Number(e.target.value) || 0) }))
                }
                className="erp-input text-base tabular-nums sm:text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Biometric Device ID
              </label>
              <input
                type="text"
                value={formState.biometricDeviceId || ''}
                onChange={(e) => setFormState((s) => ({ ...s, biometricDeviceId: e.target.value }))}
                className="erp-input font-mono text-base sm:text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Payment Type
              </label>
              <select
                value={formState.paymentType || 'CASH'}
                onChange={(e) =>
                  setFormState((s) => ({
                    ...s,
                    paymentType: e.target.value as 'CASH' | 'BANK' | 'MFS',
                  }))
                }
                className="erp-input text-base sm:text-sm"
              >
                <option value="CASH">Cash Counter</option>
                <option value="BANK">Bank Transfer</option>
                <option value="MFS">Mobile Banking (bKash / Nagad / Rocket)</option>
              </select>
            </div>
            {formState.paymentType === 'BANK' && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Bank Account Number
                </label>
                <input
                  type="text"
                  value={formState.bankAccountNumber || ''}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, bankAccountNumber: e.target.value }))
                  }
                  placeholder="e.g., 105-204-0088123"
                  className="erp-input font-mono text-base sm:text-sm"
                />
              </div>
            )}
            {formState.paymentType === 'MFS' && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  MFS Wallet Number
                </label>
                <input
                  type="text"
                  value={formState.walletNumber || ''}
                  onChange={(e) => setFormState((s) => ({ ...s, walletNumber: e.target.value }))}
                  placeholder="e.g., 017XXXXXXXX"
                  className="erp-input font-mono text-base sm:text-sm"
                />
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Assigned Shift
              </label>
              <input
                type="text"
                value={formState.assignedShift || ''}
                onChange={(e) => setFormState((s) => ({ ...s, assignedShift: e.target.value }))}
                placeholder="e.g., Showroom (10:00 - 22:00)"
                className="erp-input text-base sm:text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Division</label>
              <input
                type="text"
                value={formState.division || ''}
                onChange={(e) => setFormState((s) => ({ ...s, division: e.target.value }))}
                placeholder="e.g., Dhaka"
                className="erp-input text-base sm:text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">District (Zila)</label>
              <input
                type="text"
                value={formState.district || ''}
                onChange={(e) => setFormState((s) => ({ ...s, district: e.target.value }))}
                placeholder="e.g., Gazipur"
                className="erp-input text-base sm:text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Upazila / Thana</label>
              <input
                type="text"
                value={formState.upazilaThana || ''}
                onChange={(e) => setFormState((s) => ({ ...s, upazilaThana: e.target.value }))}
                placeholder="e.g., Tongi"
                className="erp-input text-base sm:text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Street Address</label>
              <input
                type="text"
                value={formState.streetAddress || ''}
                onChange={(e) => setFormState((s) => ({ ...s, streetAddress: e.target.value }))}
                placeholder="House, Road, Block"
                className="erp-input text-base sm:text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Emergency Contact Name
              </label>
              <input
                type="text"
                value={formState.emergencyContactName || ''}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, emergencyContactName: e.target.value }))
                }
                className="erp-input text-base sm:text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Nominee Name
              </label>
              <input
                type="text"
                value={formState.nomineeName || ''}
                onChange={(e) => setFormState((s) => ({ ...s, nomineeName: e.target.value }))}
                className="erp-input text-base sm:text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditOpen(false)} className="erp-btn-secondary">
              Cancel
            </button>
            <button type="submit" className="erp-btn-primary">
              Save Changes
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
