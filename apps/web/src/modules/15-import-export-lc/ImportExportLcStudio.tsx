import { Plus } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { GlassCard } from '../../components/GlassCard';
import { useErp } from '../../store/ErpContext';
import { formatMoney } from '../../utils/currency';

interface LcRecord {
  id: string;
  lcNumber: string;
  docType: 'MASTER_LC' | 'BTB_LC' | 'COMMERCIAL_INVOICE' | 'BILL_OF_LADING';
  parentLc?: string;
  issuingBank: string;
  beneficiary: string;
  amountUsd: number;
  expiryDate: string;
  ports: string;
  status: 'DRAFT' | 'APPROVED' | 'POSTED';
}

const INITIAL_LCS: LcRecord[] = [
  { id: 'lc1', lcNumber: 'MLC-2026-0812', docType: 'MASTER_LC', issuingBank: 'Nordea Bank Sweden', beneficiary: 'Enterprise Textiles Ltd.', amountUsd: 308250, expiryDate: '2026-07-20', ports: 'Chattogram -> Gothenburg', status: 'POSTED' },
  { id: 'lc2', lcNumber: 'BTB-2026-0088', docType: 'BTB_LC', parentLc: 'MLC-2026-0812', issuingBank: 'Standard Chartered Bank', beneficiary: 'Vardhman Combed Yarns Pvt Ltd.', amountUsd: 184500, expiryDate: '2026-06-10', ports: 'Nhava Sheva -> Chattogram', status: 'POSTED' },
  { id: 'lc3', lcNumber: 'CI-2026-0419', docType: 'COMMERCIAL_INVOICE', parentLc: 'MLC-2026-0812', issuingBank: 'Standard Chartered Bank', beneficiary: 'H&M Europe AB', amountUsd: 70000, expiryDate: '2026-05-15', ports: 'Chattogram -> Gothenburg', status: 'APPROVED' },
];

export const ImportExportLcStudio: React.FC = () => {
  const { currency, fxRateUsdBdt, showToast } = useErp();
  const [lcs, setLcs] = useState<LcRecord[]>(INITIAL_LCS);
  const [btbBeneficiary, setBtbBeneficiary] = useState('');
  const [btbAmountUsd, setBtbAmountUsd] = useState(25000);

  const summary = useMemo(() => {
    const masterTotal = lcs.filter((l) => l.docType === 'MASTER_LC').reduce((s, l) => s + l.amountUsd, 0);
    const btbTotal = lcs.filter((l) => l.docType === 'BTB_LC').reduce((s, l) => s + l.amountUsd, 0);
    const utilizationPct = masterTotal > 0 ? Math.round((btbTotal / masterTotal) * 1000) / 10 : 0;
    const ceilingUsd = Number((masterTotal * 0.7).toFixed(2));
    return { masterTotal, btbTotal, utilizationPct, ceilingUsd, withinLimit: utilizationPct <= 70 };
  }, [lcs]);

  const handleOpenBtb = (e: React.FormEvent) => {
    e.preventDefault();
    const projectedPct =
      summary.masterTotal > 0 ? ((summary.btbTotal + btbAmountUsd) / summary.masterTotal) * 100 : 100;
    if (projectedPct > 70) {
      showToast(
        `BTB LC Ceiling Warning: Opening $${btbAmountUsd.toLocaleString()} pushes utilization to ${projectedPct.toFixed(1)}% (exceeds 70% Bangladesh Bank export limit).`,
        'warning'
      );
    }
    const lcNumber = `BTB-2026-${Math.floor(100 + Math.random() * 899)}`;
    setLcs((prev) => [
      {
        id: `lc-${Date.now()}`,
        lcNumber,
        docType: 'BTB_LC',
        parentLc: 'MLC-2026-0812',
        issuingBank: 'Standard Chartered Bank',
        beneficiary: btbBeneficiary.trim() || 'Foreign Accessories Supplier',
        amountUsd: btbAmountUsd,
        expiryDate: '2026-06-30',
        ports: 'Shanghai -> Chattogram',
        status: 'DRAFT',
      },
      ...prev,
    ]);
    setBtbBeneficiary('');
    showToast(`Created Back-to-Back LC ${lcNumber} under MLC-2026-0812.`, 'success');
  };

  return (
    <div className="space-y-5">
      <GlassCard
        showTrafficLights
        windowTitle="Master LC & Back-to-Back (BTB) LC Utilization Control (70% Ceiling)"
        headerRight={
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              summary.withinLimit ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
            }`}
          >
            BTB Utilization: {summary.utilizationPct}% / 70% Cap
          </span>
        }
      >
        <div className="space-y-4 p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="text-xs text-slate-500">Total Master Export LCs</div>
              <div className="mt-1 text-lg font-bold text-[#1d1d1f]">
                {formatMoney(summary.masterTotal, currency, fxRateUsdBdt)}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="text-xs text-slate-500">Opened BTB Import LCs</div>
              <div className="mt-1 text-lg font-bold text-[#0071e3]">
                {formatMoney(summary.btbTotal, currency, fxRateUsdBdt)}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="text-xs text-slate-500">Remaining 70% BTB Headroom</div>
              <div className="mt-1 text-lg font-bold text-emerald-600">
                {formatMoney(Math.max(0, summary.ceilingUsd - summary.btbTotal), currency, fxRateUsdBdt)}
              </div>
            </div>
          </div>

          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className={`h-full rounded-full transition-all ${
                summary.withinLimit ? 'bg-[#0071e3]' : 'bg-rose-600'
              }`}
              style={{ width: `${Math.min(100, summary.utilizationPct)}%` }}
            />
          </div>

          <form onSubmit={handleOpenBtb} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              value={btbBeneficiary}
              onChange={(e) => setBtbBeneficiary(e.target.value)}
              placeholder="BTB Supplier Beneficiary Name"
              className="erp-input"
              required
            />
            <input
              type="number"
              min={1000}
              value={btbAmountUsd}
              onChange={(e) => setBtbAmountUsd(Number(e.target.value) || 0)}
              className="erp-input"
              required
            />
            <button type="submit" className="erp-btn-primary">
              <Plus className="h-4 w-4" />
              Open BTB LC (USD)
            </button>
          </form>
        </div>
      </GlassCard>

      <GlassCard showTrafficLights windowTitle="Trade Finance & LC Document Register">
        <div className="erp-table-wrap p-5">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 uppercase text-slate-500">
                <th className="py-2.5 pr-3">LC / Doc No</th>
                <th className="py-2.5 pr-3">Type</th>
                <th className="py-2.5 pr-3">Bank &amp; Beneficiary</th>
                <th className="py-2.5 pr-3">Ports &amp; Expiry</th>
                <th className="py-2.5 pr-3 text-right">Amount ({currency})</th>
                <th className="py-2.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {lcs.map((l) => (
                <tr key={l.id}>
                  <td className="py-3 pr-3 font-semibold text-[#1d1d1f]">
                    {l.lcNumber}
                    {l.parentLc && (
                      <div className="text-[10px] text-slate-400">Ref: {l.parentLc}</div>
                    )}
                  </td>
                  <td className="py-3 pr-3">
                    <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-[#0071e3]">
                      {l.docType.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="py-3 pr-3">
                    <div className="font-semibold">{l.beneficiary}</div>
                    <div className="text-[11px] text-slate-500">{l.issuingBank}</div>
                  </td>
                  <td className="py-3 pr-3 text-slate-600">
                    <div>{l.ports}</div>
                    <div className="text-[11px] text-slate-400">Exp: {l.expiryDate}</div>
                  </td>
                  <td className="py-3 pr-3 text-right font-semibold tabular-nums">
                    {formatMoney(l.amountUsd, currency, fxRateUsdBdt)}
                  </td>
                  <td className="py-3 text-right">
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                      {l.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  );
};
