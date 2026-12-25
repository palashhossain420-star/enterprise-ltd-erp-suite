import { ArrowRightLeft, Plus, Printer, ScanBarcode } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { DataTable, DataTableColumn } from '../../components/DataTable';
import { GlassCard } from '../../components/GlassCard';
import { useErp } from '../../store/ErpContext';
import { useHidBarcodeScanner } from '../../utils/hidScanner';

type PassType = 'RGP' | 'NRGP' | 'VISITOR' | 'VEHICLE';
type PassStatus = 'OPEN' | 'CHECKED_OUT' | 'RETURNED' | 'OVERDUE';

interface GatePassRow {
  id: string;
  passNo: string;
  passType: PassType;
  barcodeUid: string;
  companyCode: string;
  holderName: string;
  vehicleRegNo: string;
  purposeOrItems: string;
  shiftName: 'DAY_SHIFT' | 'NIGHT_SHIFT';
  gateDate: string;
  status: PassStatus;
}

const INITIAL_PASSES: GatePassRow[] = [
  { id: 'gp-1', passNo: 'RGP-2026-0418', passType: 'RGP', barcodeUid: 'GP-BC-0418', companyCode: 'ENT-TEX', holderName: 'Sajib Engineering Works', vehicleRegNo: 'DM-TA-14-8821', purposeOrItems: '2x Juki Overlock Servo Motors sent for rewinding', shiftName: 'DAY_SHIFT', gateDate: '2026-04-18', status: 'OPEN' },
  { id: 'gp-2', passNo: 'VGP-2026-0922', passType: 'VEHICLE', barcodeUid: 'GP-BC-0922', companyCode: 'ENT-LOG', holderName: 'Karim Container Lines', vehicleRegNo: 'CTG-DA-11-4092', purposeOrItems: '40ft Export Container #MSKU-9048120 Gate-Out', shiftName: 'DAY_SHIFT', gateDate: '2026-04-18', status: 'CHECKED_OUT' },
  { id: 'gp-3', passNo: 'NRGP-2026-0311', passType: 'NRGP', barcodeUid: 'GP-BC-0311', companyCode: 'ENT-TEX', holderName: 'Dhaka Fabric Scrap Buyers', vehicleRegNo: 'DM-NA-12-3044', purposeOrItems: '1,250 kg Cutting Wastage Scrap Dispatch', shiftName: 'DAY_SHIFT', gateDate: '2026-04-17', status: 'CHECKED_OUT' },
  { id: 'gp-4', passNo: 'VIS-2026-0704', passType: 'VISITOR', barcodeUid: 'GP-BC-0704', companyCode: 'ENT-STL', holderName: 'Bureau Veritas ISO 45001 Auditor', vehicleRegNo: 'DM-GA-31-9012', purposeOrItems: 'Annual Plant HSE & Furnace Safety Audit', shiftName: 'DAY_SHIFT', gateDate: '2026-04-18', status: 'OPEN' },
];

export const SecurityGatePassStudio: React.FC = () => {
  const { activeCompany, activeRole, showToast } = useErp();
  const [passes, setPasses] = useState<GatePassRow[]>(INITIAL_PASSES);
  const [lastScan, setLastScan] = useState<string | null>(null);

  const [passType, setPassType] = useState<PassType>('RGP');
  const [holderName, setHolderName] = useState('');
  const [vehicleRegNo, setVehicleRegNo] = useState('');
  const [purposeOrItems, setPurposeOrItems] = useState('');
  const [shiftName, setShiftName] = useState<'DAY_SHIFT' | 'NIGHT_SHIFT'>('DAY_SHIFT');

  const advanceGateStatus = (passId: string) => {
    if (activeRole.code === 'AUDITOR') {
      showToast('RBAC Guard: Auditor role is read-only.', 'error');
      return;
    }
    setPasses((prev) =>
      prev.map((p) => {
        if (p.id !== passId) return p;
        const next: PassStatus =
          p.status === 'OPEN'
            ? 'CHECKED_OUT'
            : p.status === 'CHECKED_OUT' && p.passType === 'RGP'
              ? 'RETURNED'
              : p.status;
        showToast(`${p.passNo} updated: ${p.status} -> ${next}`, 'success');
        return { ...p, status: next };
      })
    );
  };

  useHidBarcodeScanner(true, (barcode) => {
    setLastScan(barcode);
    const hit = passes.find(
      (p) => p.barcodeUid.toLowerCase() === barcode.toLowerCase() || p.passNo.toLowerCase() === barcode.toLowerCase()
    );
    if (hit) {
      advanceGateStatus(hit.id);
    } else {
      showToast(`Gate HID Scanned: ${barcode} (No matching gate pass)`, 'info');
    }
  });

  const scopedPasses = useMemo(
    () => (activeCompany.isGroup ? passes : passes.filter((p) => p.companyCode === activeCompany.code)),
    [passes, activeCompany]
  );

  const handleIssuePass = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeRole.code === 'AUDITOR') {
      showToast('RBAC Guard: Auditor role is read-only.', 'error');
      return;
    }
    const seq = Math.floor(1000 + Math.random() * 8999);
    const prefix = passType === 'VEHICLE' ? 'VGP' : passType === 'VISITOR' ? 'VIS' : passType;
    const passNo = `${prefix}-2026-${seq}`;
    const newPass: GatePassRow = {
      id: `gp-${Date.now()}`,
      passNo,
      passType,
      barcodeUid: `GP-BC-${seq}`,
      companyCode: activeCompany.isGroup ? 'ENT-TEX' : activeCompany.code,
      holderName: holderName.trim(),
      vehicleRegNo: vehicleRegNo.trim() || 'WALK-IN',
      purposeOrItems: purposeOrItems.trim(),
      shiftName,
      gateDate: new Date().toISOString().slice(0, 10),
      status: 'OPEN',
    };
    setPasses((prev) => [newPass, ...prev]);
    setHolderName('');
    setVehicleRegNo('');
    setPurposeOrItems('');
    showToast(`Issued ${passNo} (${newPass.barcodeUid}) — ready for 80mm thermal print.`, 'success');
  };

  const columns: DataTableColumn<GatePassRow>[] = [
    {
      key: 'passNo',
      header: 'Pass No & HID',
      sortable: true,
      render: (r) => (
        <div>
          <div className="font-semibold text-[#1d1d1f]">{r.passNo}</div>
          <div className="font-mono text-[10px] text-slate-400">{r.barcodeUid}</div>
        </div>
      ),
      csvValue: (r) => r.passNo,
      footerTotal: (list) => `Passes (${list.length})`,
    },
    {
      key: 'passType',
      header: 'Type',
      sortable: true,
      render: (r) => (
        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-[#0071e3]">
          {r.passType}
        </span>
      ),
      csvValue: (r) => r.passType,
    },
    {
      key: 'holderName',
      header: 'Holder & Vehicle',
      render: (r) => (
        <div>
          <div className="text-xs font-semibold text-[#1d1d1f]">{r.holderName}</div>
          <div className="text-[11px] text-slate-500">
            {r.vehicleRegNo} · {r.companyCode} · {r.shiftName.replace('_', ' ')}
          </div>
        </div>
      ),
      csvValue: (r) => `${r.holderName} (${r.vehicleRegNo})`,
    },
    {
      key: 'purposeOrItems',
      header: 'Items / Purpose',
      render: (r) => <span className="text-xs text-slate-700">{r.purposeOrItems}</span>,
      csvValue: (r) => r.purposeOrItems,
    },
    {
      key: 'status',
      header: 'Gate Status',
      sortable: true,
      render: (r) => {
        const cls =
          r.status === 'RETURNED'
            ? 'bg-emerald-50 text-emerald-700'
            : r.status === 'CHECKED_OUT'
              ? 'bg-blue-50 text-[#0071e3]'
              : r.status === 'OVERDUE'
                ? 'bg-rose-50 text-rose-700'
                : 'bg-amber-50 text-amber-700';
        return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}>{r.status}</span>;
      },
      csvValue: (r) => r.status,
    },
    {
      key: 'action',
      header: 'Gate Action',
      align: 'center',
      render: (r) =>
        r.status === 'RETURNED' || (r.status === 'CHECKED_OUT' && r.passType !== 'RGP') ? (
          <span className="text-xs text-slate-400">Closed</span>
        ) : (
          <button
            type="button"
            onClick={() => advanceGateStatus(r.id)}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <ArrowRightLeft className="h-3 w-3" />
            {r.status === 'OPEN' ? 'Gate Out' : 'Mark Returned'}
          </button>
        ),
      csvValue: (r) => r.status,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-blue-200 bg-blue-50/80 px-4 py-2.5 text-xs font-semibold text-[#0071e3]">
        <span className="inline-flex items-center gap-2">
          <ScanBarcode className="h-4 w-4" />
          Security Gate USB HID Scanner Active — Scan Pass Barcode (e.g., GP-BC-0418) to Check-Out / Return
        </span>
        {lastScan && (
          <span className="rounded-lg bg-white px-2.5 py-1 font-mono text-[#1d1d1f]">
            Last Scan: {lastScan}
          </span>
        )}
      </div>

      <GlassCard
        showTrafficLights
        windowTitle="Issue Security Gate Pass (RGP / NRGP / Visitor / Vehicle)"
        headerRight={
          <button type="button" onClick={() => window.print()} className="erp-btn-secondary py-1.5 text-xs">
            <Printer className="h-3.5 w-3.5" />
            80mm Thermal Print
          </button>
        }
      >
        <form onSubmit={handleIssuePass} className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Pass Type</label>
            <select value={passType} onChange={(e) => setPassType(e.target.value as PassType)} className="erp-input">
              <option value="RGP">RGP (Returnable)</option>
              <option value="NRGP">NRGP (Non-Returnable)</option>
              <option value="VEHICLE">Vehicle Gate In/Out</option>
              <option value="VISITOR">Visitor Entry Pass</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Holder / Party Name</label>
            <input value={holderName} onChange={(e) => setHolderName(e.target.value)} placeholder="Driver, Visitor or Vendor" className="erp-input" required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Vehicle Reg No</label>
            <input value={vehicleRegNo} onChange={(e) => setVehicleRegNo(e.target.value)} placeholder="DM-TA-14-8821" className="erp-input" />
          </div>
          <div className="lg:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-600">Items / Purpose</label>
            <input value={purposeOrItems} onChange={(e) => setPurposeOrItems(e.target.value)} placeholder="Describe items or visit purpose" className="erp-input" required />
          </div>
          <div className="flex items-end gap-2">
            <select
              value={shiftName}
              onChange={(e) => setShiftName(e.target.value as 'DAY_SHIFT' | 'NIGHT_SHIFT')}
              aria-label="Security shift"
              className="erp-input"
            >
              <option value="DAY_SHIFT">Day</option>
              <option value="NIGHT_SHIFT">Night</option>
            </select>
            <button type="submit" className="erp-btn-primary shrink-0 px-3">
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </form>
      </GlassCard>

      <GlassCard showTrafficLights windowTitle="Live Security Gate Pass & Vehicle Register">
        <div className="p-5">
          <DataTable
            rows={scopedPasses}
            columns={columns}
            exportFilename="enterprise_security_gate_passes"
            typeAccessor={(r) => r.passType}
            statusAccessor={(r) => r.status}
            dateAccessor={(r) => r.gateDate}
            searchAccessor={(r) => `${r.passNo} ${r.barcodeUid} ${r.holderName} ${r.vehicleRegNo} ${r.purposeOrItems}`}
          />
        </div>
      </GlassCard>
    </div>
  );
};
