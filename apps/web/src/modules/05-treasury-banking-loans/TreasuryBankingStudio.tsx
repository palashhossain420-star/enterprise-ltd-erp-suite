import { CheckCircle2, Plus } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { DataTable, DataTableColumn } from '../../components/DataTable';
import { GlassCard } from '../../components/GlassCard';
import { useErp } from '../../store/ErpContext';
import { formatMoney } from '../../utils/currency';

type InstrumentType = 'LTR' | 'EDF' | 'OD_CC' | 'FDR' | 'PDC_CHEQUE';

interface TreasuryRow {
  id: string;
  instrumentNo: string;
  instrumentType: InstrumentType;
  companyCode: string;
  bankName: string;
  principalUsd: number;
  interestPct: number;
  issueDate: string;
  maturityDate: string;
  status: 'DRAFT' | 'APPROVED' | 'POSTED';
}

const INITIAL_TREASURY: TreasuryRow[] = [
  { id: 't1', instrumentNo: 'EDF-2026-0192', instrumentType: 'EDF', companyCode: 'ENT-TEX', bankName: 'Standard Chartered Bank — Gulshan', principalUsd: 420000, interestPct: 4.5, issueDate: '2026-03-01', maturityDate: '2026-08-28', status: 'POSTED' },
  { id: 't2', instrumentNo: 'LTR-2026-0408', instrumentType: 'LTR', companyCode: 'ENT-STL', bankName: 'HSBC Bangladesh — Agrabad', principalUsd: 310000, interestPct: 9.25, issueDate: '2026-03-15', maturityDate: '2026-06-15', status: 'APPROVED' },
  { id: 't3', instrumentNo: 'FDR-2026-0091', instrumentType: 'FDR', companyCode: 'ENT-TEX', bankName: 'City Bank PLC — Corporate', principalUsd: 550000, interestPct: 8.75, issueDate: '2026-01-10', maturityDate: '2027-01-10', status: 'POSTED' },
  { id: 't4', instrumentNo: 'PDC-2026-7742', instrumentType: 'PDC_CHEQUE', companyCode: 'ENT-LOG', bankName: 'BRAC Bank — Chattogram Port', principalUsd: 48500, interestPct: 0, issueDate: '2026-04-12', maturityDate: '2026-05-05', status: 'APPROVED' },
];

export const TreasuryBankingStudio: React.FC = () => {
  const { activeCompany, currency, fxRateUsdBdt, activeRole, showToast } = useErp();
  const [rows, setRows] = useState<TreasuryRow[]>(INITIAL_TREASURY);
  const [instType, setInstType] = useState<InstrumentType>('EDF');
  const [bankName, setBankName] = useState('Standard Chartered Bank — Gulshan');
  const [principalUsd, setPrincipalUsd] = useState(125000);
  const [interestPct, setInterestPct] = useState(4.5);

  const scopedRows = useMemo(
    () => (activeCompany.isGroup ? rows : rows.filter((r) => r.companyCode === activeCompany.code)),
    [rows, activeCompany]
  );

  const summary = useMemo(() => {
    const totalExposure = scopedRows
      .filter((r) => r.instrumentType !== 'FDR')
      .reduce((s, r) => s + r.principalUsd, 0);
    const totalFdr = scopedRows
      .filter((r) => r.instrumentType === 'FDR')
      .reduce((s, r) => s + r.principalUsd, 0);
    return { totalExposure, totalFdr };
  }, [scopedRows]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeRole.code === 'AUDITOR') {
      showToast('RBAC Guard: Auditor role is read-only.', 'error');
      return;
    }
    const prefix = instType === 'PDC_CHEQUE' ? 'PDC' : instType;
    const instrumentNo = `${prefix}-2026-${Math.floor(1000 + Math.random() * 8999)}`;
    setRows((prev) => [
      {
        id: `t-${Date.now()}`,
        instrumentNo,
        instrumentType: instType,
        companyCode: activeCompany.isGroup ? 'ENT-TEX' : activeCompany.code,
        bankName: bankName.trim(),
        principalUsd: Number(principalUsd) || 0,
        interestPct: Number(interestPct) || 0,
        issueDate: new Date().toISOString().slice(0, 10),
        maturityDate: '2026-09-30',
        status: 'DRAFT',
      },
      ...prev,
    ]);
    showToast(`Registered ${instrumentNo} (${instType}) in Treasury Ledger.`, 'success');
  };

  const columns: DataTableColumn<TreasuryRow>[] = [
    {
      key: 'instrumentNo',
      header: 'Instrument No',
      sortable: true,
      render: (r) => <span className="font-semibold text-[#1d1d1f]">{r.instrumentNo}</span>,
      csvValue: (r) => r.instrumentNo,
      footerTotal: (list) => `Facilities (${list.length})`,
    },
    {
      key: 'instrumentType',
      header: 'Facility',
      sortable: true,
      render: (r) => (
        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-[#0071e3]">
          {r.instrumentType.replace(/_/g, ' ')}
        </span>
      ),
      csvValue: (r) => r.instrumentType,
    },
    {
      key: 'bankName',
      header: 'Bank & Branch',
      render: (r) => (
        <div>
          <div className="text-xs font-semibold text-[#1d1d1f]">{r.bankName}</div>
          <div className="text-[11px] text-slate-500">
            {r.companyCode} · Maturity {r.maturityDate}
          </div>
        </div>
      ),
      csvValue: (r) => r.bankName,
    },
    {
      key: 'interestPct',
      header: 'Rate %',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.interestPct,
      render: (r) => `${r.interestPct.toFixed(2)}%`,
      csvValue: (r) => r.interestPct.toFixed(2),
    },
    {
      key: 'principalUsd',
      header: `Principal (${currency})`,
      align: 'right',
      sortable: true,
      sortValue: (r) => r.principalUsd,
      render: (r) => formatMoney(r.principalUsd, currency, fxRateUsdBdt),
      csvValue: (r) => r.principalUsd.toFixed(2),
      footerTotal: (list) =>
        formatMoney(
          list.reduce((s, x) => s + x.principalUsd, 0),
          currency,
          fxRateUsdBdt
        ),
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

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <GlassCard className="p-4">
          <div className="text-xs text-slate-500">Active Credit Exposure (LTR / EDF / OD)</div>
          <div className="mt-1 text-xl font-bold text-[#1d1d1f]">
            {formatMoney(summary.totalExposure, currency, fxRateUsdBdt)}
          </div>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="text-xs text-slate-500">FDR Fixed Deposits Reserve</div>
          <div className="mt-1 text-xl font-bold text-emerald-600">
            {formatMoney(summary.totalFdr, currency, fxRateUsdBdt)}
          </div>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="text-xs text-slate-500">Bank Reconciliation Match</div>
          <div className="mt-1 flex items-center gap-1.5 text-xl font-bold text-[#0071e3]">
            <CheckCircle2 className="h-5 w-5" />
            99.85% Matched
          </div>
        </GlassCard>
      </div>

      <GlassCard showTrafficLights windowTitle="Register Treasury Facility (LTR / EDF / OD-CC / FDR / PDC)">
        <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Facility Type</label>
            <select
              value={instType}
              onChange={(e) => setInstType(e.target.value as InstrumentType)}
              className="erp-input"
            >
              <option value="EDF">EDF (Export Dev. Fund)</option>
              <option value="LTR">LTR (Loan Against Trust Receipt)</option>
              <option value="OD_CC">OD / CC Credit Line</option>
              <option value="FDR">FDR Fixed Deposit</option>
              <option value="PDC_CHEQUE">PDC Cheque Register</option>
            </select>
          </div>
          <div className="lg:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-600">Bank &amp; Branch</label>
            <input value={bankName} onChange={(e) => setBankName(e.target.value)} className="erp-input" required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Principal (USD)</label>
            <input
              type="number"
              min={0}
              value={principalUsd}
              onChange={(e) => setPrincipalUsd(Number(e.target.value) || 0)}
              className="erp-input"
              required
            />
          </div>
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label className="mb-1 block text-xs font-semibold text-slate-600">Rate (%)</label>
              <input
                type="number"
                step="0.25"
                min={0}
                value={interestPct}
                onChange={(e) => setInterestPct(Number(e.target.value) || 0)}
                className="erp-input"
                required
              />
            </div>
            <button type="submit" className="erp-btn-primary px-3">
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </form>
      </GlassCard>

      <GlassCard showTrafficLights windowTitle="Treasury, Banking & Credit Register">
        <div className="p-5">
          <DataTable
            rows={scopedRows}
            columns={columns}
            exportFilename="enterprise_treasury_banking"
            typeAccessor={(r) => r.instrumentType}
            statusAccessor={(r) => r.status}
            dateAccessor={(r) => r.issueDate}
            searchAccessor={(r) => `${r.instrumentNo} ${r.bankName} ${r.companyCode}`}
          />
        </div>
      </GlassCard>
    </div>
  );
};
