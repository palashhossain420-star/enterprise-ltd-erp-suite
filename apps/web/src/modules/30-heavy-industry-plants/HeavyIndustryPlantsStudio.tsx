import { Flame, Plus } from 'lucide-react';
import React, { useState } from 'react';
import { GlassCard } from '../../components/GlassCard';
import { useErp } from '../../store/ErpContext';

interface SmeltingBatchRow {
  id: string;
  heatNo: string;
  furnaceId: string;
  scrapInputMt: number;
  billetOutputMt: number;
  powerKwhPerMt: number;
  downtimeMins: number;
  shiftDate: string;
}

const INITIAL_BATCHES: SmeltingBatchRow[] = [
  { id: 'hb-1', heatNo: 'HT-2026-0841', furnaceId: 'Induction Furnace #01 (30 MT)', scrapInputMt: 30.0, billetOutputMt: 28.95, powerKwhPerMt: 592, downtimeMins: 0, shiftDate: '2026-04-18' },
  { id: 'hb-2', heatNo: 'HT-2026-0840', furnaceId: 'Induction Furnace #02 (30 MT)', scrapInputMt: 30.0, billetOutputMt: 28.65, powerKwhPerMt: 608, downtimeMins: 15, shiftDate: '2026-04-18' },
  { id: 'hb-3', heatNo: 'HT-2026-0839', furnaceId: 'Induction Furnace #01 (30 MT)', scrapInputMt: 28.5, billetOutputMt: 26.1, powerKwhPerMt: 635, downtimeMins: 42, shiftDate: '2026-04-17' },
];

export const HeavyIndustryPlantsStudio: React.FC = () => {
  const { activeRole, showToast } = useErp();
  const [batches, setBatches] = useState<SmeltingBatchRow[]>(INITIAL_BATCHES);
  const [furnaceId, setFurnaceId] = useState('Induction Furnace #01 (30 MT)');
  const [scrapInputMt, setScrapInputMt] = useState(30.0);
  const [billetOutputMt, setBilletOutputMt] = useState(28.9);
  const [powerKwhPerMt, setPowerKwhPerMt] = useState(595);
  const [downtimeMins, setDowntimeMins] = useState(0);

  const avgYield =
    batches.length > 0
      ? Number(
          (
            (batches.reduce((s, b) => s + b.billetOutputMt, 0) /
              Math.max(
                batches.reduce((s, b) => s + b.scrapInputMt, 0),
                1
              )) *
            100
          ).toFixed(2)
        )
      : 0;

  const handleLogHeat = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeRole.code === 'AUDITOR') {
      showToast('RBAC Guard: Auditor role is read-only.', 'error');
      return;
    }
    const heatNo = `HT-2026-${Math.floor(842 + Math.random() * 900)}`;
    const yieldPct = scrapInputMt > 0 ? (billetOutputMt / scrapInputMt) * 100 : 0;
    setBatches((prev) => [
      {
        id: `hb-${Date.now()}`,
        heatNo,
        furnaceId,
        scrapInputMt,
        billetOutputMt,
        powerKwhPerMt,
        downtimeMins,
        shiftDate: new Date().toISOString().slice(0, 10),
      },
      ...prev,
    ]);
    showToast(
      `Logged Steel Heat ${heatNo} — Yield ${yieldPct.toFixed(2)}% (${powerKwhPerMt} kWh/MT)`,
      yieldPct >= 94 ? 'success' : 'warning'
    );
  };

  return (
    <div className="space-y-5">
      <GlassCard
        showTrafficLights
        windowTitle="Enterprise Steel & Heavy Ind. — Induction Furnace Smelting & Yield Logger"
        headerRight={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <Flame className="h-3.5 w-3.5" />
            Plant Avg Yield: {avgYield}%
          </span>
        }
      >
        <form onSubmit={handleLogHeat} className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-600">Furnace Unit</label>
            <select value={furnaceId} onChange={(e) => setFurnaceId(e.target.value)} className="erp-input">
              <option value="Induction Furnace #01 (30 MT)">Induction Furnace #01 (30 MT)</option>
              <option value="Induction Furnace #02 (30 MT)">Induction Furnace #02 (30 MT)</option>
              <option value="Continuous Casting Mill #01">Continuous Casting Mill #01</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Scrap Input (MT)</label>
            <input
              type="number"
              step="0.1"
              min={1}
              value={scrapInputMt}
              onChange={(e) => setScrapInputMt(Number(e.target.value) || 0)}
              className="erp-input"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Billet Output (MT)</label>
            <input
              type="number"
              step="0.05"
              min={0}
              value={billetOutputMt}
              onChange={(e) => setBilletOutputMt(Number(e.target.value) || 0)}
              className="erp-input"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Power (kWh/MT)</label>
            <input
              type="number"
              min={100}
              value={powerKwhPerMt}
              onChange={(e) => setPowerKwhPerMt(Number(e.target.value) || 0)}
              className="erp-input"
              required
            />
          </div>
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label className="mb-1 block text-xs font-semibold text-slate-600">Downtime (m)</label>
              <input
                type="number"
                min={0}
                value={downtimeMins}
                onChange={(e) => setDowntimeMins(Number(e.target.value) || 0)}
                className="erp-input"
              />
            </div>
            <button type="submit" className="erp-btn-primary shrink-0 px-3">
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </form>
      </GlassCard>

      <GlassCard showTrafficLights windowTitle="Smelting Heat Batches, Yield & Furnace Downtime Log">
        <div className="erp-table-wrap p-5">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 uppercase text-slate-500">
                <th className="py-2.5 pr-3">Heat No</th>
                <th className="py-2.5 pr-3">Furnace Unit</th>
                <th className="py-2.5 pr-3 text-right">Scrap In (MT)</th>
                <th className="py-2.5 pr-3 text-right">Billet Out (MT)</th>
                <th className="py-2.5 pr-3 text-right">Power (kWh/MT)</th>
                <th className="py-2.5 pr-3 text-right">Downtime</th>
                <th className="py-2.5 text-right">Yield %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {batches.map((b) => {
                const yieldPct = b.scrapInputMt > 0 ? (b.billetOutputMt / b.scrapInputMt) * 100 : 0;
                const badgeCls =
                  yieldPct >= 94
                    ? 'bg-emerald-50 text-emerald-700'
                    : yieldPct >= 90
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-rose-50 text-rose-700';
                return (
                  <tr key={b.id}>
                    <td className="py-3 pr-3 font-semibold text-[#1d1d1f]">
                      {b.heatNo}
                      <div className="text-[10px] text-slate-400">{b.shiftDate}</div>
                    </td>
                    <td className="py-3 pr-3">{b.furnaceId}</td>
                    <td className="py-3 pr-3 text-right tabular-nums">{b.scrapInputMt.toFixed(2)}</td>
                    <td className="py-3 pr-3 text-right font-semibold tabular-nums">
                      {b.billetOutputMt.toFixed(2)}
                    </td>
                    <td className="py-3 pr-3 text-right tabular-nums">{b.powerKwhPerMt}</td>
                    <td className="py-3 pr-3 text-right tabular-nums">{b.downtimeMins} min</td>
                    <td className="py-3 text-right">
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badgeCls}`}>
                        {yieldPct.toFixed(2)}%
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  );
};
