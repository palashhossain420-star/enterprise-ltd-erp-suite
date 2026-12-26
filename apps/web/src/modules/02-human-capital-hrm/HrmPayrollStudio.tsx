import { Plus, Printer, ScanBarcode, UserPlus } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { ClientAttachment } from '../../components/AttachmentDrawerModal';
import { DataTable, DataTableColumn } from '../../components/DataTable';
import { GlassCard } from '../../components/GlassCard';
import { Modal } from '../../components/Modal';
import { useErp } from '../../store/ErpContext';
import { formatBdt } from '../../utils/currency';
import { useHidBarcodeScanner } from '../../utils/hidScanner';
import { BD_RMG_POLICIES, computeBdPayroll } from '../../utils/payroll';
import { EmployeeDetailRecord, EmployeeDetailsView } from './EmployeeDetailsView';

type HrmTab = 'DIRECTORY' | 'PAYROLL' | 'HR_FORMS';

const HR_FORM_TYPES = [
  { key: 'WARNING_LETTER', label: 'Warning Letter' },
  { key: 'SHOW_CAUSE_NOTICE', label: 'Show Cause Notice' },
  { key: 'NOC', label: 'No Objection Certificate (NOC)' },
  { key: 'SALARY_CERTIFICATE', label: 'Salary Certificate' },
  { key: 'APPOINTMENT_LETTER', label: 'Appointment Letter' },
  { key: 'EXPERIENCE_CERTIFICATE', label: 'Experience Certificate' },
  { key: 'RESIGNATION_ACCEPTANCE', label: 'Resignation Acceptance' },
  { key: 'LEAVE_APPLICATION', label: 'Leave Application Form' },
] as const;

interface EmployeeRow extends EmployeeDetailRecord {
  attachmentCount?: number;
}

const INITIAL_EMPLOYEES: EmployeeRow[] = [
  { id: 'emp-1', code: 'TEX-1001', barcodeUid: 'HID-TEX-1001', companyCode: 'ENT-TEX', name: 'Salma Akter', designation: 'Senior Sewing Operator', department: 'Production', section: 'SEWING', grade: 'G3', joinDate: '2022-03-10', bloodGroup: 'O+', phone: '+8801711001001', basicBdt: 7800, grossBdt: 14150, status: 'ACTIVE' },
  { id: 'emp-2', code: 'TEX-1002', barcodeUid: 'HID-TEX-1002', companyCode: 'ENT-TEX', name: 'Rashedul Islam', designation: 'Junior Sewing Operator', department: 'Production', section: 'SEWING', grade: 'G4', joinDate: '2024-01-15', bloodGroup: 'B+', phone: '+8801711001002', basicBdt: 6700, grossBdt: 12500, status: 'ACTIVE' },
  { id: 'emp-3', code: 'TEX-1003', barcodeUid: 'HID-TEX-1003', companyCode: 'ENT-TEX', name: 'Momena Begum', designation: 'Master Cutting Operator', department: 'Production', section: 'CUTTING', grade: 'G2', joinDate: '2021-06-01', bloodGroup: 'A+', phone: '+8801711001003', basicBdt: 8400, grossBdt: 15050, status: 'ACTIVE' },
  { id: 'emp-4', code: 'TEX-1004', barcodeUid: 'HID-TEX-1004', companyCode: 'ENT-TEX', name: 'Sohel Mia', designation: 'Knitting Technician', department: 'Production', section: 'KNITTING', grade: 'G3', joinDate: '2023-02-20', bloodGroup: 'AB+', phone: '+8801711001004', basicBdt: 7200, grossBdt: 13250, status: 'ACTIVE' },
  { id: 'emp-5', code: 'TEX-1005', barcodeUid: 'HID-TEX-1005', companyCode: 'ENT-TEX', name: 'Taslima Khatun', designation: 'Quality Finishing Lead', department: 'Production', section: 'FINISHING', grade: 'G2', joinDate: '2020-09-12', bloodGroup: 'O-', phone: '+8801711001005', basicBdt: 8000, grossBdt: 14450, status: 'ACTIVE' },
  { id: 'emp-6', code: 'STL-2001', barcodeUid: 'HID-STL-2001', companyCode: 'ENT-STL', name: 'Jahangir Alam', designation: 'Furnace Shift Engineer', department: 'Smelting', section: 'PLANT', grade: 'E2', joinDate: '2021-11-05', bloodGroup: 'A-', phone: '+8801711002001', basicBdt: 24000, grossBdt: 40500, status: 'ACTIVE' },
];

function resolveInitialTab(submodule?: string): HrmTab {
  if (!submodule) return 'DIRECTORY';
  const s = submodule.toLowerCase();
  if (s.includes('payroll') || s.includes('policy')) return 'PAYROLL';
  if (s.includes('form') || s.includes('letter')) return 'HR_FORMS';
  return 'DIRECTORY';
}

export const HrmPayrollStudio: React.FC<{ initialSubmodule?: string }> = ({
  initialSubmodule,
}) => {
  const { activeCompany, activeRole, showToast } = useErp();
  const [activeTab, setActiveTab] = useState<HrmTab>(() => resolveInitialTab(initialSubmodule));
  const [employees, setEmployees] = useState<EmployeeRow[]>(INITIAL_EMPLOYEES);
  const [attachments, setAttachments] = useState<ClientAttachment[]>([]);
  const [viewEmp, setViewEmp] = useState<EmployeeRow | null>(null);
  const [empFiles, setEmpFiles] = useState<File[]>([]);
  const [addEmpOpen, setAddEmpOpen] = useState(false);
  const [lastScannedBadge, setLastScannedBadge] = useState<string | null>(null);

  // Add Employee Entry Form State
  const [empCode, setEmpCode] = useState('TEX-1006');
  const [empName, setEmpName] = useState('');
  const [empDesignation, setEmpDesignation] = useState('Sewing Operator');
  const [empDepartment, setEmpDepartment] = useState('Production');
  const [empSection, setEmpSection] = useState('SEWING');
  const [empGrade, setEmpGrade] = useState('G4');
  const [empBlood, setEmpBlood] = useState('O+');
  const [empPhone, setEmpPhone] = useState('+8801711001099');
  const [empBasic, setEmpBasic] = useState(6700);
  const [empPaymentType, setEmpPaymentType] = useState<'CASH' | 'BANK' | 'MFS'>('CASH');
  const [empBankAccount, setEmpBankAccount] = useState('');
  const [empWalletNumber, setEmpWalletNumber] = useState('');

  // Payroll Engine State
  const [policyCode, setPolicyCode] = useState<'BD_RMG_2023' | 'BD_RMG_2018'>('BD_RMG_2023');
  const [basicOverride, setBasicOverride] = useState<number>(6700);
  const [otHours, setOtHours] = useState<number>(16);
  const [includeHouseRent, setIncludeHouseRent] = useState(true);
  const [includeMedical, setIncludeMedical] = useState(true);
  const [includeConveyance, setIncludeConveyance] = useState(true);
  const [includeFood, setIncludeFood] = useState(true);
  const [includeAttendanceBonus, setIncludeAttendanceBonus] = useState(true);

  // English HR Forms State
  const [selectedEmpCode, setSelectedEmpCode] = useState(INITIAL_EMPLOYEES[0].code);
  const [selectedFormType, setSelectedFormType] = useState<string>('SALARY_CERTIFICATE');
  const [issuedLog, setIssuedLog] = useState([
    { ref: 'HRF-2026-001', date: '2026-04-15', employee: 'Salma Akter (TEX-1001)', type: 'Salary Certificate', status: 'APPROVED' },
    { ref: 'HRF-2026-002', date: '2026-04-01', employee: 'Rashedul Islam (TEX-1002)', type: 'Appointment Letter', status: 'POSTED' },
  ]);

  useHidBarcodeScanner(activeTab === 'DIRECTORY', (barcode) => {
    setLastScannedBadge(barcode);
    const found = employees.find(
      (e) => e.barcodeUid.toLowerCase() === barcode.toLowerCase() || e.code.toLowerCase() === barcode.toLowerCase()
    );
    showToast(
      found
        ? `Attendance Punch Recorded: ${found.name} (${found.code})`
        : `HID Badge Scanned: ${barcode}`,
      'success'
    );
  });

  const policy = BD_RMG_POLICIES[policyCode];

  const breakdown = useMemo(
    () =>
      computeBdPayroll({
        policy,
        basicOverride,
        otHours,
        includeHouseRent,
        includeMedical,
        includeConveyance,
        includeFood,
        includeAttendanceBonus,
      }),
    [
      policy,
      basicOverride,
      otHours,
      includeHouseRent,
      includeMedical,
      includeConveyance,
      includeFood,
      includeAttendanceBonus,
    ]
  );

  const scopedEmployees = useMemo(() => {
    const base = activeCompany.isGroup
      ? employees
      : employees.filter((e) => e.companyCode === activeCompany.code);
    return base.map((e) => ({
      ...e,
      attachmentCount: attachments.filter((a) => a.recordId === e.code).length,
    }));
  }, [employees, activeCompany, attachments]);

  const selectedEmp = employees.find((e) => e.code === selectedEmpCode) || employees[0];
  const selectedFormLabel =
    HR_FORM_TYPES.find((f) => f.key === selectedFormType)?.label || 'Salary Certificate';

  const switchPolicy = (code: 'BD_RMG_2023' | 'BD_RMG_2018') => {
    setPolicyCode(code);
    setBasicOverride(BD_RMG_POLICIES[code].basicBdt);
    showToast(`Switched payroll benchmark to ${BD_RMG_POLICIES[code].label}`, 'info');
  };

  const handleAddEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeRole.code === 'AUDITOR') {
      showToast('RBAC Guard: Auditor role is read-only.', 'error');
      return;
    }
    const cleanCode = empCode.trim().toUpperCase();
    if (!cleanCode || !empName.trim()) {
      showToast('Employee Code and Full Name are required.', 'error');
      return;
    }
    if (employees.some((x) => x.code.toUpperCase() === cleanCode)) {
      showToast(`Employee Code ${cleanCode} already exists.`, 'error');
      return;
    }
    const safeBasic = Math.max(4100, Number(empBasic) || 6700);
    const computedGross = Math.round(safeBasic + safeBasic * 0.5 + 750 + 450 + 1250);

    const newEmp: EmployeeRow = {
      id: `emp-${Date.now()}`,
      code: cleanCode,
      barcodeUid: `HID-${cleanCode}`,
      companyCode: activeCompany.isGroup ? 'ENT-TEX' : activeCompany.code,
      name: empName.trim(),
      designation: empDesignation.trim(),
      department: empDepartment.trim(),
      section: empSection,
      grade: empGrade,
      joinDate: new Date().toISOString().slice(0, 10),
      bloodGroup: empBlood,
      phone: empPhone.trim(),
      basicBdt: safeBasic,
      grossBdt: computedGross,
      status: 'ACTIVE',
      paymentType: empPaymentType,
      bankAccountNumber: empPaymentType === 'BANK' ? empBankAccount.trim() : undefined,
      walletNumber: empPaymentType === 'MFS' ? empWalletNumber.trim() : undefined,
    };

    setEmployees((prev) => [newEmp, ...prev]);
    if (empFiles.length > 0) {
      const created: ClientAttachment[] = empFiles.map((f, idx) => ({
        id: `att-${Date.now()}-${idx}`,
        companyId: newEmp.companyCode,
        moduleKey: 'human-capital-hrm',
        recordId: newEmp.code,
        fileName: f.name,
        fileUrl: URL.createObjectURL(f),
        mimeType: f.type || 'application/octet-stream',
        fileSizeBytes: f.size,
        createdAt: newEmp.joinDate,
      }));
      setAttachments((prev) => [...created, ...prev]);
      setEmpFiles([]);
    }
    setSelectedEmpCode(newEmp.code);
    setEmpCode(`TEX-${1007 + employees.length}`);
    setEmpName('');
    setAddEmpOpen(false);
    showToast(
      `Employee ${newEmp.name} (${newEmp.code}) enrolled — Gross ${formatBdt(newEmp.grossBdt)}`,
      'success'
    );
  };

  const handleIssueAndPrint = () => {
    const ref = `HRF-2026-${String(issuedLog.length + 1).padStart(3, '0')}`;
    setIssuedLog((prev) => [
      {
        ref,
        date: new Date().toISOString().slice(0, 10),
        employee: `${selectedEmp.name} (${selectedEmp.code})`,
        type: selectedFormLabel,
        status: 'APPROVED',
      },
      ...prev,
    ]);
    showToast(`Issued ${ref} (${selectedFormLabel}) — launching A4 print preview`, 'success');
    setTimeout(() => window.print(), 150);
  };

  const empColumns: DataTableColumn<EmployeeRow>[] = [
    {
      key: 'code',
      header: 'Emp Code & HID',
      sortable: true,
      render: (r) => (
        <div>
          <div className="font-semibold text-[#1d1d1f]">{r.code}</div>
          <div className="font-mono text-[10px] text-slate-400">{r.barcodeUid}</div>
        </div>
      ),
      csvValue: (r) => r.code,
      footerTotal: (list) => `Headcount: ${list.length}`,
    },
    {
      key: 'name',
      header: 'Employee Name',
      sortable: true,
      render: (r) => (
        <div>
          <div className="font-semibold text-[#1d1d1f]">{r.name}</div>
          <div className="text-xs text-slate-500">
            {r.designation} · Grade {r.grade}
          </div>
        </div>
      ),
      csvValue: (r) => r.name,
    },
    {
      key: 'section',
      header: 'Entity / Section',
      sortable: true,
      render: (r) => (
        <div className="text-xs">
          <div className="font-semibold text-slate-700">{r.companyCode}</div>
          <div className="text-slate-500">
            {r.department} · {r.section}
          </div>
        </div>
      ),
      csvValue: (r) => `${r.companyCode} / ${r.section}`,
    },
    {
      key: 'basicBdt',
      header: 'Basic (BDT)',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.basicBdt,
      render: (r) => formatBdt(r.basicBdt),
      csvValue: (r) => r.basicBdt.toFixed(2),
      footerTotal: (list) => formatBdt(list.reduce((s, x) => s + x.basicBdt, 0)),
    },
    {
      key: 'grossBdt',
      header: '2023 Gross (BDT)',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.grossBdt,
      render: (r) => <span className="font-semibold text-[#0071e3]">{formatBdt(r.grossBdt)}</span>,
      csvValue: (r) => r.grossBdt.toFixed(2),
      footerTotal: (list) => formatBdt(list.reduce((s, x) => s + x.grossBdt, 0)),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (r) => (
        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
          {r.status}
        </span>
      ),
      csvValue: (r) => r.status,
    },
  ];

  if (viewEmp) {
    return (
      <EmployeeDetailsView
        employee={viewEmp}
        onBack={() => setViewEmp(null)}
        onUpdateEmployee={(updated) => {
          setEmployees((prev) =>
            prev.map((e) => (e.id === updated.id ? { ...e, ...updated } : e))
          );
          setViewEmp({ ...viewEmp, ...updated });
        }}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Sub-module Tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'DIRECTORY', label: `Employee Directory & Entry (${scopedEmployees.length})` },
              { id: 'PAYROLL', label: 'BD RMG 2023 Payroll Engine' },
              { id: 'HR_FORMS', label: 'English HR Forms Studio (A4)' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                activeTab === t.id
                  ? 'bg-[#0071e3] text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <button type="button" onClick={() => setAddEmpOpen(true)} className="erp-btn-primary text-xs">
          <UserPlus className="h-4 w-4" />
          Add New Employee
        </button>
      </div>

      {/* TAB 1: EMPLOYEE DIRECTORY & ENTRY */}
      {activeTab === 'DIRECTORY' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-blue-200 bg-blue-50/80 px-4 py-2.5 text-xs font-semibold text-[#0071e3]">
            <span className="inline-flex items-center gap-2">
              <ScanBarcode className="h-4 w-4" />
              USB HID Attendance Scanner Ready — Scan Employee Badge (e.g., HID-TEX-1001)
            </span>
            {lastScannedBadge && (
              <span className="rounded-lg bg-white px-2.5 py-1 font-mono text-[#1d1d1f]">
                Last Punch: {lastScannedBadge}
              </span>
            )}
          </div>

          <GlassCard showTrafficLights windowTitle="Employee Directory & Statutory Wage Registry">
            <div className="p-5">
              <DataTable
                rows={scopedEmployees}
                columns={empColumns}
                exportFilename="enterprise_employee_directory"
                categoryAccessor={(r) => r.department}
                typeAccessor={(r) => r.section}
                statusAccessor={(r) => r.status}
                dateAccessor={(r) => r.joinDate}
                searchAccessor={(r) => `${r.code} ${r.name} ${r.designation} ${r.section} ${r.barcodeUid}`}
                onViewClick={(r) => setViewEmp(r)}
                toolbarRight={
                  <button type="button" onClick={() => setAddEmpOpen(true)} className="erp-btn-primary">
                    <Plus className="h-4 w-4" />
                    Add Employee
                  </button>
                }
              />
            </div>
          </GlassCard>
        </div>
      )}

      {/* TAB 2 & 3: PAYROLL ENGINE & ENGLISH HR FORMS */}
      {(activeTab === 'PAYROLL' || activeTab === 'HR_FORMS') && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Bangladesh RMG Payroll Engine */}
          <GlassCard
            showTrafficLights
            windowTitle="Bangladesh RMG Labour Law & Payroll Engine"
            headerRight={
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => switchPolicy('BD_RMG_2023')}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                    policyCode === 'BD_RMG_2023'
                      ? 'bg-[#0071e3] text-white'
                      : 'border border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  2023 Gazette
                </button>
                <button
                  type="button"
                  onClick={() => switchPolicy('BD_RMG_2018')}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                    policyCode === 'BD_RMG_2018'
                      ? 'bg-[#0071e3] text-white'
                      : 'border border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  2018 Legacy
                </button>
              </div>
            }
          >
            <div className="space-y-4 p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Basic Salary (BDT)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={basicOverride}
                    onChange={(e) => setBasicOverride(Number(e.target.value) || 0)}
                    className="erp-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Overtime Hours ((Basic / 208) × 2 × hrs)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    value={otHours}
                    onChange={(e) => setOtHours(Number(e.target.value) || 0)}
                    className="erp-input"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-xs font-semibold text-slate-700">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={includeHouseRent}
                    onChange={(e) => setIncludeHouseRent(e.target.checked)}
                  />
                  House Rent ({policy.houseRentPct}%)
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={includeMedical}
                    onChange={(e) => setIncludeMedical(e.target.checked)}
                  />
                  Medical ({policy.medicalBdt})
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={includeConveyance}
                    onChange={(e) => setIncludeConveyance(e.target.checked)}
                  />
                  Conveyance ({policy.conveyanceBdt})
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={includeFood}
                    onChange={(e) => setIncludeFood(e.target.checked)}
                  />
                  Food ({policy.foodBdt})
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={includeAttendanceBonus}
                    onChange={(e) => setIncludeAttendanceBonus(e.target.checked)}
                  />
                  Attendance Bonus ({policy.attendanceBonusBdt})
                </label>
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-sm">
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="px-3.5 py-2.5 text-slate-600">Basic Salary</td>
                      <td className="px-3.5 py-2.5 text-right font-semibold tabular-nums">
                        {formatBdt(breakdown.basicBdt)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3.5 py-2.5 text-slate-600">
                        House Rent ({policy.houseRentPct}% of Basic)
                      </td>
                      <td className="px-3.5 py-2.5 text-right tabular-nums">
                        {formatBdt(breakdown.houseRentBdt)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3.5 py-2.5 text-slate-600">Medical Allowance</td>
                      <td className="px-3.5 py-2.5 text-right tabular-nums">
                        {formatBdt(breakdown.medicalBdt)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3.5 py-2.5 text-slate-600">Conveyance Allowance</td>
                      <td className="px-3.5 py-2.5 text-right tabular-nums">
                        {formatBdt(breakdown.conveyanceBdt)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3.5 py-2.5 text-slate-600">Food Allowance</td>
                      <td className="px-3.5 py-2.5 text-right tabular-nums">
                        {formatBdt(breakdown.foodBdt)}
                      </td>
                    </tr>
                    <tr className="bg-blue-50/70">
                      <td className="px-3.5 py-2.5 font-semibold text-[#1d1d1f]">
                        Statutory Gross{' '}
                        <span
                          className={`ml-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            breakdown.meetsStatutoryMin
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          Min {policy.statutoryMinGrossBdt.toLocaleString()} BDT
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-bold tabular-nums">
                        {formatBdt(breakdown.grossBdt)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3.5 py-2.5 text-slate-600">
                        Overtime Pay ({otHours} hrs @ {formatBdt(breakdown.otRateBdt)}/hr)
                      </td>
                      <td className="px-3.5 py-2.5 text-right tabular-nums">
                        {formatBdt(breakdown.otPayBdt)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3.5 py-2.5 text-slate-600">Attendance Bonus</td>
                      <td className="px-3.5 py-2.5 text-right tabular-nums">
                        {formatBdt(breakdown.attendanceBonusBdt)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3.5 py-2.5 text-slate-600">Maternity Leave Entitlement</td>
                      <td className="px-3.5 py-2.5 text-right text-xs font-semibold text-[#0071e3]">
                        {policy.maternityDays} days ({policy.maternityPreDays} pre +{' '}
                        {policy.maternityPostDays} post)
                      </td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-slate-200 bg-slate-50 font-bold">
                      <td className="px-3.5 py-3 text-[#1d1d1f]">
                        NET PAYABLE (Gross + OT + Bonus)
                      </td>
                      <td className="px-3.5 py-3 text-right text-base text-[#0071e3] tabular-nums">
                        {formatBdt(breakdown.netPayableBdt)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </GlassCard>

          {/* English-Only A4 Printable HR Forms Studio */}
          <GlassCard
            showTrafficLights
            windowTitle="English HR Forms & Letters Studio (A4 Printable)"
            headerRight={
              <button type="button" onClick={handleIssueAndPrint} className="erp-btn-primary py-1.5 text-xs">
                <Printer className="h-3.5 w-3.5" />
                Issue &amp; Print A4
              </button>
            }
          >
            <div className="space-y-4 p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Letter / Form Template
                  </label>
                  <select
                    value={selectedFormType}
                    onChange={(e) => setSelectedFormType(e.target.value)}
                    className="erp-input"
                  >
                    {HR_FORM_TYPES.map((f) => (
                      <option key={f.key} value={f.key}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Employee</label>
                  <select
                    value={selectedEmpCode}
                    onChange={(e) => setSelectedEmpCode(e.target.value)}
                    className="erp-input"
                  >
                    {employees.map((e) => (
                      <option key={e.code} value={e.code}>
                        {e.name} ({e.code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="print-a4 rounded-xl border border-slate-300 bg-white p-6 font-serif text-sm leading-relaxed text-slate-900 shadow-sm">
                <div className="flex items-start justify-between border-b-2 border-[#1d1d1f] pb-3">
                  <div>
                    <div className="font-sans text-sm font-bold">ENTERPRISE TEXTILES LTD.</div>
                    <div className="font-sans text-[11px] text-slate-500">
                      Plot 42-48, Gazipur Industrial Zone, Dhaka, Bangladesh
                    </div>
                  </div>
                  <div className="text-right font-sans text-[11px] text-slate-600">
                    <div>Date: {new Date().toISOString().slice(0, 10)}</div>
                    <div>Ref: HRF-2026-{String(issuedLog.length + 1).padStart(3, '0')}</div>
                  </div>
                </div>

                <h4 className="my-4 text-center font-sans text-sm font-bold uppercase underline">
                  {selectedFormLabel}
                </h4>

                <p className="mb-3 text-xs leading-6">
                  This is to formally record that <strong>{selectedEmp.name}</strong> (Employee ID:{' '}
                  <strong>{selectedEmp.code}</strong>, Designation:{' '}
                  <strong>{selectedEmp.designation}</strong>, Section:{' '}
                  <strong>{selectedEmp.section}</strong>, Grade: <strong>{selectedEmp.grade}</strong>)
                  is governed under the Bangladesh RMG Labour Law 2023 Gazette statutory wage policy.
                </p>
                <p className="text-xs leading-6">
                  Current Statutory Basic Salary: <strong>{formatBdt(selectedEmp.basicBdt)}</strong>{' '}
                  (Gross: <strong>{formatBdt(selectedEmp.grossBdt)}</strong>). This official
                  English-only HR document is issued for statutory compliance and verification.
                </p>

                <div className="mt-8 flex justify-between font-sans text-[11px] text-slate-700">
                  <div>
                    _______________________
                    <br />
                    Employee Signature
                  </div>
                  <div className="text-right">
                    _______________________
                    <br />
                    HR &amp; Compliance Manager
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-bold text-slate-600">
                  Issued Forms Log ({issuedLog.length})
                </div>
                {issuedLog.map((item) => (
                  <div
                    key={item.ref}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs"
                  >
                    <span>
                      <strong>{item.ref}</strong> · {item.type} — {item.employee}
                    </span>
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </GlassCard>
        </div>
      )}

      {/* Add New Employee Modal */}
      <Modal
        open={addEmpOpen}
        title="Enroll New Employee (BD RMG 2023 Statutory Structure)"
        subtitle="Automatically generates HID barcode UID and calculates 2023 statutory gross salary"
        onClose={() => setAddEmpOpen(false)}
      >
        <form onSubmit={handleAddEmployee} className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Employee Code</label>
              <input value={empCode} onChange={(e) => setEmpCode(e.target.value)} className="erp-input" required />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Full Name</label>
              <input
                value={empName}
                onChange={(e) => setEmpName(e.target.value)}
                placeholder="e.g., Farida Yasmin"
                className="erp-input"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Designation</label>
              <input value={empDesignation} onChange={(e) => setEmpDesignation(e.target.value)} className="erp-input" required />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Department</label>
              <input value={empDepartment} onChange={(e) => setEmpDepartment(e.target.value)} className="erp-input" required />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Production Section</label>
              <select value={empSection} onChange={(e) => setEmpSection(e.target.value)} className="erp-input">
                {['SPINNING', 'KNITTING', 'DYEING', 'CUTTING', 'PRINTING', 'EMBROIDERY', 'SEWING', 'FINISHING', 'ADMIN'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Grade</label>
              <select value={empGrade} onChange={(e) => setEmpGrade(e.target.value)} className="erp-input">
                {['G1', 'G2', 'G3', 'G4', 'E1', 'E2'].map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Blood Group</label>
              <select value={empBlood} onChange={(e) => setEmpBlood(e.target.value)} className="erp-input">
                {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Basic Salary (BDT)</label>
              <input
                type="number"
                min={4100}
                value={empBasic}
                onChange={(e) => setEmpBasic(Number(e.target.value) || 0)}
                className="erp-input"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Mobile Phone</label>
              <input value={empPhone} onChange={(e) => setEmpPhone(e.target.value)} className="erp-input" required />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Payment Type</label>
              <select
                value={empPaymentType}
                onChange={(e) => setEmpPaymentType(e.target.value as 'CASH' | 'BANK' | 'MFS')}
                className="erp-input"
              >
                <option value="CASH">Cash</option>
                <option value="BANK">Bank</option>
                <option value="MFS">MFS</option>
              </select>
            </div>
            {empPaymentType === 'BANK' && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Bank Account Number
                </label>
                <input
                  value={empBankAccount}
                  onChange={(e) => setEmpBankAccount(e.target.value)}
                  placeholder="e.g., 10293847561201"
                  className="erp-input font-mono"
                  required
                />
              </div>
            )}
            {empPaymentType === 'MFS' && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Wallet Number
                </label>
                <input
                  value={empWalletNumber}
                  onChange={(e) => setEmpWalletNumber(e.target.value)}
                  placeholder="e.g., 01711-000000 (bKash / Nagad / Rocket)"
                  className="erp-input font-mono"
                  required
                />
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Attach NID / Photo / Appointment Docs (PDF / Image)
            </label>
            <input
              type="file"
              multiple
              onChange={(e) => setEmpFiles(Array.from(e.target.files || []))}
              className="erp-input"
            />
          </div>

          <div className="rounded-xl bg-blue-50/80 px-3.5 py-2.5 text-xs font-semibold text-[#0071e3]">
            Auto-Computed 2023 Statutory Gross: {formatBdt(Math.round(empBasic + empBasic * 0.5 + 750 + 450 + 1250))} · HID Badge: HID-{empCode.toUpperCase()}
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => setAddEmpOpen(false)} className="erp-btn-secondary">
              Cancel
            </button>
            <button type="submit" className="erp-btn-primary">
              Enroll Employee
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
