import { AlertTriangle, CheckCircle2, Plus } from 'lucide-react';
import React, { useState } from 'react';
import { GlassCard } from '../../components/GlassCard';
import { useErp } from '../../store/ErpContext';

interface EtpLogRow {
  id: string;
  logCode: string;
  assetName: string;
  ph: number;
  codMgL: number;
  bodMgL: number;
  loggedAt: string;
  compliant: boolean;
}

const INITIAL_ETP: EtpLogRow[] = [
  { id: 'e1', logCode: 'ETP-2026-0418-AM', assetName: 'Biological ETP Plant — Discharge Outlet', ph: 7.15, codMgL: 112, bodMgL: 28.5, loggedAt: '2026-04-18 08:30', compliant: true },
  { id: 'e2', logCode: 'ETP-2026-0417-PM', assetName: 'Dyeing Equalization Tank #02', ph: 7.45, codMgL: 148, bodMgL: 34.0, loggedAt: '2026-04-17 16:45', compliant: true },
  { id: 'e3', logCode: 'ETP-2026-0416-PM', assetName: 'Clarifier Overflow Line B', ph: 8.85, codMgL: 192, bodMgL: 46.2, loggedAt: '2026-04-16 17:15', compliant: true },
];

function isDoeCompliant(ph: number, cod: number, bod: number): boolean {
  return ph >= 6.0 && ph <= 9.0 && cod <= 200 && bod <= 50;
}

export const MaintenanceEtpStudio: React.FC = () => {
  const { showToast } = useErp();
  const [logs, setLogs] = useState<EtpLogRow[]>(INITIAL_ETP);
  const [assetName, setAssetName] = useState('Biological ETP Plant — Discharge Outlet');
  const [ph, setPh] = useState(7.2);
  const [codMgL, setCodMgL] = useState(118);
  const [bodMgL, setBodMgL] = useState(30);

  const previewCompliant = isDoeCompliant(ph, codMgL, bodMgL);

  const handleLogReading = (e: React.FormEvent) => {
    e.preventDefault();
    const compliant = isDoeCompliant(ph, codMgL, bodMgL);
    const logCode = `ETP-2026-${Math.floor(4200 + Math.random() * 5000)}`;
    setLogs((prev) => [
      {
        id: `e-${Date.now()}`,
        logCode,
        assetName,
        ph,
        codMgL,
        bodMgL,
        loggedAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
        compliant,
      },
      ...prev,
    ]);
    showToast(
      compliant
        ? `Logged ${logCode}: DoE discharge parameters COMPLIANT.`
        : `CRITICAL ALERT on ${logCode}: ETP parameters exceed DoE limits (pH 6-9, COD <=200, BOD <=50).`,
      compliant ? 'success' : 'error'
    );
  };

  return (
    <div className="space-y-5">
      <GlassCard
        showTrafficLights
        windowTitle="WTP / ETP Discharge Compliance Monitor (DoE Bangladesh Standards)"
        headerRight={
          <span
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
              previewCompliant ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
            }`}
          >
            {previewCompliant ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
            {previewCompliant ? 'Within DoE Limits' : 'Exceeds DoE Threshold'}
          </span>
        }
      >
        <form onSubmit={handleLogReading} className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-600">ETP / Utility Point</label>
            <input value={assetName} onChange={(e) => setAssetName(e.target.value)} className="erp-input" required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">pH (Limit 6.0–9.0)</label>
            <input type="number" step="0.05" value={ph} onChange={(e) => setPh(Number(e.target.value) || 0)} className="erp-input" required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">COD mg/L (≤ 200)</label>
            <input type="number" step="1" value={codMgL} onChange={(e) => setCodMgL(Number(e.target.value) || 0)} className="erp-input" required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">BOD mg/L (≤ 50)</label>
            <div className="flex gap-2">
              <input type="number" step="0.5" value={bodMgL} onChange={(e) => setBodMgL(Number(e.target.value) || 0)} className="erp-input" required />
              <button type="submit" className="erp-btn-primary shrink-0 px-3">
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>
        </form>
      </GlassCard>

      <GlassCard showTrafficLights windowTitle="ETP Lab & Utility Reading Register">
        <div className="erp-table-wrap p-5">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 uppercase text-slate-500">
                <th className="py-2.5 pr-3">Log Code</th>
                <th className="py-2.5 pr-3">Monitoring Point</th>
                <th className="py-2.5 pr-3 text-right">pH</th>
                <th className="py-2.5 pr-3 text-right">COD (mg/L)</th>
                <th className="py-2.5 pr-3 text-right">BOD (mg/L)</th>
                <th className="py-2.5 pr-3">Timestamp</th>
                <th className="py-2.5 text-right">DoE Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((row) => (
                <tr key={row.id}>
                  <td className="py-3 pr-3 font-semibold text-[#1d1d1f]">{row.logCode}</td>
                  <td className="py-3 pr-3">{row.assetName}</td>
                  <td className="py-3 pr-3 text-right font-semibold tabular-nums">{row.ph.toFixed(2)}</td>
                  <td className="py-3 pr-3 text-right tabular-nums">{row.codMgL}</td>
                  <td className="py-3 pr-3 text-right tabular-nums">{row.bodMgL}</td>
                  <td className="py-3 pr-3 text-slate-500">{row.loggedAt}</td>
                  <td className="py-3 text-right">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        row.compliant ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {row.compliant ? 'COMPLIANT' : 'CRITICAL'}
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
