import { Printer } from 'lucide-react';
import React, { useState } from 'react';
import { useErp } from '../store/ErpContext';
import { Modal } from './Modal';

type PrintFormat = 'CR80' | 'A4' | 'LEGAL' | 'THERMAL_80' | 'BARCODE_5025';

interface PrintStudioModalProps {
  open: boolean;
  onClose: () => void;
}

const PROFILES: Array<{
  id: PrintFormat;
  code: string;
  label: string;
  spec: string;
  cssRule: string;
}> = [
  {
    id: 'CR80',
    code: 'PRT-CR80',
    label: 'CR80 PVC ID Card',
    spec: '85.6 × 53.98 mm · 300 DPI · 3:4 Photo Crop',
    cssRule: '@page { size: 85.6mm 53.98mm; margin: 0; }',
  },
  {
    id: 'A4',
    code: 'PRT-A4',
    label: 'A4 Portrait',
    spec: '210 × 297 mm · HR Forms & GL Vouchers',
    cssRule: '@page { size: A4 portrait; margin: 12mm; }',
  },
  {
    id: 'LEGAL',
    code: 'PRT-LEGAL',
    label: 'Legal Landscape',
    spec: '355.6 × 215.9 mm · Wide Registers',
    cssRule: '@page { size: legal landscape; margin: 10mm; }',
  },
  {
    id: 'THERMAL_80',
    code: 'PRT-POS80',
    label: '80mm Thermal Roll',
    spec: '80 mm × Auto · Gate Pass & POS Receipt',
    cssRule: '@page { size: 80mm auto; margin: 2mm; }',
  },
  {
    id: 'BARCODE_5025',
    code: 'PRT-BAR5025',
    label: '50×25mm Barcode Label',
    spec: '50 × 25 mm · 300 DPI · SKU / Carton Tag',
    cssRule: '@page { size: 50mm 25mm; margin: 1mm; }',
  },
];

export const PrintStudioModal: React.FC<PrintStudioModalProps> = ({ open, onClose }) => {
  const { activeCompany, showToast } = useErp();
  const [selectedFormat, setSelectedFormat] = useState<PrintFormat>('CR80');
  const activeProfile = PROFILES.find((p) => p.id === selectedFormat) || PROFILES[0];

  const handlePrint = () => {
    showToast(`Sending ${activeProfile.label} (${activeProfile.code}) to print queue`, 'success');
    window.print();
  };

  return (
    <Modal
      open={open}
      title="Print Studio — Multi-Format Hardware Profiles"
      subtitle="Calibrated CSS @page rules for CR80 PVC ID, A4, Legal, 80mm Thermal, and 50×25mm Barcode"
      onClose={onClose}
      maxWidthClass="sm:max-w-3xl"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {PROFILES.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedFormat(p.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                selectedFormat === p.id
                  ? 'bg-[#0071e3] text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#1d1d1f]">
              {activeProfile.code} — {activeProfile.spec}
            </span>
            <code className="rounded-md bg-white px-2 py-0.5 text-[11px] text-[#0071e3] ring-1 ring-slate-200">
              {activeProfile.cssRule}
            </code>
          </div>

          {selectedFormat === 'CR80' && (
            <div className="print-cr80 mx-auto max-w-sm rounded-xl border border-blue-200 bg-gradient-to-br from-white to-blue-50/70 p-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-blue-100 pb-2">
                <span className="text-xs font-bold uppercase tracking-wide text-[#1d1d1f]">
                  {activeCompany.name}
                </span>
                <span className="rounded-full bg-[#0071e3]/10 px-2 py-0.5 text-[10px] font-bold text-[#0071e3]">
                  TEX-1001
                </span>
              </div>
              <div className="mt-3 flex items-center gap-3.5">
                <div className="flex h-20 w-16 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-slate-200 text-[10px] font-bold text-slate-500">
                  3:4 PHOTO
                </div>
                <div className="space-y-0.5 text-xs">
                  <div className="text-sm font-bold text-[#1d1d1f]">Salma Akter</div>
                  <div className="text-slate-600">Senior Sewing Operator · Grade G3</div>
                  <div className="text-slate-500">Section: SEWING · Blood: O+</div>
                  <div className="pt-1 font-mono text-[11px] tracking-widest text-slate-700">
                    ||| |||| ||| HID-TEX-1001
                  </div>
                </div>
              </div>
            </div>
          )}

          {selectedFormat === 'THERMAL_80' && (
            <div className="print-thermal-80 mx-auto max-w-[300px] rounded-xl border border-dashed border-slate-300 bg-white p-4 font-mono text-xs text-slate-800">
              <div className="text-center font-bold">{activeCompany.name}</div>
              <div className="text-center text-[11px] text-slate-500">RETURNABLE GATE PASS (RGP)</div>
              <div className="my-2 border-t border-dashed border-slate-300" />
              <div>Pass No: RGP-2026-0418</div>
              <div>Vehicle: DM-TA-14-8821</div>
              <div>Holder : Sajib Engineering Works</div>
              <div>Items  : 2x Juki Servo Motors</div>
              <div className="my-2 border-t border-dashed border-slate-300" />
              <div className="text-center tracking-widest">||| GP-BC-0418 |||</div>
            </div>
          )}

          {selectedFormat === 'BARCODE_5025' && (
            <div className="print-barcode-5025 mx-auto max-w-[240px] rounded-lg border border-slate-300 bg-white p-3 text-center">
              <div className="text-[11px] font-bold text-[#1d1d1f]">SKU-YRN-30C · BIN-A12</div>
              <div className="my-1 font-mono text-lg tracking-widest">|||||||||||||||</div>
              <div className="font-mono text-[10px] text-slate-600">8941000001001 · 30s Combed Yarn</div>
            </div>
          )}

          {(selectedFormat === 'A4' || selectedFormat === 'LEGAL') && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 text-xs text-slate-700">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <strong>{activeCompany.name} — Official ERP Document</strong>
                <span>Format: {activeProfile.label}</span>
              </div>
              <p className="mt-3 leading-relaxed">
                Ready to print vouchers, trial balances, statutory Bangladesh RMG 2023 payroll registers, and English HR letters using native browser print CSS <code>@page</code> margins.
              </p>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="erp-btn-secondary">
            Close
          </button>
          <button type="button" onClick={handlePrint} className="erp-btn-primary">
            <Printer className="h-4 w-4" />
            Print {activeProfile.label}
          </button>
        </div>
      </div>
    </Modal>
  );
};
