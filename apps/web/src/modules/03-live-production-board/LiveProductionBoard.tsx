import { Plus } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { GlassCard } from '../../components/GlassCard';
import { useErp } from '../../store/ErpContext';

type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LEAVE' | 'INACTIVE';

interface HourlyRow {
  id: string;
  sectionCode: string;
  lineNo: string;
  workerName: string;
  styleCode: string;
  smv: number;
  hourlyTarget: number;
  status: AttendanceStatus;
  downtimeReason: string;
  hours: [number, number, number, number, number, number, number, number];
}

const SECTIONS = [
  { code: 'SPINNING', label: 'Spinning', uom: 'kg' },
  { code: 'KNITTING', label: 'Knitting', uom: 'kg' },
  { code: 'DYEING', label: 'Dyeing', uom: 'kg' },
  { code: 'CUTTING', label: 'Cutting', uom: 'pcs' },
  { code: 'PRINTING', label: 'Printing', uom: 'pcs' },
  { code: 'EMBROIDERY', label: 'Embroidery', uom: 'pcs' },
  { code: 'SEWING', label: 'Sewing', uom: 'pcs' },
  { code: 'FINISHING', label: 'Finishing', uom: 'pcs' },
  { code: 'WORKER_HOURLY', label: 'Worker Hourly', uom: 'pcs' },
] as const;

const STYLES = [
  { code: 'HM-Polo-09', buyer: 'H&M Europe AB', smv: 12.5, target: 120 },
  { code: 'ZR-Denim-03', buyer: 'Inditex / Zara Spain', smv: 22.4, target: 85 },
  { code: 'Nordic Hoodie-v2', buyer: 'Nordic Apparel Group', smv: 18.6, target: 100 },
];

const DOWNTIME_REASONS = [
  'Needle Breakage / PM',
  'Thread / Yarn Shortage',
  'Machine Motor Fault',
  'Style Changeover',
  'Power / Boiler Drop',
];

const INITIAL_ROWS: HourlyRow[] = [
  { id: 'p1', sectionCode: 'SEWING', lineNo: 'Line-01', workerName: 'Salma Akter', styleCode: 'HM-Polo-09', smv: 12.5, hourlyTarget: 120, status: 'PRESENT', downtimeReason: '', hours: [118, 122, 115, 120, 116, 119, 121, 114] },
  { id: 'p2', sectionCode: 'SEWING', lineNo: 'Line-01', workerName: 'Rashedul Islam', styleCode: 'ZR-Denim-03', smv: 22.4, hourlyTarget: 85, status: 'PRESENT', downtimeReason: '', hours: [72, 70, 68, 74, 69, 71, 68, 70] },
  { id: 'p3', sectionCode: 'SEWING', lineNo: 'Line-02', workerName: 'Nargis Sultana', styleCode: 'Nordic Hoodie-v2', smv: 18.6, hourlyTarget: 100, status: 'LEAVE', downtimeReason: 'Approved Medical Leave', hours: [0, 0, 0, 0, 0, 0, 0, 0] },
  { id: 'p4', sectionCode: 'CUTTING', lineNo: 'Cut-02', workerName: 'Momena Begum', styleCode: 'HM-Polo-09', smv: 3.4, hourlyTarget: 220, status: 'PRESENT', downtimeReason: '', hours: [215, 224, 218, 220, 210, 225, 218, 212] },
  { id: 'p5', sectionCode: 'KNITTING', lineNo: 'Knt-04', workerName: 'Sohel Mia', styleCode: 'Nordic Hoodie-v2', smv: 6.0, hourlyTarget: 45, status: 'INACTIVE', downtimeReason: 'Needle Breakage / PM', hours: [42, 40, 12, 0, 38, 41, 40, 39] },
  { id: 'p6', sectionCode: 'SPINNING', lineNo: 'Spn-01', workerName: 'Anwar Hossain', styleCode: 'HM-Polo-09', smv: 4.5, hourlyTarget: 180, status: 'PRESENT', downtimeReason: '', hours: [176, 182, 179, 180, 175, 181, 178, 180] },
  { id: 'p7', sectionCode: 'WORKER_HOURLY', lineNo: 'Line-01', workerName: 'Salma Akter', styleCode: 'HM-Polo-09', smv: 12.5, hourlyTarget: 120, status: 'PRESENT', downtimeReason: '', hours: [118, 120, 116, 122, 119, 121, 117, 120] },
];

function computeEfficiency(row: HourlyRow) {
  if (row.status === 'LEAVE' || row.status === 'ABSENT') {
    return { total: 0, pct: 0, alert: 'AMBER' as const };
  }
  const total = row.hours.reduce((s, v) => s + Number(v || 0), 0);
  const shiftTarget = Math.max(row.hourlyTarget * 8, 1);
  const pct = Math.round((total / shiftTarget) * 10000) / 100;
  const alert = pct >= 90 ? ('GREEN' as const) : pct >= 75 ? ('AMBER' as const) : ('RED' as const);
  return { total, pct, alert };
}

export const LiveProductionBoard: React.FC<{ initialSection?: string }> = ({ initialSection }) => {
  const { showToast } = useErp();
  const matchedInit = SECTIONS.find(
    (s) => initialSection && initialSection.toUpperCase().includes(s.label.toUpperCase())
  );
  const [activeSection, setActiveSection] = useState<string>(matchedInit?.code || 'SEWING');
  const [styleFilter, setStyleFilter] = useState<string>('ALL');
  const [rows, setRows] = useState<HourlyRow[]>(INITIAL_ROWS);

  // Left-side Hourly Reporter Entry state
  const [workerName, setWorkerName] = useState('');
  const [lineNo, setLineNo] = useState('Line-03');
  const [entryStyle, setEntryStyle] = useState(STYLES[0].code);
  const [hourlyTarget, setHourlyTarget] = useState(120);
  const [h1Initial, setH1Initial] = useState(115);

  const sectionMeta = SECTIONS.find((s) => s.code === activeSection) || SECTIONS[6];

  const visibleRows = useMemo(
    () =>
      rows.filter(
        (r) =>
          r.sectionCode === activeSection &&
          (styleFilter === 'ALL' || r.styleCode === styleFilter)
      ),
    [rows, activeSection, styleFilter]
  );

  const updateHour = (id: string, hourIndex: number, value: number) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const nextHours = [...r.hours] as HourlyRow['hours'];
        nextHours[hourIndex] = Math.max(0, value);
        return { ...r, hours: nextHours };
      })
    );
  };

  const updateStatus = (id: string, status: AttendanceStatus) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        return {
          ...r,
          status,
          downtimeReason: status === 'INACTIVE' ? r.downtimeReason || DOWNTIME_REASONS[0] : r.downtimeReason,
          hours:
            status === 'LEAVE' || status === 'ABSENT'
              ? [0, 0, 0, 0, 0, 0, 0, 0]
              : r.hours,
        };
      })
    );
  };

  const updateReason = (id: string, reason: string) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, downtimeReason: reason } : r)));
  };

  const handleAddRow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!workerName.trim()) return;
    const styleObj = STYLES.find((s) => s.code === entryStyle) || STYLES[0];
    const newRow: HourlyRow = {
      id: `p-${Date.now()}`,
      sectionCode: activeSection,
      lineNo,
      workerName: workerName.trim(),
      styleCode: styleObj.code,
      smv: styleObj.smv,
      hourlyTarget,
      status: 'PRESENT',
      downtimeReason: '',
      hours: [h1Initial, 0, 0, 0, 0, 0, 0, 0],
    };
    setRows((prev) => [newRow, ...prev]);
    setWorkerName('');
    showToast(`Added ${newRow.workerName} to ${sectionMeta.label} (${sectionMeta.uom}) grid`, 'success');
  };

  return (
    <GlassCard
      showTrafficLights
      windowTitle={`Live Production & Floor Board — ${sectionMeta.label} (UoM: ${sectionMeta.uom})`}
      headerRight={
        <select
          value={styleFilter}
          onChange={(e) => setStyleFilter(e.target.value)}
          className="erp-input w-auto py-1 text-xs"
          aria-label="Filter by garment style"
        >
          <option value="ALL">All Styles</option>
          {STYLES.map((st) => (
            <option key={st.code} value={st.code}>
              {st.code} ({st.buyer})
            </option>
          ))}
        </select>
      }
    >
      <div className="space-y-4 p-5">
        {/* 9 Section Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {SECTIONS.map((sec) => (
            <button
              key={sec.code}
              type="button"
              onClick={() => setActiveSection(sec.code)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                activeSection === sec.code
                  ? 'bg-[#0071e3] text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {sec.label} ({sec.uom})
            </button>
          ))}
        </div>

        {/* Left Reporter Panel + Right 8-Hour Inline Grid */}
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[300px_1fr]">
          <form
            onSubmit={handleAddRow}
            className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4"
          >
            <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Hourly Reporter Entry
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Worker / Operator Name
              </label>
              <input
                value={workerName}
                onChange={(e) => setWorkerName(e.target.value)}
                placeholder="e.g., Karim Mia"
                className="erp-input"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Line / Unit</label>
                <input
                  value={lineNo}
                  onChange={(e) => setLineNo(e.target.value)}
                  className="erp-input"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Style</label>
                <select
                  value={entryStyle}
                  onChange={(e) => setEntryStyle(e.target.value)}
                  className="erp-input"
                >
                  {STYLES.map((st) => (
                    <option key={st.code} value={st.code}>
                      {st.code}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Target ({sectionMeta.uom}/hr)
                </label>
                <input
                  type="number"
                  min={1}
                  value={hourlyTarget}
                  onChange={(e) => setHourlyTarget(Number(e.target.value) || 0)}
                  className="erp-input"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">H1 Output</label>
                <input
                  type="number"
                  min={0}
                  value={h1Initial}
                  onChange={(e) => setH1Initial(Number(e.target.value) || 0)}
                  className="erp-input"
                />
              </div>
            </div>
            <button type="submit" className="erp-btn-primary w-full">
              <Plus className="h-4 w-4" />
              Add to {sectionMeta.label} Grid
            </button>
          </form>

          <div className="erp-table-wrap rounded-2xl border border-slate-200/80 bg-white">
            <table className="w-full min-w-[820px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/90 uppercase text-slate-500">
                  <th className="px-3 py-3">Worker &amp; Line</th>
                  <th className="px-3 py-3">Style / SMV</th>
                  <th className="px-3 py-3">Status</th>
                  {['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H7', 'H8'].map((h) => (
                    <th key={h} className="px-1.5 py-3 text-center">
                      {h}
                    </th>
                  ))}
                  <th className="px-3 py-3 text-right">Total ({sectionMeta.uom})</th>
                  <th className="px-3 py-3 text-right">Eff %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleRows.length === 0 ? (
                  <tr>
                    <td colSpan={13} className="px-4 py-8 text-center text-slate-400">
                      No rows in {sectionMeta.label} for this style filter. Add one from the left panel.
                    </td>
                  </tr>
                ) : (
                  visibleRows.map((row) => {
                    const eff = computeEfficiency(row);
                    const badgeCls =
                      eff.alert === 'GREEN'
                        ? 'bg-emerald-50 text-emerald-700'
                        : eff.alert === 'AMBER'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-rose-50 text-rose-700';

                    return (
                      <tr key={row.id} className="hover:bg-slate-50/60">
                        <td className="px-3 py-2.5">
                          <div className="font-semibold text-[#1d1d1f]">{row.workerName}</div>
                          <div className="text-[11px] text-slate-500">
                            {row.lineNo} · Tgt {row.hourlyTarget}/hr
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-semibold">{row.styleCode}</div>
                          <div className="text-[11px] text-slate-500">SMV {row.smv}</div>
                        </td>
                        <td className="px-3 py-2.5">
                          <select
                            value={row.status}
                            onChange={(e) => updateStatus(row.id, e.target.value as AttendanceStatus)}
                            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold"
                          >
                            <option value="PRESENT">PRESENT</option>
                            <option value="ABSENT">ABSENT</option>
                            <option value="LEAVE">LEAVE</option>
                            <option value="INACTIVE">INACTIVE</option>
                          </select>
                          {row.status === 'INACTIVE' && (
                            <select
                              value={row.downtimeReason}
                              onChange={(e) => updateReason(row.id, e.target.value)}
                              className="mt-1 block w-full rounded-lg border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[10px] font-medium text-rose-700"
                            >
                              {DOWNTIME_REASONS.map((reason) => (
                                <option key={reason} value={reason}>
                                  {reason}
                                </option>
                              ))}
                            </select>
                          )}
                        </td>

                        {row.status === 'LEAVE' || row.status === 'ABSENT' ? (
                          <td
                            colSpan={8}
                            className="bg-amber-50/70 px-3 py-2.5 text-center font-semibold text-amber-800"
                          >
                            {row.status} — Merged Shift Row ({row.downtimeReason || 'No Output'})
                          </td>
                        ) : (
                          row.hours.map((val, idx) => (
                            <td key={idx} className="px-1 py-2 text-center">
                              <input
                                type="number"
                                min={0}
                                value={val}
                                onChange={(e) => updateHour(row.id, idx, Number(e.target.value) || 0)}
                                className="w-12 rounded-lg border border-slate-200 bg-white py-1 text-center font-semibold tabular-nums focus:border-[#0071e3] focus:outline-none"
                              />
                            </td>
                          ))
                        )}

                        <td className="px-3 py-2.5 text-right font-bold tabular-nums">
                          {eff.total}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${badgeCls}`}>
                            {eff.alert}
                          </span>
                          <div className="mt-0.5 font-bold tabular-nums">{eff.pct}%</div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </GlassCard>
  );
};
