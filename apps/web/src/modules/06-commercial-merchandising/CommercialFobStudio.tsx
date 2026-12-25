import { Plus } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { GlassCard } from '../../components/GlassCard';
import { useErp } from '../../store/ErpContext';
import { formatMoney } from '../../utils/currency';

interface BuyerOrder {
  poNumber: string;
  buyer: string;
  styleCode: string;
  orderQty: number;
  fobUnitUsd: number;
  shipmentDate: string;
  tnaStatus: 'ON_TRACK' | 'AT_RISK' | 'DELAYED' | 'SHIPPED';
}

const INITIAL_ORDERS: BuyerOrder[] = [
  { poNumber: 'PO-HM-2026-8841', buyer: 'H&M Europe AB', styleCode: 'HM-Polo-09', orderQty: 45000, fobUnitUsd: 6.85, shipmentDate: '2026-06-15', tnaStatus: 'ON_TRACK' },
  { poNumber: 'PO-ZR-2026-5519', buyer: 'Inditex / Zara Spain', styleCode: 'ZR-Denim-03', orderQty: 32000, fobUnitUsd: 13.40, shipmentDate: '2026-07-05', tnaStatus: 'ON_TRACK' },
  { poNumber: 'PO-ND-2026-3104', buyer: 'Nordic Apparel Group', styleCode: 'Nordic Hoodie-v2', orderQty: 28000, fobUnitUsd: 11.20, shipmentDate: '2026-07-22', tnaStatus: 'AT_RISK' },
];

export const CommercialFobStudio: React.FC = () => {
  const { currency, fxRateUsdBdt, showToast } = useErp();
  const [orders, setOrders] = useState<BuyerOrder[]>(INITIAL_ORDERS);

  // Interactive FOB Costing Sheet (per piece USD)
  const [styleName, setStyleName] = useState('HM-Polo-09');
  const [buyerName, setBuyerName] = useState('H&M Europe AB');
  const [orderQty, setOrderQty] = useState(45000);
  const [fabricCost, setFabricCost] = useState(3.15);
  const [trimCost, setTrimCost] = useState(0.85);
  const [cmCost, setCmCost] = useState(1.45);
  const [washPrintCost, setWashPrintCost] = useState(0.45);
  const [commercialBankCost, setCommercialBankCost] = useState(0.32);
  const [marginPct, setMarginPct] = useState(10);

  const costing = useMemo(() => {
    const subtotal = fabricCost + trimCost + cmCost + washPrintCost + commercialBankCost;
    const profit = (subtotal * marginPct) / 100;
    const unitFob = Number((subtotal + profit).toFixed(2));
    const totalOrderUsd = Number((unitFob * orderQty).toFixed(2));
    return { subtotal, profit, unitFob, totalOrderUsd };
  }, [fabricCost, trimCost, cmCost, washPrintCost, commercialBankCost, marginPct, orderQty]);

  const handleBookOrder = () => {
    const poNumber = `PO-${buyerName.slice(0, 2).toUpperCase()}-2026-${Math.floor(4000 + Math.random() * 5000)}`;
    setOrders((prev) => [
      {
        poNumber,
        buyer: buyerName,
        styleCode: styleName,
        orderQty,
        fobUnitUsd: costing.unitFob,
        shipmentDate: '2026-08-15',
        tnaStatus: 'ON_TRACK',
      },
      ...prev,
    ]);
    showToast(`Booked ${poNumber} at FOB $${costing.unitFob.toFixed(2)}/pc`, 'success');
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <GlassCard
        showTrafficLights
        windowTitle="FOB Costing Sheet Calculator (RMG Merchandising)"
        headerRight={
          <button type="button" onClick={handleBookOrder} className="erp-btn-primary py-1.5 text-xs">
            <Plus className="h-3.5 w-3.5" />
            Book Buyer PO
          </button>
        }
      >
        <div className="space-y-3.5 p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Style Code</label>
              <input value={styleName} onChange={(e) => setStyleName(e.target.value)} className="erp-input" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Buyer</label>
              <input value={buyerName} onChange={(e) => setBuyerName(e.target.value)} className="erp-input" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Order Qty (pcs)</label>
              <input type="number" min={100} value={orderQty} onChange={(e) => setOrderQty(Number(e.target.value) || 0)} className="erp-input" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Fabric ($/pc)</label>
              <input type="number" step="0.05" value={fabricCost} onChange={(e) => setFabricCost(Number(e.target.value) || 0)} className="erp-input" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Trims &amp; Acc ($/pc)</label>
              <input type="number" step="0.05" value={trimCost} onChange={(e) => setTrimCost(Number(e.target.value) || 0)} className="erp-input" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">CM Cost ($/pc)</label>
              <input type="number" step="0.05" value={cmCost} onChange={(e) => setCmCost(Number(e.target.value) || 0)} className="erp-input" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Wash / Print ($/pc)</label>
              <input type="number" step="0.05" value={washPrintCost} onChange={(e) => setWashPrintCost(Number(e.target.value) || 0)} className="erp-input" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Commercial / Bank ($)</label>
              <input type="number" step="0.05" value={commercialBankCost} onChange={(e) => setCommercialBankCost(Number(e.target.value) || 0)} className="erp-input" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Profit Margin (%)</label>
              <input type="number" step="0.5" value={marginPct} onChange={(e) => setMarginPct(Number(e.target.value) || 0)} className="erp-input" />
            </div>
          </div>

          <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-4">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>Direct Cost Subtotal</span>
              <span className="font-semibold">{formatMoney(costing.subtotal, currency, fxRateUsdBdt)} / pc</span>
            </div>
            <div className="mt-1 flex items-center justify-between text-xs text-slate-600">
              <span>Target Margin ({marginPct}%)</span>
              <span className="font-semibold">{formatMoney(costing.profit, currency, fxRateUsdBdt)} / pc</span>
            </div>
            <div className="mt-2.5 flex items-center justify-between border-t border-blue-200 pt-2.5 text-sm font-bold text-[#1d1d1f]">
              <span>Quoted Unit FOB</span>
              <span className="text-[#0071e3]">{formatMoney(costing.unitFob, currency, fxRateUsdBdt)} / pc</span>
            </div>
            <div className="mt-1 flex items-center justify-between text-xs font-semibold text-emerald-700">
              <span>Total Order Export Value ({orderQty.toLocaleString()} pcs)</span>
              <span>{formatMoney(costing.totalOrderUsd, currency, fxRateUsdBdt)}</span>
            </div>
          </div>
        </div>
      </GlassCard>

      <GlassCard showTrafficLights windowTitle="Buyer Orders & TNA Calendar Tracker">
        <div className="erp-table-wrap p-5">
          <table className="w-full min-w-[520px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 uppercase">
                <th className="py-2.5 pr-3">PO Number</th>
                <th className="py-2.5 pr-3">Buyer &amp; Style</th>
                <th className="py-2.5 pr-3 text-right">Qty</th>
                <th className="py-2.5 pr-3 text-right">FOB Value</th>
                <th className="py-2.5 text-right">TNA Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((o) => (
                <tr key={o.poNumber}>
                  <td className="py-3 pr-3 font-semibold text-[#1d1d1f]">{o.poNumber}</td>
                  <td className="py-3 pr-3">
                    <div className="font-semibold">{o.buyer}</div>
                    <div className="text-[11px] text-slate-500">
                      {o.styleCode} · Ship {o.shipmentDate}
                    </div>
                  </td>
                  <td className="py-3 pr-3 text-right tabular-nums">{o.orderQty.toLocaleString()}</td>
                  <td className="py-3 pr-3 text-right font-semibold tabular-nums">
                    {formatMoney(o.orderQty * o.fobUnitUsd, currency, fxRateUsdBdt)}
                  </td>
                  <td className="py-3 text-right">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        o.tnaStatus === 'ON_TRACK' || o.tnaStatus === 'SHIPPED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : o.tnaStatus === 'AT_RISK'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {o.tnaStatus}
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
