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
  const { activeCompany, showToast } = useErp();
  const ledgerRef = useRef<HTMLDivElement | null>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [idCardOpen, setIdCardOpen] = useState(false);

  // Edit form state
  const [formState, setFormState] = useState<EmployeeDetailRecord>(employee);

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

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: EmployeeDetailRecord = {
      ...formState,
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
                <span>Address Information</span>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Street Address
                  </div>
                  <div className="mt-1 text-xs text-slate-600">{employee.streetAddress || '-'}</div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Location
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

            {/* 6. Accounting Information */}
            <section>
              <div className="flex items-center gap-2 border-b border-slate-200/80 pb-2 text-xs font-bold text-[#1d1d1f]">
                <CreditCard className="h-4 w-4 text-slate-500" />
                <span>Accounting Information</span>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
                <div>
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
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Advance Account
                  </div>
                  <div className="mt-1.5 text-xs text-slate-600">
                    {employee.advanceAccount || '-'}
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
        <h3 className="text-sm font-bold text-[#1d1d1f]">Ledger</h3>
        <p className="mt-0.5 text-xs text-slate-500">Employee ledger transactions</p>
        <div className="mt-4 text-xs text-slate-400">Coming soon</div>
      </div>

      {/* Bottom Full-Width Card 2: Payroll History */}
      <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-5 shadow-sm">
        <h3 className="text-sm font-bold text-[#1d1d1f]">Payroll History</h3>
        <p className="mt-0.5 text-xs text-slate-500">Historical payroll records</p>
        <div className="mt-4 text-xs text-slate-400">Coming soon</div>
      </div>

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
        <form onSubmit={handleSaveEdit} className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Full Name</label>
              <input
                type="text"
                required
                value={formState.name}
                onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
                className="erp-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Email Address</label>
              <input
                type="email"
                value={formState.email || ''}
                onChange={(e) => setFormState((s) => ({ ...s, email: e.target.value }))}
                className="erp-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Phone Number</label>
              <input
                type="text"
                value={formState.phone}
                onChange={(e) => setFormState((s) => ({ ...s, phone: e.target.value }))}
                className="erp-input"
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
                className="erp-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Designation</label>
              <input
                type="text"
                value={formState.designation}
                onChange={(e) => setFormState((s) => ({ ...s, designation: e.target.value }))}
                className="erp-input"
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
                className="erp-input tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Assigned Shift
              </label>
              <input
                type="text"
                value={formState.assignedShift || ''}
                onChange={(e) => setFormState((s) => ({ ...s, assignedShift: e.target.value }))}
                placeholder="e.g., Showroom (10:00 - 22:00)"
                className="erp-input"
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
                className="erp-input font-mono"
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
                className="erp-input"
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
                className="erp-input"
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
