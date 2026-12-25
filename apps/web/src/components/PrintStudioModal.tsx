import { Printer } from 'lucide-react';
import React, { useState } from 'react';
import { INITIAL_PRODUCTS, INITIAL_VARIANTS } from '../store/dualModeCatalog';
import { useErp } from '../store/ErpContext';
import { formatMoney } from '../utils/currency';
import { Modal } from './Modal';

type PrintFormat = 'CR80' | 'A4' | 'LEGAL' | 'THERMAL_80' | 'BARCODE_3825' | 'BARCODE_5025';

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
    spec: '80 mm × Auto · Retail POS Receipt & Gate Pass',
    cssRule: '@page { size: 80mm auto; margin: 2mm; }',
  },
  {
    id: 'BARCODE_3825',
    code: 'PRT-BAR3825',
    label: '38×25mm Barcode Label',
    spec: '38 × 25 mm · 300 DPI · Retail Hangtag (product_variants.barcode)',
    cssRule: '@page { size: 38mm 25mm; margin: 1mm; }',
  },
  {
    id: 'BARCODE_5025',
    code: 'PRT-BAR5025',
    label: '50×25mm Barcode Label',
    spec: '50 × 25 mm · 300 DPI · SKU & Carton Tag (product_variants.barcode)',
    cssRule: '@page { size: 50mm 25mm; margin: 1mm; }',
  },
];

export const PrintStudioModal: React.FC<PrintStudioModalProps> = ({ open, onClose }) => {
  const { activeCompany, currency, fxRateUsdBdt, showToast } = useErp();
  const [selectedFormat, setSelectedFormat] = useState<PrintFormat>('BARCODE_5025');
  const [selectedVariantId, setSelectedVariantId] = useState(INITIAL_VARIANTS[0].id);
  const [labelCopies, setLabelCopies] = useState<number>(4);

  const activeProfile = PROFILES.find((p) => p.id === selectedFormat) || PROFILES[0];
  const activeVariant =
    INITIAL_VARIANTS.find((v) => v.id === selectedVariantId) || INITIAL_VARIANTS[0];
  const parentProduct =
    INITIAL_PRODUCTS.find((p) => p.id === activeVariant.product_id) || INITIAL_PRODUCTS[0];

  const handlePrint = () => {
    showToast(
      `Sending ${activeProfile.label} (${activeProfile.code}${
        selectedFormat === 'BARCODE_3825' || selectedFormat === 'BARCODE_5025'
          ? ` · ${activeVariant.barcode} × ${labelCopies}`
          : ''
      }) to print queue`,
      'success'
    );
    window.print();
  };

  return (
    <Modal
      open={open}
      title="ID & Print Studio — Multi-Format Hardware Profiles"
      subtitle="Calibrated CSS @page rules for CR80 PVC ID, A4, Legal, 80mm Thermal, and 38×25mm / 50×25mm Variant Barcode Labels"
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
              <div className="text-center text-[11px] text-slate-500">80MM THERMAL RECEIPT / GATE PASS</div>
              <div className="my-2 border-t border-dashed border-slate-300" />
              <div>SKU    : {activeVariant.sku}</div>
              <div>Barcode: {activeVariant.barcode}</div>
              <div>MRP    : {formatMoney(parentProduct.mrp, currency, fxRateUsdBdt)}</div>
              <div className="my-2 border-t border-dashed border-slate-300" />
              <div className="text-center tracking-widest">||| {activeVariant.barcode} |||</div>
            </div>
          )}

          {(selectedFormat === 'BARCODE_3825' || selectedFormat === 'BARCODE_5025') && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Select Product Variant (`product_variants.barcode`)
                  </label>
                  <select
                    value={selectedVariantId}
                    onChange={(e) => setSelectedVariantId(e.target.value)}
                    className="erp-input"
                  >
                    {INITIAL_VARIANTS.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.sku} · {v.style_code} ({v.size}/{v.color}) — {v.barcode}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Label Copies</label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={labelCopies}
                    onChange={(e) => setLabelCopies(Math.max(1, Number(e.target.value) || 1))}
                    className="erp-input"
                  />
                </div>
              </div>

              <div
                className={`mx-auto rounded-lg border border-slate-300 bg-white p-3 text-center shadow-sm ${
                  selectedFormat === 'BARCODE_3825' ? 'max-w-[205px]' : 'max-w-[265px]'
                }`}
              >
                <div className="truncate text-[10px] font-bold uppercase text-[#1d1d1f]">
                  {activeCompany.name}
                </div>
                <div className="truncate text-[11px] font-semibold text-slate-700">
                  {activeVariant.style_code} · {activeVariant.size} / {activeVariant.color}
                </div>
                <div className="my-1 font-mono text-lg leading-none tracking-widest text-[#1d1d1f]">
                  || ||| | |||| ||| | ||
                </div>
                <div className="font-mono text-[10px] font-semibold text-slate-600">
                  {activeVariant.barcode}
                </div>
                <div className="mt-1 flex items-center justify-between border-t border-slate-200 pt-1 text-[10px] font-bold">
                  <span>{activeVariant.sku}</span>
                  <span className="text-[#0071e3]">
                    MRP {formatMoney(parentProduct.mrp, currency, fxRateUsdBdt)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {(selectedFormat === 'A4' || selectedFormat === 'LEGAL') && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 text-xs text-slate-700">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <strong>{activeCompany.name} — Official ERP Document</strong>
                <span>Format: {activeProfile.label}</span>
              </div>
              <p className="mt-3 leading-relaxed">
                Ready to print vouchers, trial balances, wholesale packing lists, statutory Bangladesh RMG 2023 payroll registers, and English HR letters using native browser print CSS <code>@page</code> margins.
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
