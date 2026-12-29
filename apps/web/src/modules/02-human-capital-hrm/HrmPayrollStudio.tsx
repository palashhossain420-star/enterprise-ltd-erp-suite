import { CheckCircle2, Download, Landmark, Printer, ScanBarcode, Smartphone, UserPlus, Wallet } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { ClientAttachment } from '../../components/AttachmentDrawerModal';
import { DataTable, DataTableColumn } from '../../components/DataTable';
import { GlassCard } from '../../components/GlassCard';
import { useErp } from '../../store/ErpContext';
import { formatBdt } from '../../utils/currency';
import { exportRowsToCsv } from '../../utils/csvExport';
import { useHidBarcodeScanner } from '../../utils/hidScanner';
import { BD_RMG_POLICIES, computeBdPayroll } from '../../utils/payroll';
import { EmployeeDetailRecord, EmployeeDetailsView } from './EmployeeDetailsView';
import { EnrollEmployeeModal } from './EnrollEmployeeModal';

type HrmTab = 'DIRECTORY' | 'PAYROLL' | 'DISBURSEMENT' | 'HR_FORMS';
type PayrollRunStatus = 'DRAFT' | 'CHECKED' | 'APPROVED' | 'POSTED';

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
  {
    id: 'emp-1',
    code: 'TEX-1001',
    barcodeUid: 'HID-TEX-1001',
    biometricDeviceId: '1145',
    companyCode: 'ENT-TEX',
    name: 'Salma Akter',
    designation: 'Senior Sewing Operator',
    department: 'Production',
    section: 'SEWING',
    grade: 'G3',
    joinDate: '2022-03-10',
    bloodGroup: 'O+',
    phone: '+8801711001001',
    basicBdt: 7800,
    grossBdt: 14150,
    status: 'ACTIVE',
    paymentType: 'MFS',
    walletNumber: '01711001001',
    division: 'Dhaka',
    district: 'Gazipur',
    upazilaThana: 'Tongi',
    location: 'Tongi, Gazipur, Dhaka',
    dailyStatus: 'Present · 08:02',
  },
  {
    id: 'emp-2',
    code: 'TEX-1002',
    barcodeUid: 'HID-TEX-1002',
    biometricDeviceId: '1146',
    companyCode: 'ENT-TEX',
    name: 'Rashedul Islam',
    designation: 'Junior Sewing Operator',
    department: 'Production',
    section: 'SEWING',
    grade: 'G4',
    joinDate: '2024-01-15',
    bloodGroup: 'B+',
    phone: '+8801711001002',
    basicBdt: 6700,
    grossBdt: 12500,
    status: 'ACTIVE',
    paymentType: 'MFS',
    walletNumber: '01711001002',
    division: 'Dhaka',
    district: 'Gazipur',
    upazilaThana: 'Gazipur Sadar',
    location: 'Gazipur Sadar, Gazipur, Dhaka',
    dailyStatus: 'Present · 08:05',
  },
  {
    id: 'emp-3',
    code: 'TEX-1003',
    barcodeUid: 'HID-TEX-1003',
    biometricDeviceId: '1147',
    companyCode: 'ENT-TEX',
    name: 'Momena Begum',
    designation: 'Master Cutting Operator',
    department: 'Production',
    section: 'CUTTING',
    grade: 'G2',
    joinDate: '2021-06-01',
    bloodGroup: 'A+',
    phone: '+8801711001003',
    basicBdt: 8400,
    grossBdt: 15050,
    status: 'ACTIVE',
    paymentType: 'BANK',
    bankAccountNumber: '105-204-0041103',
    division: 'Dhaka',
    district: 'Dhaka',
    upazilaThana: 'Savar',
    location: 'Savar, Dhaka',
    dailyStatus: 'Present · 07:58',
  },
  {
    id: 'emp-4',
    code: 'TEX-1004',
    barcodeUid: 'HID-TEX-1004',
    biometricDeviceId: '1148',
    companyCode: 'ENT-TEX',
    name: 'Sohel Mia',
    designation: 'Knitting Technician',
    department: 'Production',
    section: 'KNITTING',
    grade: 'G3',
    joinDate: '2023-02-20',
    bloodGroup: 'AB+',
    phone: '+8801711001004',
    basicBdt: 7200,
    grossBdt: 13250,
    status: 'ACTIVE',
    paymentType: 'CASH',
    division: 'Mymensingh',
    district: 'Mymensingh',
    upazilaThana: 'Bhaluka',
    location: 'Bhaluka, Mymensingh',
    dailyStatus: 'Present · 08:10',
  },
  {
    id: 'emp-5',
    code: 'TEX-1005',
    barcodeUid: 'HID-TEX-1005',
    biometricDeviceId: '1149',
    companyCode: 'ENT-TEX',
    name: 'Taslima Khatun',
    designation: 'Quality Finishing Lead',
    department: 'Production',
    section: 'FINISHING',
    grade: 'G2',
    joinDate: '2020-09-12',
    bloodGroup: 'O-',
    phone: '+8801711001005',
    basicBdt: 8000,
    grossBdt: 14450,
    status: 'ACTIVE',
    paymentType: 'BANK',
    bankAccountNumber: '105-204-0041105',
    division: 'Dhaka',
    district: 'Narayanganj',
    upazilaThana: 'Fatullah',
    location: 'Fatullah, Narayanganj, Dhaka',
    dailyStatus: 'Present · 08:01',
  },
  {
    id: 'emp-6',
    code: 'STL-2001',
    barcodeUid: 'HID-STL-2001',
    biometricDeviceId: '1150',
    companyCode: 'ENT-STL',
    name: 'Jahangir Alam',
    designation: 'Furnace Shift Engineer',
    department: 'Smelting',
    section: 'PLANT',
    grade: 'E2',
    joinDate: '2021-11-05',
    bloodGroup: 'A-',
    phone: '+8801711002001',
    basicBdt: 24000,
    grossBdt: 40500,
    status: 'ACTIVE',
    paymentType: 'BANK',
    bankAccountNumber: '201-880-0092001',
    division: 'Chattogram',
    district: 'Chattogram',
    upazilaThana: 'Sitakunda',
    location: 'Sitakunda, Chattogram',
    dailyStatus: 'Present · 07:55',
  },
];

function resolveInitialTab(submodule?: string): HrmTab {
  if (!submodule) return 'DIRECTORY';
  const s = submodule.toLowerCase();
  if (s.includes('disburse') || s.includes('bank') || s.includes('sheet')) return 'DISBURSEMENT';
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
  const [addEmpOpen, setAddEmpOpen] = useState(false);
  const [lastScannedBadge, setLastScannedBadge] = useState<string | null>(null);

  // Batch Payroll Run & Bank/MFS Disbursement State
  const [payrollMonth, setPayrollMonth] = useState('2026-04');
  const [channelFilter, setChannelFilter] = useState<'ALL' | 'BANK' | 'MFS' | 'CASH'>('ALL');
  const [runStatus, setRunStatus] = useState<PayrollRunStatus>('DRAFT');
  const [otHoursByEmp, setOtHoursByEmp] = useState<Record<string, number>>({
    'emp-1': 16,
    'emp-2': 12,
    'emp-3': 10,
    'emp-4': 14,
    'emp-5': 8,
    'emp-6': 0,
  });

  // Auto-generated next Employee Code & next Biometric Device ID (e.g., last 1150 -> next 1151)
  const nextEmployeeCode = useMemo(() => {
    const prefix = activeCompany.isGroup ? 'EMP' : activeCompany.code.replace('ENT-', '');
    const maxNum = employees.reduce((max, emp) => {
      const m = emp.code.match(/(\d+)$/);
      const num = m ? Number(m[1]) : 1000;
      return num > max && num < 2000 ? num : max;
    }, 1005);
    return `${prefix}-${maxNum + 1}`;
  }, [employees, activeCompany]);

  const nextBiometricId = useMemo(() => {
    const maxBio = employees.reduce((max, emp) => {
      const num = Number(String(emp.biometricDeviceId || '').replace(/\D/g, ''));
      return Number.isFinite(num) && num > max ? num : max;
    }, 1150);
    return String(maxBio + 1);
  }, [employees]);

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
      (e) =>
        e.barcodeUid.toLowerCase() === barcode.toLowerCase() ||
        e.code.toLowerCase() === barcode.toLowerCase() ||
        (e.biometricDeviceId && e.biometricDeviceId === barcode)
    );
    if (found) {
      const nowTime = new Date().toTimeString().slice(0, 5);
      setEmployees((prev) =>
        prev.map((e) => (e.id === found.id ? { ...e, dailyStatus: `Present · ${nowTime}` } : e))
      );
    }
    showToast(
      found
        ? `Attendance Punch Recorded: ${found.name} (${found.code} · Bio #${found.biometricDeviceId || '—'})`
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

  const handleEnrollEmployee = (newEmp: EmployeeDetailRecord, files: File[]) => {
    if (activeRole.code === 'AUDITOR') {
      showToast('RBAC Guard: Auditor role is read-only.', 'error');
      return;
    }
    setEmployees((prev) => [newEmp, ...prev]);
    if (files.length > 0) {
      const created: ClientAttachment[] = files.map((f, idx) => ({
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
    }
    setSelectedEmpCode(newEmp.code);
    setAddEmpOpen(false);
    showToast(
      `Employee ${newEmp.name} (${newEmp.code}) enrolled · Biometric ID ${newEmp.biometricDeviceId} · Gross ${formatBdt(newEmp.grossBdt)}`,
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
      key: 'biometricDeviceId',
      header: 'Bio ID & Payment',
      sortable: true,
      render: (r) => (
        <div className="text-xs">
          <div className="font-mono font-semibold text-[#1d1d1f]">
            Bio #{r.biometricDeviceId || '—'}
          </div>
          <div className="mt-0.5 flex items-center gap-1 text-[10px] text-slate-500">
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-700">
              {r.paymentType || 'CASH'}
            </span>
            <span className="truncate font-mono">
              {r.paymentType === 'BANK'
                ? r.bankAccountNumber || 'Bank'
                : r.paymentType === 'MFS'
                  ? r.walletNumber || 'MFS'
                  : 'Counter'}
            </span>
          </div>
        </div>
      ),
      csvValue: (r) => `${r.biometricDeviceId || ''} / ${r.paymentType || 'CASH'}`,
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
        <div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              r.status === 'ACTIVE'
                ? 'bg-emerald-50 text-emerald-700'
                : r.status === 'ON_LEAVE'
                  ? 'bg-amber-50 text-amber-700'
                  : 'bg-rose-50 text-rose-700'
            }`}
          >
            {r.status}
          </span>
          {r.dailyStatus && (
            <div className="mt-0.5 text-[10px] text-slate-400">{r.dailyStatus}</div>
          )}
        </div>
      ),
      csvValue: (r) => r.status,
    },
  ];

  // Batch Monthly Payroll & Bank/MFS Disbursement rows
  const disbursementRows = useMemo(() => {
    const activeList = scopedEmployees.filter((e) => {
      const ch = e.paymentType || 'CASH';
      return channelFilter === 'ALL' ? true : ch === channelFilter;
    });
    return activeList.map((emp) => {
      const empOtHours = otHoursByEmp[emp.id] ?? 0;
      const calc = computeBdPayroll({
        policy,
        basicOverride: emp.basicBdt,
        otHours: empOtHours,
        includeHouseRent: true,
        includeMedical: true,
        includeConveyance: true,
        includeFood: true,
        includeAttendanceBonus: emp.status === 'ACTIVE',
      });
      const channel = emp.paymentType || 'CASH';
      const accountOrWallet =
        channel === 'BANK'
          ? emp.bankAccountNumber || 'Pending Bank A/C'
          : channel === 'MFS'
            ? emp.walletNumber || emp.phone
            : 'Factory Cash Counter';
      return {
        emp,
        channel,
        accountOrWallet,
        otHours: empOtHours,
        otPayBdt: calc.otPayBdt,
        attendanceBonusBdt: calc.attendanceBonusBdt,
        grossBdt: calc.grossBdt,
        netPayableBdt: calc.netPayableBdt,
      };
    });
  }, [scopedEmployees, channelFilter, otHoursByEmp, policy]);

  const disbursementTotals = useMemo(() => {
    return disbursementRows.reduce(
      (acc, row) => {
        acc.gross += row.grossBdt;
        acc.otPay += row.otPayBdt;
        acc.bonus += row.attendanceBonusBdt;
        acc.net += row.netPayableBdt;
        if (row.channel === 'BANK') acc.bank += row.netPayableBdt;
        else if (row.channel === 'MFS') acc.mfs += row.netPayableBdt;
        else acc.cash += row.netPayableBdt;
        return acc;
      },
      { gross: 0, otPay: 0, bonus: 0, net: 0, bank: 0, mfs: 0, cash: 0 }
    );
  }, [disbursementRows]);

  const handleAdvancePayrollRun = () => {
    if (activeRole.code === 'AUDITOR') {
      showToast('RBAC Guard: Auditor role cannot advance payroll runs.', 'error');
      return;
    }
    const order: PayrollRunStatus[] = ['DRAFT', 'CHECKED', 'APPROVED', 'POSTED'];
    const idx = order.indexOf(runStatus);
    if (idx < order.length - 1) {
      const next = order[idx + 1];
      setRunStatus(next);
      showToast(
        `Payroll Run ${payrollMonth} transitioned ${runStatus} → ${next} (Maker-Checker audit logged).`,
        'success'
      );
    }
  };

  const handleExportDisbursementCsv = () => {
    exportRowsToCsv(
      `payroll_disbursement_${payrollMonth}_${channelFilter.toLowerCase()}`,
      disbursementRows,
      [
        { header: 'Payroll Month', accessor: () => payrollMonth },
        { header: 'Run Status', accessor: () => runStatus },
        { header: 'Employee Code', accessor: (r) => r.emp.code },
        { header: 'Biometric ID', accessor: (r) => r.emp.biometricDeviceId || '' },
        { header: 'Employee Name', accessor: (r) => r.emp.name },
        { header: 'Entity', accessor: (r) => r.emp.companyCode },
        { header: 'Payment Type', accessor: (r) => r.channel },
        { header: 'Account / Wallet No', accessor: (r) => r.accountOrWallet },
        { header: 'Gross (BDT)', accessor: (r) => r.grossBdt.toFixed(2) },
        { header: 'OT Hours', accessor: (r) => r.otHours },
        { header: 'OT Pay (BDT)', accessor: (r) => r.otPayBdt.toFixed(2) },
        { header: 'Attendance Bonus (BDT)', accessor: (r) => r.attendanceBonusBdt.toFixed(2) },
        { header: 'Net Payable (BDT)', accessor: (r) => r.netPayableBdt.toFixed(2) },
      ]
    );
    showToast(
      `Exported ${disbursementRows.length} payroll disbursement rows (${payrollMonth} · ${channelFilter}).`,
      'success'
    );
  };

  if (viewEmp) {
    return (
      <EmployeeDetailsView
        key={viewEmp.id}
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
              { id: 'DISBURSEMENT', label: `Monthly Payroll Run & Bank/MFS Sheet` },
              { id: 'PAYROLL', label: 'BD RMG 2023 Payroll Simulator' },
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
      </div>

      {/* TAB 2: BATCH MONTHLY PAYROLL RUN & BANK/MFS DISBURSEMENT SHEET */}
      {activeTab === 'DISBURSEMENT' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Bank Transfer Advice</span>
                <Landmark className="h-4 w-4 text-[#0071e3]" />
              </div>
              <div className="mt-2 text-xl font-bold text-[#1d1d1f] tabular-nums">
                {formatBdt(disbursementTotals.bank)}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-400">EFT / BEFTN salary batch</div>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>MFS Disbursement</span>
                <Smartphone className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="mt-2 text-xl font-bold text-[#1d1d1f] tabular-nums">
                {formatBdt(disbursementTotals.mfs)}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-400">bKash / Nagad / Rocket wallets</div>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Cash Counter Envelope</span>
                <Wallet className="h-4 w-4 text-amber-600" />
              </div>
              <div className="mt-2 text-xl font-bold text-[#1d1d1f] tabular-nums">
                {formatBdt(disbursementTotals.cash)}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-400">Factory pay desk cash sheet</div>
            </div>
            <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold text-[#0071e3]">
                <span>Total Net Payable ({disbursementRows.length})</span>
                <CheckCircle2 className="h-4 w-4 text-[#0071e3]" />
              </div>
              <div className="mt-2 text-xl font-bold text-[#0071e3] tabular-nums">
                {formatBdt(disbursementTotals.net)}
              </div>
              <div className="mt-0.5 text-[11px] font-semibold text-slate-600">
                Pipeline: {runStatus} · {policy.label}
              </div>
            </div>
          </div>

          <GlassCard
            showTrafficLights
            windowTitle={`Monthly Payroll Run & Bank/MFS Disbursement Sheet — ${payrollMonth}`}
            headerRight={
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  runStatus === 'POSTED'
                    ? 'bg-emerald-100 text-emerald-700'
                    : runStatus === 'APPROVED'
                      ? 'bg-blue-100 text-[#0071e3]'
                      : runStatus === 'CHECKED'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-100 text-slate-600'
                }`}
              >
                {runStatus}
              </span>
            }
          >
            <div className="space-y-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="month"
                    value={payrollMonth}
                    onChange={(e) => {
                      setPayrollMonth(e.target.value);
                      setRunStatus('DRAFT');
                    }}
                    className="erp-input w-auto text-base sm:text-xs"
                  />
                  {(['ALL', 'BANK', 'MFS', 'CASH'] as const).map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => setChannelFilter(ch)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                        channelFilter === ch
                          ? 'bg-[#1d1d1f] text-white'
                          : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {ch === 'ALL' ? 'All Channels' : ch}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportDisbursementCsv}
                    className="erp-btn-secondary"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export Bank/MFS CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      showToast(`Launching A4 Payroll Sheet for ${payrollMonth}`, 'info');
                      window.print();
                    }}
                    className="erp-btn-secondary"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Print Sheet
                  </button>
                  {runStatus !== 'POSTED' && (
                    <button
                      type="button"
                      onClick={handleAdvancePayrollRun}
                      className="erp-btn-primary"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {runStatus === 'DRAFT'
                        ? 'Submit to Checked'
                        : runStatus === 'CHECKED'
                          ? 'Approve Payroll Run'
                          : 'Post to GL & Disburse'}
                    </button>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200/80">
                <table className="w-full min-w-[820px] text-left text-xs">
                  <thead className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-3.5 py-2.5">Employee</th>
                      <th className="px-3.5 py-2.5">Channel &amp; Account / Wallet</th>
                      <th className="px-3.5 py-2.5 text-right">Gross (BDT)</th>
                      <th className="px-3.5 py-2.5 text-right">OT Hrs</th>
                      <th className="px-3.5 py-2.5 text-right">OT Pay</th>
                      <th className="px-3.5 py-2.5 text-right">Att. Bonus</th>
                      <th className="px-3.5 py-2.5 text-right">Net Payable</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {disbursementRows.map((row) => (
                      <tr key={row.emp.id} className="hover:bg-slate-50/60">
                        <td className="px-3.5 py-2.5">
                          <div className="font-semibold text-[#1d1d1f]">{row.emp.name}</div>
                          <div className="font-mono text-[10px] text-slate-400">
                            {row.emp.code} · Bio #{row.emp.biometricDeviceId || '—'}
                          </div>
                        </td>
                        <td className="px-3.5 py-2.5">
                          <span className="inline-flex rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                            {row.channel}
                          </span>
                          <div className="mt-0.5 font-mono text-[11px] text-slate-600">
                            {row.accountOrWallet}
                          </div>
                        </td>
                        <td className="px-3.5 py-2.5 text-right tabular-nums">
                          {formatBdt(row.grossBdt)}
                        </td>
                        <td className="px-3.5 py-2.5 text-right">
                          <input
                            type="number"
                            min={0}
                            max={200}
                            disabled={runStatus === 'POSTED'}
                            value={row.otHours}
                            onChange={(e) =>
                              setOtHoursByEmp((prev) => ({
                                ...prev,
                                [row.emp.id]: Math.max(0, Math.min(200, Number(e.target.value) || 0)),
                              }))
                            }
                            className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-right text-base font-semibold tabular-nums sm:text-xs"
                          />
                        </td>
                        <td className="px-3.5 py-2.5 text-right tabular-nums">
                          {formatBdt(row.otPayBdt)}
                        </td>
                        <td className="px-3.5 py-2.5 text-right text-emerald-700 tabular-nums">
                          {formatBdt(row.attendanceBonusBdt)}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-bold text-[#0071e3] tabular-nums">
                          {formatBdt(row.netPayableBdt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="border-t border-slate-200 bg-slate-50/80 font-bold text-[#1d1d1f]">
                    <tr>
                      <td className="px-3.5 py-2.5" colSpan={2}>
                        Total ({disbursementRows.length} Employees)
                      </td>
                      <td className="px-3.5 py-2.5 text-right tabular-nums">
                        {formatBdt(disbursementTotals.gross)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right tabular-nums">—</td>
                      <td className="px-3.5 py-2.5 text-right tabular-nums">
                        {formatBdt(disbursementTotals.otPay)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right text-emerald-700 tabular-nums">
                        {formatBdt(disbursementTotals.bonus)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right text-[#0071e3] tabular-nums">
                        {formatBdt(disbursementTotals.net)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </GlassCard>
        </div>
      )}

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
                    <UserPlus className="h-4 w-4" />
                    Add New Employee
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

      {/* Full Enroll New Employee Modal with Auto Code, Auto Biometric ID, Dropdowns & 64-District BD Geo Auto-Search */}
      <EnrollEmployeeModal
        open={addEmpOpen}
        onClose={() => setAddEmpOpen(false)}
        nextEmployeeCode={nextEmployeeCode}
        nextBiometricId={nextBiometricId}
        companyCode={activeCompany.isGroup ? 'ENT-TEX' : activeCompany.code}
        onEnroll={handleEnrollEmployee}
      />
    </div>
  );
};
