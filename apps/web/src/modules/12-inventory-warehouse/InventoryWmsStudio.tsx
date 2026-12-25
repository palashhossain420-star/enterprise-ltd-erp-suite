import { ArrowDownLeft, ArrowUpRight, ScanBarcode } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { DataTable, DataTableColumn } from '../../components/DataTable';
import { GlassCard } from '../../components/GlassCard';
import { useErp } from '../../store/ErpContext';
import { formatMoney } from '../../utils/currency';
import { useHidBarcodeScanner } from '../../utils/hidScanner';

interface InventorySkuRow {
  id: string;
  skuCode: string;
  barcodeUid: string;
  companyCode: string;
  itemName: string;
  category: string;
  warehouseSite: string;
  binLocation: string;
  uom: string;
  valuationMethod: 'FIFO' | 'WEIGHTED_AVG';
  qtyOnHand: number;
  reorderLevel: number;
  unitCostUsd: number;
}

const INITIAL_SKUS: InventorySkuRow[] = [
  { id: 'sku-1', skuCode: 'SKU-YRN-30C', barcodeUid: '8941000001001', companyCode: 'ENT-TEX', itemName: '30s Combed Compact Cotton Yarn', category: 'Raw Yarn', warehouseSite: 'Gazipur Yarn Store', binLocation: 'BIN-A12', uom: 'kg', valuationMethod: 'FIFO', qtyOnHand: 42500, reorderLevel: 10000, unitCostUsd: 3.45 },
  { id: 'sku-2', skuCode: 'SKU-FAB-PIQ', barcodeUid: '8941000001002', companyCode: 'ENT-TEX', itemName: '210 GSM Cotton Pique Dyed Fabric', category: 'Finished Fabric', warehouseSite: 'Gazipur Fabric Store', binLocation: 'BIN-F04', uom: 'kg', valuationMethod: 'WEIGHTED_AVG', qtyOnHand: 18400, reorderLevel: 4000, unitCostUsd: 5.9 },
  { id: 'sku-3', skuCode: 'SKU-STL-BLT', barcodeUid: '8941000002001', companyCode: 'ENT-STL', itemName: 'Grade 500W MS Steel Billets', category: 'Heavy Metals', warehouseSite: 'Sitakunda Yard 1', binLocation: 'BAY-S01', uom: 'mt', valuationMethod: 'FIFO', qtyOnHand: 1450, reorderLevel: 300, unitCostUsd: 540.0 },
  { id: 'sku-4', skuCode: 'SKU-ACC-BTN', barcodeUid: '8941000001009', companyCode: 'ENT-TEX', itemName: 'Matte Engraved Polo Buttons (4-Hole)', category: 'Trims & Acc', warehouseSite: 'Gazipur Trim Store', binLocation: 'BIN-T08', uom: 'gross', valuationMethod: 'FIFO', qtyOnHand: 620, reorderLevel: 800, unitCostUsd: 4.25 },
];

export const InventoryWmsStudio: React.FC = () => {
  const { activeCompany, currency, fxRateUsdBdt, activeRole, showToast } = useErp();
  const [skus, setSkus] = useState<InventorySkuRow[]>(INITIAL_SKUS);
  const [lastScan, setLastScan] = useState<string | null>(null);

  useHidBarcodeScanner(true, (barcode) => {
    setLastScan(barcode);
    const hit = skus.find((s) => s.barcodeUid === barcode || s.skuCode === barcode);
    showToast(
      hit
        ? `SKU Matched: ${hit.itemName} (${hit.binLocation}) — Stock: ${hit.qtyOnHand} ${hit.uom}`
        : `HID Barcode Scanned: ${barcode} (No SKU matched)`,
      hit ? 'success' : 'info'
    );
  });

  const scopedSkus = useMemo(
    () => (activeCompany.isGroup ? skus : skus.filter((s) => s.companyCode === activeCompany.code)),
    [skus, activeCompany]
  );

  const adjustStock = (id: string, delta: number, label: string) => {
    if (activeRole.code === 'AUDITOR') {
      showToast('RBAC Guard: Auditor role is read-only.', 'error');
      return;
    }
    setSkus((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const nextQty = Math.max(0, Number((s.qtyOnHand + delta).toFixed(2)));
        return { ...s, qtyOnHand: nextQty };
      })
    );
    showToast(`${label} recorded (${delta > 0 ? '+' : ''}${delta}). Valuation recalculated.`, 'success');
  };

  const columns: DataTableColumn<InventorySkuRow>[] = [
    {
      key: 'skuCode',
      header: 'SKU & Barcode',
      sortable: true,
      render: (r) => (
        <div>
          <div className="font-semibold text-[#1d1d1f]">{r.skuCode}</div>
          <div className="font-mono text-[10px] text-slate-400">{r.barcodeUid}</div>
        </div>
      ),
      csvValue: (r) => r.skuCode,
      footerTotal: (list) => `SKUs (${list.length})`,
    },
    {
      key: 'itemName',
      header: 'Item & Bin Location',
      render: (r) => (
        <div>
          <div className="font-semibold text-[#1d1d1f]">{r.itemName}</div>
          <div className="text-[11px] text-slate-500">
            {r.warehouseSite} · <strong>{r.binLocation}</strong> · {r.valuationMethod}
          </div>
        </div>
      ),
      csvValue: (r) => `${r.itemName} (${r.warehouseSite} / ${r.binLocation})`,
    },
    {
      key: 'qtyOnHand',
      header: 'On Hand',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.qtyOnHand,
      render: (r) => {
        const low = r.qtyOnHand < r.reorderLevel;
        return (
          <div>
            <span className={`font-bold tabular-nums ${low ? 'text-rose-600' : 'text-[#1d1d1f]'}`}>
              {r.qtyOnHand.toLocaleString()} {r.uom}
            </span>
            {low && <div className="text-[10px] font-bold text-rose-600">REORDER ALERT</div>}
          </div>
        );
      },
      csvValue: (r) => `${r.qtyOnHand} ${r.uom}`,
    },
    {
      key: 'totalValue',
      header: `Stock Value (${currency})`,
      align: 'right',
      sortable: true,
      sortValue: (r) => r.qtyOnHand * r.unitCostUsd,
      render: (r) => formatMoney(r.qtyOnHand * r.unitCostUsd, currency, fxRateUsdBdt),
      csvValue: (r) => (r.qtyOnHand * r.unitCostUsd).toFixed(2),
      footerTotal: (list) =>
        formatMoney(
          list.reduce((s, x) => s + x.qtyOnHand * x.unitCostUsd, 0),
          currency,
          fxRateUsdBdt
        ),
    },
    {
      key: 'actions',
      header: 'Quick Movement',
      align: 'center',
      render: (r) => (
        <div className="flex items-center justify-center gap-1.5">
          <button
            type="button"
            onClick={() => adjustStock(r.id, 250, `GRN In (${r.skuCode})`)}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
          >
            <ArrowDownLeft className="h-3 w-3" /> +250
          </button>
          <button
            type="button"
            onClick={() => adjustStock(r.id, -100, `Issue Out (${r.skuCode})`)}
            className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100"
          >
            <ArrowUpRight className="h-3 w-3" /> -100
          </button>
        </div>
      ),
      csvValue: () => 'GRN / Issue',
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-blue-200 bg-blue-50/80 px-4 py-2.5 text-xs font-semibold text-[#0071e3]">
        <span className="inline-flex items-center gap-2">
          <ScanBarcode className="h-4 w-4" />
          WMS USB HID Barcode Scanner Active — Scan SKU Barcode (e.g., 8941000001001) for Instant Bin Lookup
        </span>
        {lastScan && (
          <span className="rounded-lg bg-white px-2.5 py-1 font-mono text-[#1d1d1f]">
            Last Scan: {lastScan}
          </span>
        )}
      </div>

      <GlassCard showTrafficLights windowTitle="Multi-Site Warehouse & FIFO/Avg Inventory Valuation">
        <div className="p-5">
          <DataTable
            rows={scopedSkus}
            columns={columns}
            exportFilename="enterprise_inventory_wms"
            categoryAccessor={(r) => r.category}
            typeAccessor={(r) => r.warehouseSite}
            searchAccessor={(r) => `${r.skuCode} ${r.barcodeUid} ${r.itemName} ${r.binLocation}`}
          />
        </div>
      </GlassCard>
    </div>
  );
};
