import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  Printer,
  ScanBarcode,
  ShoppingCart,
  Store,
  Trash2,
  Truck,
} from 'lucide-react';
import React, { useMemo, useRef, useState } from 'react';
import { GlassCard } from '../../components/GlassCard';
import { Modal } from '../../components/Modal';
import {
  DealerAccount,
  INITIAL_DEALERS,
  INITIAL_PRODUCTS,
  INITIAL_VARIANTS,
  ProductVariant,
  WarehouseLocation,
} from '../../store/dualModeCatalog';
import { useErp } from '../../store/ErpContext';
import { formatMoney } from '../../utils/currency';
import { useHidBarcodeScanner } from '../../utils/hidScanner';

type SalesTab = 'RETAIL_POS' | 'WHOLESALE_DEALER' | 'STOCK_TRANSFER';

interface PosCartItem {
  variantId: string;
  sku: string;
  barcode: string;
  productName: string;
  size: string;
  color: string;
  qtyPcs: number;
  unitMrpUsd: number;
}

interface ReceiptSnapshot {
  receiptNo: string;
  timestamp: string;
  items: PosCartItem[];
  totalPcs: number;
  totalUsd: number;
}

interface TransferChallan {
  id: string;
  challanNo: string;
  sku: string;
  barcode: string;
  fromLocation: WarehouseLocation;
  toLocation: WarehouseLocation;
  qtyPcs: number;
  date: string;
  remarks: string;
}

interface WholesaleOrderRecord {
  orderNo: string;
  channel: 'WHOLESALE' | 'DEALERSHIP';
  customerName: string;
  styleCode: string;
  totalPcs: number;
  totalUsd: number;
  date: string;
}

export const DualModeSalesStudio: React.FC = () => {
  const { activeCompany, currency, fxRateUsdBdt, activeRole, showToast } = useErp();
  const [activeTab, setActiveTab] = useState<SalesTab>('RETAIL_POS');
  const [products] = useState(INITIAL_PRODUCTS);
  const [variants, setVariants] = useState<ProductVariant[]>(INITIAL_VARIANTS);
  const [dealers, setDealers] = useState<DealerAccount[]>(INITIAL_DEALERS);

  // Retail POS State
  const [barcodeInput, setBarcodeInput] = useState('');
  const [cart, setCart] = useState<PosCartItem[]>([]);
  const [lastReceipt, setLastReceipt] = useState<ReceiptSnapshot | null>(null);
  const barcodeRef = useRef<HTMLInputElement>(null);

  // Wholesale & Dealership State
  const [channel, setChannel] = useState<'WHOLESALE' | 'DEALERSHIP'>('DEALERSHIP');
  const [selectedDealerId, setSelectedDealerId] = useState(INITIAL_DEALERS[0].id);
  const [selectedStyleCode, setSelectedStyleCode] = useState(INITIAL_PRODUCTS[0].style_code);
  const [packUnit, setPackUnit] = useState<'DOZEN' | 'CARTON'>('DOZEN');
  const [packQty, setPackQty] = useState<number>(2);
  const [matrixOverrides, setMatrixOverrides] = useState<Record<string, number>>({});
  const [wholesaleOrders, setWholesaleOrders] = useState<WholesaleOrderRecord[]>([]);

  // Internal Stock Transfer (Challan) State
  const [transferVariantId, setTransferVariantId] = useState(INITIAL_VARIANTS[0].id);
  const [transferFrom, setTransferFrom] = useState<WarehouseLocation>('WH-BULK');
  const [transferQtyPcs, setTransferQtyPcs] = useState<number>(12);
  const [transferRemarks, setTransferRemarks] = useState('Showroom replenishment batch');
  const [challans, setChallans] = useState<TransferChallan[]>([
    {
      id: 'tr-1',
      challanNo: 'TRN-2026-0418',
      sku: 'HMP09-NVY-M',
      barcode: '8942001001028',
      fromLocation: 'WH-BULK',
      toLocation: 'SR-RETAIL',
      qtyPcs: 24,
      date: '2026-04-18',
      remarks: 'Morning retail showroom refill',
    },
  ]);

  const handleRetailBarcodeScan = (rawCode: string) => {
    const code = rawCode.trim();
    if (!code) return;
    const variant = variants.find((v) => v.barcode === code || v.sku.toLowerCase() === code.toLowerCase());
    if (!variant) {
      showToast(`Barcode ${code} not found in product_variants catalog.`, 'error');
      return;
    }
    const parent = products.find((p) => p.id === variant.product_id);
    if (!parent) return;

    const existing = cart.find((c) => c.variantId === variant.id);
    const desiredQty = (existing?.qtyPcs || 0) + 1;
    const retailAvail = variant.stock_by_location['SR-RETAIL'];
    if (desiredQty > retailAvail) {
      showToast(
        `Insufficient SR-RETAIL stock for ${variant.sku} (Available: ${retailAvail} PCS). Transfer from WH-BULK first.`,
        'error'
      );
      return;
    }

    setCart((prev) =>
      existing
        ? prev.map((c) => (c.variantId === variant.id ? { ...c, qtyPcs: c.qtyPcs + 1 } : c))
        : [
            ...prev,
            {
              variantId: variant.id,
              sku: variant.sku,
              barcode: variant.barcode,
              productName: parent.name,
              size: variant.size,
              color: variant.color,
              qtyPcs: 1,
              unitMrpUsd: parent.mrp,
            },
          ]
    );
    setBarcodeInput('');
    showToast(`Scanned ${variant.sku} (+1 PCS @ MRP ${formatMoney(parent.mrp, currency, fxRateUsdBdt)})`, 'success');
  };

  useHidBarcodeScanner(activeTab === 'RETAIL_POS', (scanned) => {
    handleRetailBarcodeScan(scanned);
  });

  const handleRetailCheckout = () => {
    if (activeRole.code === 'AUDITOR') {
      showToast('RBAC Guard: Auditor role is read-only.', 'error');
      return;
    }
    if (cart.length === 0) {
      showToast('Scan at least one barcode item before checkout.', 'warning');
      return;
    }

    // Deduct base PCS from SR-RETAIL only
    setVariants((prev) =>
      prev.map((v) => {
        const line = cart.find((c) => c.variantId === v.id);
        if (!line) return v;
        return {
          ...v,
          stock_by_location: {
            ...v.stock_by_location,
            'SR-RETAIL': Math.max(0, v.stock_by_location['SR-RETAIL'] - line.qtyPcs),
          },
        };
      })
    );

    const totalPcs = cart.reduce((s, c) => s + c.qtyPcs, 0);
    const totalUsd = Number(cart.reduce((s, c) => s + c.qtyPcs * c.unitMrpUsd, 0).toFixed(2));
    const receiptNo = `POS-2026-${Math.floor(10000 + Math.random() * 89999)}`;
    setLastReceipt({
      receiptNo,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      items: [...cart],
      totalPcs,
      totalUsd,
    });
    setCart([]);
    showToast(`Retail Sale ${receiptNo} completed (${totalPcs} PCS deducted from SR-RETAIL).`, 'success');
  };

  // Wholesale / Dealership Matrix Computation
  const selectedProduct = products.find((p) => p.style_code === selectedStyleCode) || products[0];
  const styleVariants = useMemo(
    () => variants.filter((v) => v.product_id === selectedProduct.id),
    [variants, selectedProduct.id]
  );

  const selectedDealer = dealers.find((d) => d.id === selectedDealerId) || dealers[0];
  const unitTierPrice =
    channel === 'DEALERSHIP' ? selectedProduct.dealer_price : selectedProduct.wholesale_price;
  const packMultiplier = packUnit === 'CARTON' ? 2 : 1; // 1 Dozen = 12 PCS, 1 Carton = 24 PCS

  const expandedMatrix = useMemo(() => {
    return styleVariants.map((v) => {
      const ratioPerDozen = selectedProduct.pack_ratio[v.size] || 0;
      const defaultQty = ratioPerDozen * packMultiplier * Math.max(0, packQty);
      const qtyPcs = matrixOverrides[v.id] !== undefined ? matrixOverrides[v.id] : defaultQty;
      const bulkAvail = v.stock_by_location['WH-BULK'];
      return {
        variant: v,
        qtyPcs,
        bulkAvail,
        insufficient: qtyPcs > bulkAvail,
        lineUsd: Number((qtyPcs * unitTierPrice).toFixed(2)),
      };
    });
  }, [styleVariants, selectedProduct, packMultiplier, packQty, matrixOverrides, unitTierPrice]);

  const bulkSummary = useMemo(() => {
    const totalPcs = expandedMatrix.reduce((s, r) => s + r.qtyPcs, 0);
    const totalUsd = Number(expandedMatrix.reduce((s, r) => s + r.lineUsd, 0).toFixed(2));
    const hasStockError = expandedMatrix.some((r) => r.insufficient);
    const remainingCredit = Number(
      (selectedDealer.credit_limit_usd - selectedDealer.current_balance_usd).toFixed(2)
    );
    const exceedsCredit = channel === 'DEALERSHIP' && totalUsd > remainingCredit;
    return { totalPcs, totalUsd, hasStockError, remainingCredit, exceedsCredit };
  }, [expandedMatrix, selectedDealer, channel]);

  const handleConfirmBulkOrder = () => {
    if (activeRole.code === 'AUDITOR') {
      showToast('RBAC Guard: Auditor role is read-only.', 'error');
      return;
    }
    if (bulkSummary.totalPcs <= 0) {
      showToast('Enter a positive Dozen/Carton quantity or variant PCS.', 'warning');
      return;
    }
    if (bulkSummary.hasStockError) {
      showToast('Order blocked: one or more variants exceed available WH-BULK stock.', 'error');
      return;
    }
    if (bulkSummary.exceedsCredit) {
      showToast(
        `Credit Limit Exceeded for ${selectedDealer.name}: Remaining ${formatMoney(bulkSummary.remainingCredit, currency, fxRateUsdBdt)} < Order ${formatMoney(bulkSummary.totalUsd, currency, fxRateUsdBdt)}.`,
        'error'
      );
      return;
    }

    // Deduct child variant PCS from WH-BULK
    setVariants((prev) =>
      prev.map((v) => {
        const hit = expandedMatrix.find((r) => r.variant.id === v.id);
        if (!hit || hit.qtyPcs <= 0) return v;
        return {
          ...v,
          stock_by_location: {
            ...v.stock_by_location,
            'WH-BULK': Math.max(0, v.stock_by_location['WH-BULK'] - hit.qtyPcs),
          },
        };
      })
    );

    if (channel === 'DEALERSHIP') {
      setDealers((prev) =>
        prev.map((d) =>
          d.id === selectedDealer.id
            ? { ...d, current_balance_usd: Number((d.current_balance_usd + bulkSummary.totalUsd).toFixed(2)) }
            : d
        )
      );
    }

    const orderNo = `${channel === 'DEALERSHIP' ? 'DLR' : 'WHL'}-2026-${Math.floor(1000 + Math.random() * 8999)}`;
    setWholesaleOrders((prev) => [
      {
        orderNo,
        channel,
        customerName: selectedDealer.name,
        styleCode: selectedProduct.style_code,
        totalPcs: bulkSummary.totalPcs,
        totalUsd: bulkSummary.totalUsd,
        date: new Date().toISOString().slice(0, 10),
      },
      ...prev,
    ]);
    setMatrixOverrides({});
    showToast(
      `Confirmed ${orderNo}: ${bulkSummary.totalPcs} PCS deducted from WH-BULK (${formatMoney(bulkSummary.totalUsd, currency, fxRateUsdBdt)}).`,
      'success'
    );
  };

  // Internal Stock Transfer (Challan)
  const transferTo: WarehouseLocation = transferFrom === 'WH-BULK' ? 'SR-RETAIL' : 'WH-BULK';
  const handleStockTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeRole.code === 'AUDITOR') {
      showToast('RBAC Guard: Auditor role is read-only.', 'error');
      return;
    }
    const target = variants.find((v) => v.id === transferVariantId);
    if (!target) return;
    const qty = Math.max(1, Number(transferQtyPcs) || 0);
    const available = target.stock_by_location[transferFrom];
    if (qty > available) {
      showToast(`Insufficient stock at ${transferFrom} (Available: ${available} PCS).`, 'error');
      return;
    }

    setVariants((prev) =>
      prev.map((v) =>
        v.id === target.id
          ? {
              ...v,
              stock_by_location: {
                ...v.stock_by_location,
                [transferFrom]: v.stock_by_location[transferFrom] - qty,
                [transferTo]: v.stock_by_location[transferTo] + qty,
              },
            }
          : v
      )
    );

    const challanNo = `TRN-2026-${Math.floor(1000 + Math.random() * 8999)}`;
    setChallans((prev) => [
      {
        id: `tr-${Date.now()}`,
        challanNo,
        sku: target.sku,
        barcode: target.barcode,
        fromLocation: transferFrom,
        toLocation: transferTo,
        qtyPcs: qty,
        date: new Date().toISOString().slice(0, 10),
        remarks: transferRemarks.trim() || 'Internal Warehouse Transfer',
      },
      ...prev,
    ]);
    showToast(`Transfer Challan ${challanNo}: Moved ${qty} PCS (${transferFrom} -> ${transferTo}).`, 'success');
  };

  return (
    <div className="space-y-4">
      {/* Dual-Mode Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'RETAIL_POS', label: 'Retail POS (HID Barcode · SR-RETAIL)', icon: Store },
            { id: 'WHOLESALE_DEALER', label: 'Wholesale & Dealership (Style Ratio · WH-BULK)', icon: Truck },
            { id: 'STOCK_TRANSFER', label: 'Internal Stock Transfer (WH-BULK ↔ SR-RETAIL)', icon: ArrowRightLeft },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                activeTab === tab.id
                  ? 'bg-[#0071e3] text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: RETAIL POS (USB HID BARCODE SCANNER) */}
      {activeTab === 'RETAIL_POS' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.2fr_1fr]">
          <GlassCard
            showTrafficLights
            windowTitle="Retail POS — USB HID Barcode Scanner (Deducts 1 PCS from SR-RETAIL @ MRP)"
          >
            <div className="space-y-4 p-5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleRetailBarcodeScan(barcodeInput);
                }}
                className="flex flex-col gap-2 sm:flex-row"
              >
                <div className="relative flex-1">
                  <ScanBarcode className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0071e3]" />
                  <input
                    ref={barcodeRef}
                    value={barcodeInput}
                    onChange={(e) => setBarcodeInput(e.target.value)}
                    placeholder="Scan USB HID barcode or type EAN-13 (e.g., 8942001001028) & press Enter..."
                    className="erp-input pl-9 font-mono"
                    autoFocus
                  />
                </div>
                <button type="submit" className="erp-btn-primary shrink-0">
                  Scan / Add 1 PCS
                </button>
              </form>

              <div>
                <div className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-400">
                  Quick-Tap Showroom Barcodes (SR-RETAIL Stock)
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {variants.slice(0, 8).map((v) => {
                    const parent = products.find((p) => p.id === v.product_id)!;
                    const srStock = v.stock_by_location['SR-RETAIL'];
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => handleRetailBarcodeScan(v.barcode)}
                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-left transition hover:border-[#0071e3] hover:bg-blue-50/40"
                      >
                        <div>
                          <div className="text-xs font-bold text-[#1d1d1f]">
                            {v.sku} · {v.size}/{v.color}
                          </div>
                          <div className="font-mono text-[10px] text-slate-500">{v.barcode}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-xs font-bold text-[#0071e3]">
                            {formatMoney(parent.mrp, currency, fxRateUsdBdt)}
                          </div>
                          <div className="text-[10px] font-semibold text-emerald-700">
                            SR: {srStock} PCS
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </GlassCard>

          <GlassCard
            showTrafficLights
            windowTitle="Active POS Cart & 80mm Thermal Checkout"
            headerRight={
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-[#0071e3]">
                {cart.reduce((s, c) => s + c.qtyPcs, 0)} PCS
              </span>
            }
          >
            <div className="space-y-4 p-5">
              {cart.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-xs text-slate-400">
                  <ShoppingCart className="mx-auto mb-2 h-5 w-5 opacity-50" />
                  Scan any variant barcode to start a retail sale.
                </div>
              ) : (
                <div className="space-y-2">
                  {cart.map((item) => (
                    <div
                      key={item.variantId}
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs"
                    >
                      <div>
                        <div className="font-bold text-[#1d1d1f]">
                          {item.productName} ({item.size}/{item.color})
                        </div>
                        <div className="font-mono text-[10px] text-slate-500">
                          {item.sku} · {item.qtyPcs} PCS × {formatMoney(item.unitMrpUsd, currency, fxRateUsdBdt)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold tabular-nums">
                          {formatMoney(item.qtyPcs * item.unitMrpUsd, currency, fxRateUsdBdt)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setCart((prev) => prev.filter((x) => x.variantId !== item.variantId))}
                          className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          aria-label="Remove item"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-sm font-bold">
                <span>Total MRP Payable</span>
                <span className="text-base text-[#0071e3]">
                  {formatMoney(
                    cart.reduce((s, c) => s + c.qtyPcs * c.unitMrpUsd, 0),
                    currency,
                    fxRateUsdBdt
                  )}
                </span>
              </div>

              <button
                type="button"
                disabled={cart.length === 0}
                onClick={handleRetailCheckout}
                className="erp-btn-primary w-full"
              >
                <Printer className="h-4 w-4" />
                Complete Sale &amp; Output 80mm Receipt
              </button>
            </div>
          </GlassCard>
        </div>
      )}

      {/* TAB 2: WHOLESALE & DEALERSHIP ORDER (STYLE CODE + RATIO MATRIX + CREDIT LIMIT) */}
      {activeTab === 'WHOLESALE_DEALER' && (
        <div className="space-y-4">
          <GlassCard
            showTrafficLights
            windowTitle="Wholesale & Dealership Order — Parent Style Code & Size/Color Ratio Matrix"
            headerRight={
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                Source: WH-BULK (PCS)
              </span>
            }
          >
            <div className="space-y-4 p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Selling Tier</label>
                  <select
                    value={channel}
                    onChange={(e) => setChannel(e.target.value as 'WHOLESALE' | 'DEALERSHIP')}
                    className="erp-input"
                  >
                    <option value="DEALERSHIP">Dealership (Dealer Price + Credit Limit)</option>
                    <option value="WHOLESALE">Wholesale (Tiered Wholesale Price)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Dealer / Wholesaler</label>
                  <select
                    value={selectedDealerId}
                    onChange={(e) => setSelectedDealerId(e.target.value)}
                    className="erp-input"
                  >
                    {dealers.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Parent Style Code</label>
                  <select
                    value={selectedStyleCode}
                    onChange={(e) => {
                      setSelectedStyleCode(e.target.value);
                      setMatrixOverrides({});
                    }}
                    className="erp-input"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.style_code}>
                        {p.style_code} — {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Pack Unit</label>
                  <select
                    value={packUnit}
                    onChange={(e) => {
                      setPackUnit(e.target.value as 'DOZEN' | 'CARTON');
                      setMatrixOverrides({});
                    }}
                    className="erp-input"
                  >
                    <option value="DOZEN">Dozen (12 PCS · Ratio 2:4:4:2)</option>
                    <option value="CARTON">Carton (24 PCS · Ratio 4:8:8:4)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Quantity ({packUnit === 'DOZEN' ? 'Dozens' : 'Cartons'})
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={packQty}
                    onChange={(e) => {
                      setPackQty(Number(e.target.value) || 0);
                      setMatrixOverrides({});
                    }}
                    className="erp-input"
                  />
                </div>
              </div>

              {/* Dealer Credit Limit Banner */}
              <div
                className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold ${
                  bulkSummary.exceedsCredit
                    ? 'border-rose-200 bg-rose-50 text-rose-700'
                    : 'border-emerald-200 bg-emerald-50/70 text-emerald-800'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  {bulkSummary.exceedsCredit ? (
                    <AlertTriangle className="h-4 w-4" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  {selectedDealer.name} · Credit Limit:{' '}
                  {formatMoney(selectedDealer.credit_limit_usd, currency, fxRateUsdBdt)} · Current Exposure:{' '}
                  {formatMoney(selectedDealer.current_balance_usd, currency, fxRateUsdBdt)} · Remaining:{' '}
                  {formatMoney(bulkSummary.remainingCredit, currency, fxRateUsdBdt)}
                </span>
                <span>
                  Tier Price: {formatMoney(unitTierPrice, currency, fxRateUsdBdt)} / PCS (MRP{' '}
                  {formatMoney(selectedProduct.mrp, currency, fxRateUsdBdt)})
                </span>
              </div>

              {/* Auto-Expanded Editable Size/Color Ratio Matrix */}
              <div className="erp-table-wrap rounded-2xl border border-slate-200 bg-white">
                <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                      <th className="px-3.5 py-2.5">Child SKU &amp; Barcode</th>
                      <th className="px-3.5 py-2.5">Size / Color</th>
                      <th className="px-3.5 py-2.5 text-right">WH-BULK Avail (PCS)</th>
                      <th className="px-3.5 py-2.5 text-center">Order Qty (Editable PCS)</th>
                      <th className="px-3.5 py-2.5 text-right">Tier Unit Price</th>
                      <th className="px-3.5 py-2.5 text-right">Line Total ({currency})</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {expandedMatrix.map((row) => (
                      <tr key={row.variant.id}>
                        <td className="px-3.5 py-2.5">
                          <div className="font-semibold text-[#1d1d1f]">{row.variant.sku}</div>
                          <div className="font-mono text-[10px] text-slate-400">{row.variant.barcode}</div>
                        </td>
                        <td className="px-3.5 py-2.5 font-semibold">
                          {row.variant.size} · {row.variant.color}
                        </td>
                        <td
                          className={`px-3.5 py-2.5 text-right font-semibold tabular-nums ${
                            row.insufficient ? 'text-rose-600' : 'text-emerald-700'
                          }`}
                        >
                          {row.bulkAvail} PCS
                        </td>
                        <td className="px-3.5 py-2.5 text-center">
                          <input
                            type="number"
                            min={0}
                            value={row.qtyPcs}
                            onChange={(e) =>
                              setMatrixOverrides((prev) => ({
                                ...prev,
                                [row.variant.id]: Math.max(0, Number(e.target.value) || 0),
                              }))
                            }
                            className="w-20 rounded-lg border border-slate-200 bg-white py-1 text-center font-bold tabular-nums focus:border-[#0071e3] focus:outline-none"
                          />
                        </td>
                        <td className="px-3.5 py-2.5 text-right tabular-nums">
                          {formatMoney(unitTierPrice, currency, fxRateUsdBdt)}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-bold tabular-nums">
                          {formatMoney(row.lineUsd, currency, fxRateUsdBdt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-slate-200 bg-slate-50 font-bold">
                      <td colSpan={3} className="px-3.5 py-3">
                        Expanded Bulk Order Total
                      </td>
                      <td className="px-3.5 py-3 text-center text-[#0071e3]">
                        {bulkSummary.totalPcs} PCS
                      </td>
                      <td />
                      <td className="px-3.5 py-3 text-right text-sm text-[#0071e3]">
                        {formatMoney(bulkSummary.totalUsd, currency, fxRateUsdBdt)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleConfirmBulkOrder}
                  disabled={bulkSummary.hasStockError || bulkSummary.exceedsCredit || bulkSummary.totalPcs <= 0}
                  className="erp-btn-primary"
                >
                  Confirm {channel === 'DEALERSHIP' ? 'Dealer' : 'Wholesale'} Order &amp; Deduct WH-BULK
                </button>
              </div>
            </div>
          </GlassCard>

          {wholesaleOrders.length > 0 && (
            <GlassCard showTrafficLights windowTitle={`Confirmed Wholesale & Dealer Orders (${wholesaleOrders.length})`}>
              <div className="space-y-2 p-5">
                {wholesaleOrders.map((o) => (
                  <div
                    key={o.orderNo}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs"
                  >
                    <span>
                      <strong>{o.orderNo}</strong> · {o.channel} · {o.customerName} ({o.styleCode})
                    </span>
                    <span className="font-bold text-[#0071e3]">
                      {o.totalPcs} PCS · {formatMoney(o.totalUsd, currency, fxRateUsdBdt)}
                    </span>
                  </div>
                ))}
              </div>
            </GlassCard>
          )}
        </div>
      )}

      {/* TAB 3: INTERNAL STOCK TRANSFER CHALLAN (WH-BULK <-> SR-RETAIL) */}
      {activeTab === 'STOCK_TRANSFER' && (
        <div className="space-y-4">
          <GlassCard showTrafficLights windowTitle="Internal Stock Transfer Challan (Isolated Base UoM: PCS)">
            <form onSubmit={handleStockTransfer} className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 lg:grid-cols-5">
              <div className="lg:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-600">Product Variant (SKU / Barcode)</label>
                <select
                  value={transferVariantId}
                  onChange={(e) => setTransferVariantId(e.target.value)}
                  className="erp-input"
                >
                  {variants.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.sku} ({v.size}/{v.color}) — WH-BULK: {v.stock_by_location['WH-BULK']} | SR-RETAIL: {v.stock_by_location['SR-RETAIL']}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Transfer Direction</label>
                <select
                  value={transferFrom}
                  onChange={(e) => setTransferFrom(e.target.value as WarehouseLocation)}
                  className="erp-input"
                >
                  <option value="WH-BULK">WH-BULK → SR-RETAIL</option>
                  <option value="SR-RETAIL">SR-RETAIL → WH-BULK</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Quantity (PCS)</label>
                <input
                  type="number"
                  min={1}
                  value={transferQtyPcs}
                  onChange={(e) => setTransferQtyPcs(Number(e.target.value) || 0)}
                  className="erp-input"
                  required
                />
              </div>
              <div className="flex items-end">
                <button type="submit" className="erp-btn-primary w-full">
                  <ArrowRightLeft className="h-4 w-4" />
                  Issue Transfer Challan
                </button>
              </div>
              <div className="sm:col-span-2 lg:col-span-5">
                <input
                  value={transferRemarks}
                  onChange={(e) => setTransferRemarks(e.target.value)}
                  placeholder="Transfer remarks / showroom ref..."
                  className="erp-input"
                />
              </div>
            </form>
          </GlassCard>

          <GlassCard showTrafficLights windowTitle="Issued Internal Stock Transfer Challans">
            <div className="erp-table-wrap p-5">
              <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 uppercase text-slate-500">
                    <th className="py-2 pr-3">Challan No</th>
                    <th className="py-2 pr-3">SKU &amp; Barcode</th>
                    <th className="py-2 pr-3">Direction</th>
                    <th className="py-2 pr-3 text-right">Qty (PCS)</th>
                    <th className="py-2 pr-3">Remarks</th>
                    <th className="py-2 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {challans.map((c) => (
                    <tr key={c.id}>
                      <td className="py-2.5 pr-3 font-semibold text-[#1d1d1f]">{c.challanNo}</td>
                      <td className="py-2.5 pr-3">
                        <div className="font-semibold">{c.sku}</div>
                        <div className="font-mono text-[10px] text-slate-400">{c.barcode}</div>
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-semibold text-[#0071e3]">
                          {c.fromLocation} → {c.toLocation}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-right font-bold tabular-nums">{c.qtyPcs} PCS</td>
                      <td className="py-2.5 pr-3 text-slate-600">{c.remarks}</td>
                      <td className="py-2.5 text-right text-slate-500">{c.date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassCard>
        </div>
      )}

      {/* 80mm Thermal POS Receipt Modal */}
      <Modal
        open={Boolean(lastReceipt)}
        title="80mm Thermal Retail POS Receipt"
        subtitle={lastReceipt ? `${lastReceipt.receiptNo} · ${lastReceipt.timestamp}` : ''}
        onClose={() => setLastReceipt(null)}
        maxWidthClass="sm:max-w-sm"
      >
        {lastReceipt && (
          <div className="space-y-4">
            <div className="print-thermal-80 mx-auto rounded-xl border border-dashed border-slate-300 bg-white p-4 font-mono text-xs text-slate-900">
              <div className="text-center text-sm font-bold">{activeCompany.name}</div>
              <div className="text-center text-[10px] text-slate-500">
                RETAIL SHOWROOM POS (SR-RETAIL)
              </div>
              <div className="my-2 border-t border-dashed border-slate-300" />
              <div>Receipt: {lastReceipt.receiptNo}</div>
              <div>Date   : {lastReceipt.timestamp}</div>
              <div className="my-2 border-t border-dashed border-slate-300" />
              {lastReceipt.items.map((it) => (
                <div key={it.variantId} className="mb-1.5">
                  <div className="font-bold">
                    {it.sku} ({it.size}/{it.color})
                  </div>
                  <div className="flex justify-between">
                    <span>
                      {it.qtyPcs} PCS × {formatMoney(it.unitMrpUsd, currency, fxRateUsdBdt)}
                    </span>
                    <span>{formatMoney(it.qtyPcs * it.unitMrpUsd, currency, fxRateUsdBdt)}</span>
                  </div>
                </div>
              ))}
              <div className="my-2 border-t border-dashed border-slate-300" />
              <div className="flex justify-between text-sm font-bold">
                <span>TOTAL ({lastReceipt.totalPcs} PCS)</span>
                <span>{formatMoney(lastReceipt.totalUsd, currency, fxRateUsdBdt)}</span>
              </div>
              <div className="mt-3 text-center text-[10px] tracking-widest">
                ||| {lastReceipt.receiptNo} |||
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setLastReceipt(null)} className="erp-btn-secondary">
                Close
              </button>
              <button type="button" onClick={() => window.print()} className="erp-btn-primary">
                <Printer className="h-4 w-4" />
                Print 80mm Roll
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
