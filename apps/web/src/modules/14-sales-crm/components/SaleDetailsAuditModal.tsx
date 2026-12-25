import {
  BookOpen,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileText,
  Printer,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useErp } from '../../../store/ErpContext';
import { formatMoney } from '../../../utils/currency';
import { getGlTotals, round2 } from '../services/posService';
import { PosSaleRecord } from '../types/pos.types';

interface SaleDetailsAuditModalProps {
  sale: PosSaleRecord | null;
  onClose: () => void;
  onIssueAdjustment: (
    saleId: string,
    payload: {
      lineId: string;
      type: 'MUSHAK_6_7' | 'EXCHANGE';
      qty: number;
      reason: string;
      approver: string;
    }
  ) => void;
}

type ActiveSubPanel =
  | 'NONE'
  | 'TIMELINE'
  | 'AUDIT_LOG'
  | 'MUSHAK_REGISTER'
  | 'ISSUE_RETURN'
  | 'GL_JOURNAL'
  | 'PRINT_THERMAL'
  | 'PRINT_MUSHAK_A4';

export const SaleDetailsAuditModal: React.FC<SaleDetailsAuditModalProps> = ({
  sale,
  onClose,
  onIssueAdjustment,
}) => {
  const { activeCompany, activeRole, currency, fxRateUsdBdt, showToast } = useErp();
  const [subPanel, setSubPanel] = useState<ActiveSubPanel>('NONE');

  // Issue Return / Exchange form state
  const [selectedLineId, setSelectedLineId] = useState<string>('');
  const [adjType, setAdjType] = useState<'MUSHAK_6_7' | 'EXCHANGE'>('MUSHAK_6_7');
  const [adjQty, setAdjQty] = useState<number>(1);
  const [adjReason, setAdjReason] = useState<string>('');

  useEffect(() => {
    if (!sale) return;
    setSubPanel('NONE');
    setSelectedLineId(sale.lines[0]?.id || '');
    setAdjQty(1);
    setAdjReason('');
  }, [sale?.id]);

  // Esc key handler
  useEffect(() => {
    if (!sale) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (subPanel !== 'NONE') {
          setSubPanel('NONE');
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sale, subPanel, onClose]);

  const glTotals = useMemo(() => (sale ? getGlTotals(sale.glLines) : null), [sale]);

  if (!sale || !glTotals) return null;

  const totalCollectedPlusCredit = round2(
    sale.payments.cashPaid +
      sale.payments.cardPaid +
      sale.payments.mfsPaid +
      sale.payments.storeCreditPaid +
      sale.payments.onAccountCredit
  );

  const selectedLine = sale.lines.find((l) => l.id === selectedLineId) || sale.lines[0];
  const maxAdjustableQty = selectedLine
    ? Math.max(0, selectedLine.soldQty - selectedLine.returnQty - selectedLine.exchangeQty)
    : 0;

  const handleSubmitAdjustment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLine || maxAdjustableQty <= 0) {
      showToast('No remaining adjustable quantity on the selected line.', 'warning');
      return;
    }
    const safeQty = Math.min(Math.max(1, adjQty), maxAdjustableQty);
    onIssueAdjustment(sale.id, {
      lineId: selectedLine.id,
      type: adjType,
      qty: safeQty,
      reason: adjReason.trim() || 'Customer return / size exchange verified at counter',
      approver: `${activeRole.label} (Approved)`,
    });
    setAdjReason('');
    setAdjQty(1);
    setSubPanel('NONE');
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Sale Details ${sale.invoiceNo}`}
      onClick={onClose}
    >
      <div
        className="flex max-h-[94vh] w-full flex-col overflow-hidden rounded-t-3xl border border-white/80 bg-[#f5f7fa] shadow-2xl sm:max-w-6xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* macOS Light Glass Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 bg-white/90 px-5 py-3.5 backdrop-blur-xl">
          <div className="flex items-center gap-3 min-w-0">
            <div className="hidden sm:flex items-center gap-1.5" aria-hidden="true">
              <button
                type="button"
                onClick={onClose}
                className="h-3 w-3 rounded-full bg-[#ff5f56] ring-1 ring-black/10"
                aria-label="Close modal"
              />
              <span className="h-3 w-3 rounded-full bg-[#ffbd2e] ring-1 ring-black/10" />
              <span className="h-3 w-3 rounded-full bg-[#27c93f] ring-1 ring-black/10" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-[#1d1d1f] tabular-nums">
                  Invoice #{sale.invoiceNo}
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                  <CheckCircle2 className="h-3 w-3" />
                  {sale.status} [{sale.approvalStatus}]
                </span>
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#0071e3] ring-1 ring-blue-200">
                  {sale.mode === 'WHOLESALE' ? 'Wholesale / Dealership' : 'Retail Barcode POS'}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                  Mushak 6.3: {sale.mushak63No}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-0.5 text-xs text-slate-500">
                <span>
                  <strong className="text-slate-700">Date:</strong>{' '}
                  <span className="tabular-nums">{sale.date}</span>
                </span>
                <span>
                  <strong className="text-slate-700">Customer:</strong> {sale.customer.name} (
                  <span className="font-mono text-slate-700">BIN: {sale.customer.bin13}</span>)
                </span>
                <span>
                  <strong className="text-slate-700">Branch:</strong> {sale.branch}
                </span>
                <span>
                  <strong className="text-slate-700">Cashier:</strong> {sale.cashier}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#1d1d1f]"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {/* 5 Summary KPI Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="rounded-2xl border border-white/80 bg-white/85 p-3.5 shadow-sm">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Total Quantity (PCS)
              </div>
              <div className="mt-1 text-lg font-bold text-[#1d1d1f] tabular-nums">
                {sale.totalQtyPcs.toLocaleString()} PCS
              </div>
            </div>
            <div className="rounded-2xl border border-white/80 bg-white/85 p-3.5 shadow-sm">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Gross Amount
              </div>
              <div className="mt-1 text-lg font-bold text-[#1d1d1f] tabular-nums">
                {formatMoney(sale.grossAmount, currency, fxRateUsdBdt)}
              </div>
            </div>
            <div className="rounded-2xl border border-white/80 bg-white/85 p-3.5 shadow-sm">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Total Discount
              </div>
              <div className="mt-1 text-lg font-bold text-amber-600 tabular-nums">
                -{formatMoney(sale.totalDiscount, currency, fxRateUsdBdt)}
              </div>
            </div>
            <div className="rounded-2xl border border-white/80 bg-white/85 p-3.5 shadow-sm">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                VAT (Mushak 6.3)
              </div>
              <div className="mt-1 text-lg font-bold text-indigo-600 tabular-nums">
                {formatMoney(sale.vatAmount, currency, fxRateUsdBdt)}
              </div>
            </div>
            <div className="col-span-2 rounded-2xl border border-blue-200/80 bg-blue-50/70 p-3.5 shadow-sm sm:col-span-1">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#0071e3]">
                Net Payable
              </div>
              <div className="mt-1 text-lg font-bold text-[#0071e3] tabular-nums">
                {formatMoney(sale.netPayable, currency, fxRateUsdBdt)}
              </div>
            </div>
          </div>

          {/* Line Item Breakdown Table */}
          <div className="rounded-2xl border border-white/80 bg-white/90 shadow-sm overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200/75 px-4 py-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#1d1d1f]">
                Line Item Breakdown (Immutable Mushak 6.3 Register)
              </h3>
              <span className="text-[11px] font-medium text-slate-500">
                {sale.lines.length} SKU line(s)
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead className="bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-3.5 py-2.5">Item Code &amp; Description</th>
                    <th className="px-3 py-2.5">Variant</th>
                    <th className="px-3 py-2.5 text-right">Sold Qty</th>
                    <th className="px-3 py-2.5 text-right">Return Qty</th>
                    <th className="px-3 py-2.5 text-right">Exchange Qty</th>
                    <th className="px-3 py-2.5 text-right">Unit Price</th>
                    <th className="px-3 py-2.5 text-right">Discount</th>
                    <th className="px-3 py-2.5 text-right">Net Amount</th>
                    <th className="px-3.5 py-2.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sale.lines.map((line) => (
                    <tr key={line.id} className="hover:bg-slate-50/60">
                      <td className="px-3.5 py-2.5">
                        <div className="font-mono font-semibold text-[#1d1d1f]">{line.itemCode}</div>
                        <div className="text-[11px] text-slate-500">{line.description}</div>
                      </td>
                      <td className="px-3 py-2.5 font-medium text-slate-700">{line.variant}</td>
                      <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-[#1d1d1f]">
                        {line.soldQty}
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-rose-600">
                        {line.returnQty}
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-amber-600">
                        {line.exchangeQty}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-slate-700">
                        {formatMoney(line.unitPrice, currency, fxRateUsdBdt)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-amber-600">
                        {formatMoney(line.discount, currency, fxRateUsdBdt)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-bold tabular-nums text-[#1d1d1f]">
                        {formatMoney(line.netAmount, currency, fxRateUsdBdt)}
                      </td>
                      <td className="px-3.5 py-2.5 text-center">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            line.status === 'SOLD'
                              ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                              : line.status === 'EXCHANGED'
                                ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
                                : 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                          }`}
                        >
                          {line.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Two-Column Grid: Split Payment Settlement + Returns / Exchange / Credit Notes */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Split Payment Settlement Breakdown */}
            <div className="rounded-2xl border border-white/80 bg-white/90 p-4 shadow-sm">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#1d1d1f]">
                Split Payment Settlement Breakdown
              </h3>
              <div className="mt-3 space-y-2 text-xs">
                <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                  <span className="font-medium text-slate-600">Cash Paid</span>
                  <span className="font-bold tabular-nums text-[#1d1d1f]">
                    {formatMoney(sale.payments.cashPaid, currency, fxRateUsdBdt)}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                  <div>
                    <span className="font-medium text-slate-600">Bank / Card</span>
                    {sale.payments.cardTxId && (
                      <span className="ml-2 rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500 ring-1 ring-slate-200">
                        TxID: {sale.payments.cardTxId}
                      </span>
                    )}
                  </div>
                  <span className="font-bold tabular-nums text-[#1d1d1f]">
                    {formatMoney(sale.payments.cardPaid, currency, fxRateUsdBdt)}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                  <div>
                    <span className="font-medium text-slate-600">
                      MFS ({sale.payments.mfsProvider})
                    </span>
                    {sale.payments.mfsTrxId && (
                      <span className="ml-2 rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500 ring-1 ring-slate-200">
                        TrxID: {sale.payments.mfsTrxId}
                      </span>
                    )}
                  </div>
                  <span className="font-bold tabular-nums text-[#1d1d1f]">
                    {formatMoney(sale.payments.mfsPaid, currency, fxRateUsdBdt)}
                  </span>
                </div>
                {sale.payments.storeCreditPaid > 0 && (
                  <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                    <span className="font-medium text-slate-600">Store Credit Redeemed</span>
                    <span className="font-bold tabular-nums text-[#1d1d1f]">
                      {formatMoney(sale.payments.storeCreditPaid, currency, fxRateUsdBdt)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between rounded-xl bg-amber-50/70 px-3 py-2 ring-1 ring-amber-200/70">
                  <div>
                    <span className="font-semibold text-amber-800">On-Account Credit / Due</span>
                    <div className="text-[10px] text-amber-700 tabular-nums">
                      Remaining Credit Limit:{' '}
                      {formatMoney(sale.customer.remainingCreditLimit, currency, fxRateUsdBdt)}
                    </div>
                  </div>
                  <span className="font-bold tabular-nums text-amber-900">
                    {formatMoney(sale.payments.onAccountCredit, currency, fxRateUsdBdt)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-slate-200 pt-2.5 text-sm font-bold text-[#0071e3]">
                  <span>Total Collected + Credit</span>
                  <span className="tabular-nums">
                    {formatMoney(totalCollectedPlusCredit, currency, fxRateUsdBdt)}
                  </span>
                </div>
              </div>
            </div>

            {/* Returns, Exchange & Credit Notes Panel */}
            <div className="rounded-2xl border border-white/80 bg-white/90 p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#1d1d1f]">
                  Returns, Exchange &amp; Credit Notes (Mushak 6.7 / 6.8)
                </h3>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                  {sale.adjustments.length} Note(s)
                </span>
              </div>

              {sale.adjustments.length === 0 ? (
                <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center text-xs text-slate-500">
                  No Mushak 6.7 credit notes or exchange vouchers issued against this invoice.
                  Original Mushak 6.3 remains untouched.
                </div>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {sale.adjustments.map((adj) => (
                    <div
                      key={adj.id}
                      className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              adj.type === 'MUSHAK_6_7'
                                ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                                : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
                            }`}
                          >
                            {adj.type === 'MUSHAK_6_7' ? 'MUSHAK 6.7 CREDIT NOTE' : 'EXCHANGE VOUCHER'}
                          </span>
                          <span className="font-mono font-bold text-[#1d1d1f]">{adj.noteNo}</span>
                        </div>
                        <span className="font-bold tabular-nums text-rose-700">
                          {formatMoney(adj.amount, currency, fxRateUsdBdt)} ({adj.qty} PCS)
                        </span>
                      </div>
                      <div className="mt-1.5 text-[11px] text-slate-600">
                        <strong>{adj.itemCode}</strong> ({adj.variant}) — {adj.reason}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500">
                        <span>Voucher Ref: {adj.voucherRef}</span>
                        <span>Approver: {adj.approvedBy}</span>
                        <span className="tabular-nums">{adj.issuedAt}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Interactive Sub-Panels triggered by Bottom Action Buttons */}
          {subPanel === 'TIMELINE' && (
            <div className="rounded-2xl border border-blue-200 bg-white p-4 shadow-sm">
              <h4 className="text-xs font-bold uppercase tracking-wide text-[#0071e3]">
                Order &amp; Compliance Timeline
              </h4>
              <div className="mt-3 space-y-2.5">
                {sale.timeline.map((ev) => (
                  <div key={ev.id} className="flex items-start gap-3 text-xs">
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#0071e3]" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[#1d1d1f]">{ev.stage}</span>
                        <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                          {ev.timestamp}
                        </span>
                      </div>
                      <div className="text-slate-600">{ev.detail}</div>
                      <div className="text-[11px] text-slate-400">Actor: {ev.actor}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {subPanel === 'AUDIT_LOG' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <h4 className="text-xs font-bold uppercase tracking-wide text-[#1d1d1f]">
                Immutable Audit Trail (`audit_logs`)
              </h4>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-xs">
                  <thead className="bg-slate-50 text-[11px] font-semibold text-slate-500">
                    <tr>
                      <th className="px-3 py-2">Timestamp</th>
                      <th className="px-3 py-2">User / Role</th>
                      <th className="px-3 py-2">IP Address</th>
                      <th className="px-3 py-2">Action</th>
                      <th className="px-3 py-2">Summary</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sale.auditLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="px-3 py-2 font-mono text-[11px] tabular-nums">{log.timestamp}</td>
                        <td className="px-3 py-2">
                          <span className="font-semibold">{log.user}</span> ({log.role})
                        </td>
                        <td className="px-3 py-2 font-mono text-[11px]">{log.ipAddress}</td>
                        <td className="px-3 py-2 font-mono text-[11px] font-semibold text-[#0071e3]">
                          {log.action}
                        </td>
                        <td className="px-3 py-2 text-slate-600">{log.summary}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {subPanel === 'MUSHAK_REGISTER' && (
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 text-xs">
              <h4 className="font-bold uppercase tracking-wide text-indigo-800">
                NBR Mushak 6.3 Tax Invoice Register (Locked / Immutable)
              </h4>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div>
                  <span className="text-slate-500">Mushak 6.3 Challan:</span>{' '}
                  <strong className="font-mono text-[#1d1d1f]">{sale.mushak63No}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Buyer 13-Digit BIN:</span>{' '}
                  <strong className="font-mono text-[#1d1d1f]">{sale.customer.bin13}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Output VAT Posted:</span>{' '}
                  <strong className="tabular-nums text-indigo-700">
                    {formatMoney(sale.vatAmount, currency, fxRateUsdBdt)}
                  </strong>
                </div>
              </div>
              <p className="mt-2 text-[11px] text-slate-600">
                Per NBR Bangladesh VAT Act 2012, issued Mushak 6.3 invoices cannot be edited or deleted.
                Any return or credit adjustment must be issued as a linked Mushak 6.7 Credit Note.
              </p>
            </div>
          )}

          {subPanel === 'ISSUE_RETURN' && (
            <form
              onSubmit={handleSubmitAdjustment}
              className="rounded-2xl border border-rose-200 bg-white p-4 shadow-sm space-y-3"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wide text-rose-700">
                  Issue Mushak 6.7 Credit Note / Exchange Voucher (Non-Mutating)
                </h4>
                <span className="text-[11px] text-slate-500">
                  Original Mushak 6.3 ({sale.mushak63No}) remains immutable
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Select Sold Line Item
                  </label>
                  <select
                    value={selectedLineId}
                    onChange={(e) => setSelectedLineId(e.target.value)}
                    className="erp-input"
                  >
                    {sale.lines.map((l) => {
                      const rem = l.soldQty - l.returnQty - l.exchangeQty;
                      return (
                        <option key={l.id} value={l.id}>
                          {l.itemCode} ({l.variant}) — Remaining: {rem} PCS
                        </option>
                      );
                    })}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Adjustment Type
                  </label>
                  <select
                    value={adjType}
                    onChange={(e) => setAdjType(e.target.value as 'MUSHAK_6_7' | 'EXCHANGE')}
                    className="erp-input"
                  >
                    <option value="MUSHAK_6_7">Mushak 6.7 Credit Note (Return)</option>
                    <option value="EXCHANGE">Exchange Voucher (Size Swap)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Qty (Max {maxAdjustableQty} PCS)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={Math.max(1, maxAdjustableQty)}
                    value={adjQty}
                    onChange={(e) => setAdjQty(Math.max(1, Number(e.target.value) || 1))}
                    className="erp-input tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Reason / Inspection Note
                </label>
                <input
                  type="text"
                  value={adjReason}
                  onChange={(e) => setAdjReason(e.target.value)}
                  placeholder="e.g., Size exchange or minor fabric defect approved by Floor Supervisor"
                  className="erp-input"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSubPanel('NONE')}
                  className="erp-btn-secondary py-1.5 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={maxAdjustableQty <= 0}
                  className="erp-btn-primary py-1.5 text-xs disabled:opacity-50"
                >
                  Post {adjType === 'MUSHAK_6_7' ? 'Mushak 6.7 Credit Note' : 'Exchange Voucher'}
                </button>
              </div>
            </form>
          )}

          {subPanel === 'GL_JOURNAL' && (
            <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wide text-emerald-800">
                  CORE-10 Double-Entry GL Journal — {sale.glVoucherNo}
                </h4>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200 tabular-nums">
                  Balanced · Diff: {formatMoney(glTotals.diff, currency, fxRateUsdBdt)}
                </span>
              </div>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-xs">
                  <thead className="bg-slate-50 text-[11px] font-semibold text-slate-500">
                    <tr>
                      <th className="px-3 py-2">Account Code</th>
                      <th className="px-3 py-2">Account Name</th>
                      <th className="px-3 py-2 text-right">Debit</th>
                      <th className="px-3 py-2 text-right">Credit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sale.glLines.map((gl, idx) => (
                      <tr key={`${gl.accountCode}-${idx}`}>
                        <td className="px-3 py-2 font-mono font-semibold text-slate-700">
                          {gl.accountCode}
                        </td>
                        <td className="px-3 py-2 text-slate-700">{gl.accountName}</td>
                        <td className="px-3 py-2 text-right font-semibold tabular-nums text-[#1d1d1f]">
                          {gl.debit > 0 ? formatMoney(gl.debit, currency, fxRateUsdBdt) : '—'}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold tabular-nums text-[#1d1d1f]">
                          {gl.credit > 0 ? formatMoney(gl.credit, currency, fxRateUsdBdt) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="border-t-2 border-slate-200 bg-slate-50 font-bold">
                    <tr>
                      <td colSpan={2} className="px-3 py-2 text-slate-700">
                        Total CORE-10 Ledger Posting
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums text-emerald-700">
                        {formatMoney(glTotals.totalDebit, currency, fxRateUsdBdt)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums text-emerald-700">
                        {formatMoney(glTotals.totalCredit, currency, fxRateUsdBdt)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          {subPanel === 'PRINT_THERMAL' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="mx-auto max-w-[300px] rounded-xl border border-dashed border-slate-300 bg-white p-4 font-mono text-xs text-slate-800">
                <div className="text-center font-bold">{activeCompany.name}</div>
                <div className="text-center text-[10px] text-slate-500">
                  80MM THERMAL POS RECEIPT · MUSHAK 6.3
                </div>
                <div className="my-2 border-t border-dashed border-slate-300" />
                <div>INV : {sale.invoiceNo}</div>
                <div>M63 : {sale.mushak63No}</div>
                <div>DATE: {sale.date}</div>
                <div>BIN : {sale.customer.bin13}</div>
                <div className="my-2 border-t border-dashed border-slate-300" />
                {sale.lines.map((l) => (
                  <div key={l.id} className="flex justify-between text-[11px]">
                    <span className="truncate pr-2">
                      {l.soldQty}x {l.itemCode}
                    </span>
                    <span className="tabular-nums">
                      {formatMoney(l.netAmount, currency, fxRateUsdBdt)}
                    </span>
                  </div>
                ))}
                <div className="my-2 border-t border-dashed border-slate-300" />
                <div className="flex justify-between">
                  <span>VAT (7.5%):</span>
                  <span className="tabular-nums">{formatMoney(sale.vatAmount, currency, fxRateUsdBdt)}</span>
                </div>
                <div className="flex justify-between font-bold">
                  <span>NET PAYABLE:</span>
                  <span className="tabular-nums">{formatMoney(sale.netPayable, currency, fxRateUsdBdt)}</span>
                </div>
                <div className="mt-3 text-center text-[10px] tracking-widest">
                  ||| {sale.invoiceNo} |||
                </div>
              </div>
              <div className="mt-3 flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    showToast(`Printing 80mm Thermal Receipt for ${sale.invoiceNo}`, 'success');
                    window.print();
                  }}
                  className="erp-btn-primary py-1.5 text-xs"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Send to 80mm Thermal Printer
                </button>
              </div>
            </div>
          )}

          {subPanel === 'PRINT_MUSHAK_A4' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm text-xs">
              <div className="flex items-start justify-between border-b border-slate-200 pb-3">
                <div>
                  <div className="text-sm font-bold text-[#1d1d1f]">{activeCompany.name}</div>
                  <div className="text-[11px] text-slate-500">
                    Government of the People&apos;s Republic of Bangladesh · National Board of Revenue (NBR)
                  </div>
                </div>
                <div className="text-right">
                  <div className="rounded-lg bg-slate-900 px-2.5 py-1 font-mono text-[11px] font-bold text-white">
                    MUSHAK 6.3 (A4 TAX INVOICE)
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-slate-600">{sale.mushak63No}</div>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 text-[11px]">
                <div>
                  <div><strong>Buyer:</strong> {sale.customer.name}</div>
                  <div><strong>Buyer 13-Digit BIN:</strong> {sale.customer.bin13}</div>
                </div>
                <div className="text-right">
                  <div><strong>Invoice No:</strong> {sale.invoiceNo}</div>
                  <div><strong>Date &amp; Time:</strong> {sale.date}</div>
                </div>
              </div>
              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    showToast(`Printing A4 Mushak 6.3 Tax Invoice (${sale.mushak63No})`, 'success');
                    window.print();
                  }}
                  className="erp-btn-primary py-1.5 text-xs"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print A4 Mushak 6.3
                </button>
              </div>
            </div>
          )}

          {/* CORE-10 Balanced Ledger Posting Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-3 text-xs">
            <div className="flex items-center gap-2 font-semibold text-emerald-900">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>CORE-10 Balanced Ledger Posting ({sale.glVoucherNo})</span>
            </div>
            <div className="flex flex-wrap items-center gap-4 font-mono font-bold tabular-nums text-emerald-800">
              <span>Debit: {formatMoney(glTotals.totalDebit, currency, fxRateUsdBdt)}</span>
              <span>Credit: {formatMoney(glTotals.totalCredit, currency, fxRateUsdBdt)}</span>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-emerald-700 ring-1 ring-emerald-300">
                Diff: {formatMoney(glTotals.diff, currency, fxRateUsdBdt)}
              </span>
            </div>
          </div>
        </div>

        {/* Sticky Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur-xl">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSubPanel(subPanel === 'TIMELINE' ? 'NONE' : 'TIMELINE')}
              className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold transition inline-flex items-center gap-1.5 ${
                subPanel === 'TIMELINE'
                  ? 'bg-[#0071e3] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              Order Timeline
            </button>
            <button
              type="button"
              onClick={() => setSubPanel(subPanel === 'AUDIT_LOG' ? 'NONE' : 'AUDIT_LOG')}
              className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold transition inline-flex items-center gap-1.5 ${
                subPanel === 'AUDIT_LOG'
                  ? 'bg-[#0071e3] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Audit Log
            </button>
            <button
              type="button"
              onClick={() =>
                setSubPanel(subPanel === 'MUSHAK_REGISTER' ? 'NONE' : 'MUSHAK_REGISTER')
              }
              className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold transition inline-flex items-center gap-1.5 ${
                subPanel === 'MUSHAK_REGISTER'
                  ? 'bg-[#0071e3] text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <FileCheck2 className="h-3.5 w-3.5" />
              Mushak 6.3 Register
            </button>
            <button
              type="button"
              onClick={() => setSubPanel(subPanel === 'ISSUE_RETURN' ? 'NONE' : 'ISSUE_RETURN')}
              className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold transition inline-flex items-center gap-1.5 ${
                subPanel === 'ISSUE_RETURN'
                  ? 'bg-rose-600 text-white'
                  : 'border border-rose-200 bg-rose-50/70 text-rose-700 hover:bg-rose-100/70'
              }`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Issue Return / Exchange
            </button>
            <button
              type="button"
              onClick={() => setSubPanel(subPanel === 'GL_JOURNAL' ? 'NONE' : 'GL_JOURNAL')}
              className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold transition inline-flex items-center gap-1.5 ${
                subPanel === 'GL_JOURNAL'
                  ? 'bg-emerald-600 text-white'
                  : 'border border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100/70'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              View GL Journal
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setSubPanel(subPanel === 'PRINT_THERMAL' ? 'NONE' : 'PRINT_THERMAL')
              }
              className="erp-btn-secondary py-1.5 text-xs"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Thermal 80mm
            </button>
            <button
              type="button"
              onClick={() =>
                setSubPanel(subPanel === 'PRINT_MUSHAK_A4' ? 'NONE' : 'PRINT_MUSHAK_A4')
              }
              className="erp-btn-primary py-1.5 text-xs"
            >
              <FileText className="h-3.5 w-3.5" />
              Print Mushak 6.3 (A4)
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
            >
              Close (Esc)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
