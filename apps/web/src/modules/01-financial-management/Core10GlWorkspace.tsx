import { ArrowRight, CheckCircle2, Plus, ShieldAlert } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { ClientAttachment } from '../../components/AttachmentDrawerModal';
import { DataTable, DataTableColumn } from '../../components/DataTable';
import { GlassCard } from '../../components/GlassCard';
import { Modal } from '../../components/Modal';
import { RecordViewModal } from '../../components/RecordViewModal';
import { useErp } from '../../store/ErpContext';
import { formatMoney } from '../../utils/currency';

type VoucherStatus = 'DRAFT' | 'CHECKED' | 'APPROVED' | 'POSTED' | 'REJECTED';

interface GlVoucherRow {
  id: string;
  voucherNo: string;
  voucherType: 'JV' | 'PV' | 'RV' | 'TV' | 'CV';
  voucherDate: string;
  companyCode: string;
  category: string;
  narration: string;
  totalDebitUsd: number;
  totalCreditUsd: number;
  status: VoucherStatus;
  attachmentCount?: number;
}

const INITIAL_VOUCHERS: GlVoucherRow[] = [
  { id: 'v-1', voucherNo: 'JV-2026-11402', voucherType: 'JV', voucherDate: '2026-04-18', companyCode: 'ENT-TEX', category: 'Cost of Goods', narration: 'Monthly Raw Cotton & Combed Yarn Consumption Accrual', totalDebitUsd: 245000.0, totalCreditUsd: 245000.0, status: 'POSTED' },
  { id: 'v-2', voucherNo: 'PV-2026-09841', voucherType: 'PV', voucherDate: '2026-04-17', companyCode: 'ENT-TEX', category: 'Trade Finance', narration: 'BTB LC Settlement — Imported 30s Combed Yarn Lot #088', totalDebitUsd: 184500.0, totalCreditUsd: 184500.0, status: 'POSTED' },
  { id: 'v-3', voucherNo: 'JV-2026-11401', voucherType: 'JV', voucherDate: '2026-04-16', companyCode: 'ENT-TEX', category: 'Payroll & HR', narration: 'RMG Factory Monthly Payroll & 2023 Statutory Provision', totalDebitUsd: 162400.0, totalCreditUsd: 162400.0, status: 'POSTED' },
  { id: 'v-4', voucherNo: 'TV-2026-04210', voucherType: 'TV', voucherDate: '2026-04-15', companyCode: 'ENT-TEX', category: 'Inter-Company', narration: 'Inter-Company Treasury Working Capital Transfer — Textiles to Steel', totalDebitUsd: 150000.0, totalCreditUsd: 150000.0, status: 'POSTED' },
  { id: 'v-5', voucherNo: 'JV-2026-11400', voucherType: 'JV', voucherDate: '2026-04-14', companyCode: 'ENT-STL', category: 'Plant Utilities', narration: 'Steel Plant Billet Smelting & Captive Power Utility Allocation', totalDebitUsd: 128750.0, totalCreditUsd: 128750.0, status: 'APPROVED' },
  { id: 'v-6', voucherNo: 'PV-2026-09839', voucherType: 'PV', voucherDate: '2026-04-13', companyCode: 'ENT-LOG', category: 'Port & Customs', narration: 'Chattogram Port Freight, Demurrage & C&F Customs Duty Settlement', totalDebitUsd: 96200.0, totalCreditUsd: 96200.0, status: 'CHECKED' },
  { id: 'v-7', voucherNo: 'JV-2026-11399', voucherType: 'JV', voucherDate: '2026-04-12', companyCode: 'ENT-TEX', category: 'Fixed Assets', narration: 'Fixed Assets Knitting & Dyeing Machinery Depreciation — Period 04', totalDebitUsd: 84000.0, totalCreditUsd: 84000.0, status: 'POSTED' },
  { id: 'v-8', voucherNo: 'JV-2026-11398', voucherType: 'JV', voucherDate: '2026-04-11', companyCode: 'ENT-TEX', category: 'Export Revenue', narration: 'Export Realization & EU Buyer Invoice Settlement — HM-Polo-09', totalDebitUsd: 70000.0, totalCreditUsd: 70000.0, status: 'POSTED' },
];

const INITIAL_ATTACHMENTS: ClientAttachment[] = [
  { id: 'att-1', companyId: 'ENT-TEX', moduleKey: 'financial-management', recordId: 'JV-2026-11402', fileName: 'Yarn_Consumption_Requisition_Apr2026.pdf', fileUrl: '#', mimeType: 'application/pdf', fileSizeBytes: 248320, createdAt: '2026-04-18' },
  { id: 'att-2', companyId: 'ENT-TEX', moduleKey: 'financial-management', recordId: 'PV-2026-09841', fileName: 'SCB_BTB_LC_Settlement_Advice.pdf', fileUrl: '#', mimeType: 'application/pdf', fileSizeBytes: 182450, createdAt: '2026-04-17' },
];

export const Core10GlWorkspace: React.FC = () => {
  const { activeCompany, currency, fxRateUsdBdt, activeRole, showToast } = useErp();
  const [vouchers, setVouchers] = useState<GlVoucherRow[]>(INITIAL_VOUCHERS);
  const [attachments, setAttachments] = useState<ClientAttachment[]>(INITIAL_ATTACHMENTS);
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [viewRow, setViewRow] = useState<GlVoucherRow | null>(null);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);

  // New Voucher Form State
  const [nvCompany, setNvCompany] = useState('ENT-TEX');
  const [nvType, setNvType] = useState<GlVoucherRow['voucherType']>('JV');
  const [nvCategory, setNvCategory] = useState('General Ledger');
  const [nvNarration, setNvNarration] = useState('');
  const [nvDebit, setNvDebit] = useState(15000);
  const [nvCredit, setNvCredit] = useState(15000);

  const canWrite = activeRole.code !== 'AUDITOR';
  const canApprove = ['SUPER_ADMIN', 'GROUP_CFO', 'PLANT_HEAD'].includes(activeRole.code);

  const scopedRows = useMemo(() => {
    const base = activeCompany.isGroup
      ? vouchers
      : vouchers.filter((v) => v.companyCode === activeCompany.code);
    return base.map((v) => ({
      ...v,
      attachmentCount: attachments.filter((a) => a.recordId === v.voucherNo).length,
    }));
  }, [vouchers, activeCompany, attachments]);

  const totals = useMemo(() => {
    const dr = scopedRows.reduce((s, r) => s + r.totalDebitUsd, 0);
    const cr = scopedRows.reduce((s, r) => s + r.totalCreditUsd, 0);
    const diff = Number((dr - cr).toFixed(2));
    return { dr, cr, diff, balanced: Math.abs(diff) < 0.001 };
  }, [scopedRows]);

  const advanceStatus = (row: GlVoucherRow) => {
    if (!canApprove) {
      showToast(`RBAC Guard: Role ${activeRole.code} lacks approval authority.`, 'error');
      return;
    }
    if (row.status === 'POSTED') {
      showToast(`Posted voucher ${row.voucherNo} is immutable.`, 'warning');
      return;
    }
    if (row.totalDebitUsd <= 0 || Math.abs(row.totalDebitUsd - row.totalCreditUsd) > 0.001) {
      showToast(
        `Accounting Integrity Violation on ${row.voucherNo}: Total Debit must equal Total Credit before leaving DRAFT.`,
        'error'
      );
      return;
    }

    const nextMap: Record<VoucherStatus, VoucherStatus | null> = {
      DRAFT: 'CHECKED',
      CHECKED: 'APPROVED',
      APPROVED: 'POSTED',
      POSTED: null,
      REJECTED: 'DRAFT',
    };
    const next = nextMap[row.status];
    if (!next) return;

    setVouchers((prev) =>
      prev.map((v) => (v.id === row.id ? { ...v, status: next } : v))
    );
    showToast(`${row.voucherNo} transitioned: ${row.status} -> ${next}`, 'success');
  };

  const handleBulkAction = (action: 'APPROVE' | 'PENDING' | 'DELETE', ids: string[]) => {
    if (!canApprove) {
      showToast(`RBAC Guard: Role ${activeRole.code} cannot execute bulk ${action}.`, 'error');
      return;
    }
    let affected = 0;
    if (action === 'DELETE') {
      setVouchers((prev) =>
        prev.filter((v) => {
          if (ids.includes(v.id) && v.status !== 'POSTED') {
            affected += 1;
            return false;
          }
          return true;
        })
      );
      showToast(`Deleted ${affected} non-posted voucher(s). Posted entries remain protected.`, 'info');
      return;
    }

    setVouchers((prev) =>
      prev.map((v) => {
        if (!ids.includes(v.id) || v.status === 'POSTED') return v;
        if (action === 'APPROVE') {
          if (v.totalDebitUsd <= 0 || Math.abs(v.totalDebitUsd - v.totalCreditUsd) > 0.001) {
            return v;
          }
          affected += 1;
          return { ...v, status: v.status === 'DRAFT' ? 'CHECKED' : 'APPROVED' };
        }
        affected += 1;
        return { ...v, status: 'DRAFT' };
      })
    );
    showToast(`Bulk ${action} applied to ${affected} voucher(s).`, 'success');
  };

  const handleCreateVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWrite) {
      showToast(`RBAC Guard: Role ${activeRole.code} is read-only.`, 'error');
      return;
    }
    const voucherNo = `${nvType}-2026-${Math.floor(11410 + Math.random() * 8000)}`;
    const newRow: GlVoucherRow = {
      id: `v-${Date.now()}`,
      voucherNo,
      voucherType: nvType,
      voucherDate: new Date().toISOString().slice(0, 10),
      companyCode: nvCompany,
      category: nvCategory,
      narration: nvNarration.trim() || 'General Ledger Double-Entry Posting',
      totalDebitUsd: Number(nvDebit),
      totalCreditUsd: Number(nvCredit),
      status: 'DRAFT',
    };
    setVouchers((prev) => [newRow, ...prev]);
    if (pendingFiles.length > 0) {
      const createdAtts: ClientAttachment[] = pendingFiles.map((f, idx) => ({
        id: `att-${Date.now()}-${idx}`,
        companyId: nvCompany,
        moduleKey: 'financial-management',
        recordId: voucherNo,
        fileName: f.name,
        fileUrl: URL.createObjectURL(f),
        mimeType: f.type || 'application/octet-stream',
        fileSizeBytes: f.size,
        createdAt: newRow.voucherDate,
      }));
      setAttachments((prev) => [...createdAtts, ...prev]);
      setPendingFiles([]);
    }
    setNewModalOpen(false);
    setNvNarration('');
    showToast(`Created ${voucherNo} in DRAFT status.`, 'success');
  };

  const columns: DataTableColumn<GlVoucherRow>[] = [
    {
      key: 'voucherNo',
      header: 'Voucher No',
      sortable: true,
      render: (r) => <span className="font-semibold text-[#1d1d1f]">{r.voucherNo}</span>,
      csvValue: (r) => r.voucherNo,
      footerTotal: (rows) => `Totals (${rows.length})`,
    },
    {
      key: 'voucherType',
      header: 'Type',
      sortable: true,
      render: (r) => (
        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-[#0071e3]">
          {r.voucherType}
        </span>
      ),
      csvValue: (r) => r.voucherType,
    },
    {
      key: 'companyCode',
      header: 'Entity',
      sortable: true,
      render: (r) => <span className="text-xs font-semibold text-slate-600">{r.companyCode}</span>,
      csvValue: (r) => r.companyCode,
    },
    {
      key: 'voucherDate',
      header: 'Date',
      sortable: true,
      render: (r) => <span className="text-xs text-slate-600">{r.voucherDate}</span>,
      csvValue: (r) => r.voucherDate,
    },
    {
      key: 'narration',
      header: 'Category & Narration',
      render: (r) => (
        <div>
          <div className="text-xs font-semibold text-[#1d1d1f]">{r.category}</div>
          <div className="text-xs text-slate-500">{r.narration}</div>
        </div>
      ),
      csvValue: (r) => `${r.category}: ${r.narration}`,
    },
    {
      key: 'debit',
      header: `Debit (${currency})`,
      align: 'right',
      sortable: true,
      sortValue: (r) => r.totalDebitUsd,
      render: (r) => formatMoney(r.totalDebitUsd, currency, fxRateUsdBdt),
      csvValue: (r) => r.totalDebitUsd.toFixed(2),
      footerTotal: (rows) =>
        formatMoney(
          rows.reduce((s, x) => s + x.totalDebitUsd, 0),
          currency,
          fxRateUsdBdt
        ),
    },
    {
      key: 'credit',
      header: `Credit (${currency})`,
      align: 'right',
      sortable: true,
      sortValue: (r) => r.totalCreditUsd,
      render: (r) => formatMoney(r.totalCreditUsd, currency, fxRateUsdBdt),
      csvValue: (r) => r.totalCreditUsd.toFixed(2),
      footerTotal: (rows) =>
        formatMoney(
          rows.reduce((s, x) => s + x.totalCreditUsd, 0),
          currency,
          fxRateUsdBdt
        ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (r) => {
        const cls =
          r.status === 'POSTED' || r.status === 'APPROVED'
            ? 'bg-emerald-50 text-emerald-700'
            : r.status === 'CHECKED'
              ? 'bg-amber-50 text-amber-700'
              : 'bg-slate-100 text-slate-600';
        return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}>{r.status}</span>;
      },
      csvValue: (r) => r.status,
      footerTotal: () =>
        totals.balanced ? (
          <span className="inline-flex items-center gap-1 text-xs text-emerald-600">
            <CheckCircle2 className="h-3.5 w-3.5" /> Diff {formatMoney(0, currency, fxRateUsdBdt)}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs text-rose-600">
            <ShieldAlert className="h-3.5 w-3.5" /> Diff {formatMoney(totals.diff, currency, fxRateUsdBdt)}
          </span>
        ),
    },
    {
      key: 'workflow',
      header: 'Maker-Checker',
      align: 'center',
      render: (r) =>
        r.status === 'POSTED' ? (
          <span className="text-xs font-medium text-slate-400">Immutable</span>
        ) : (
          <button
            type="button"
            onClick={() => advanceStatus(r)}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            Advance
            <ArrowRight className="h-3 w-3" />
          </button>
        ),
      csvValue: (r) => (r.status === 'POSTED' ? 'Immutable' : 'Actionable'),
    },
  ];

  return (
    <div className="space-y-4">
      <GlassCard
        showTrafficLights
        windowTitle="CORE-10 General Ledger — Double-Entry Voucher Register"
        headerRight={
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              totals.balanced ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
            }`}
          >
            DR {formatMoney(totals.dr, currency, fxRateUsdBdt)} · CR{' '}
            {formatMoney(totals.cr, currency, fxRateUsdBdt)} · Diff{' '}
            {formatMoney(totals.diff, currency, fxRateUsdBdt)}
          </span>
        }
      >
        <div className="p-5">
          <DataTable
            rows={scopedRows}
            columns={columns}
            exportFilename="enterprise_core10_gl_vouchers"
            categoryAccessor={(r) => r.category}
            typeAccessor={(r) => r.voucherType}
            statusAccessor={(r) => r.status}
            dateAccessor={(r) => r.voucherDate}
            searchAccessor={(r) => `${r.voucherNo} ${r.narration} ${r.category} ${r.companyCode}`}
            onBulkAction={handleBulkAction}
            onViewClick={(r) => setViewRow(r)}
            toolbarRight={
              <button
                type="button"
                onClick={() => setNewModalOpen(true)}
                className="erp-btn-primary"
              >
                <Plus className="h-4 w-4" />
                New GL Voucher
              </button>
            }
          />
        </div>
      </GlassCard>

      <Modal
        open={newModalOpen}
        title="New CORE-10 Double-Entry GL Voucher"
        subtitle="Strict accounting invariant: total_debit === total_credit required before leaving DRAFT"
        onClose={() => setNewModalOpen(false)}
      >
        <form onSubmit={handleCreateVoucher} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Sister Concern</label>
              <select value={nvCompany} onChange={(e) => setNvCompany(e.target.value)} className="erp-input">
                <option value="ENT-TEX">Enterprise Textiles Ltd.</option>
                <option value="ENT-STL">Enterprise Steel &amp; Heavy Ind.</option>
                <option value="ENT-LOG">Enterprise Logistics &amp; Port</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Voucher Type</label>
              <select
                value={nvType}
                onChange={(e) => setNvType(e.target.value as GlVoucherRow['voucherType'])}
                className="erp-input"
              >
                <option value="JV">JV — Journal Voucher</option>
                <option value="PV">PV — Payment Voucher</option>
                <option value="RV">RV — Receipt Voucher</option>
                <option value="TV">TV — Inter-Company Transfer</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Category</label>
              <input value={nvCategory} onChange={(e) => setNvCategory(e.target.value)} className="erp-input" required />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Narration</label>
              <input
                value={nvNarration}
                onChange={(e) => setNvNarration(e.target.value)}
                placeholder="e.g., Export Yarn Accrual"
                className="erp-input"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Total Debit (USD)</label>
              <input
                type="number"
                step="0.01"
                min={0}
                value={nvDebit}
                onChange={(e) => setNvDebit(Number(e.target.value) || 0)}
                className="erp-input"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Total Credit (USD)</label>
              <input
                type="number"
                step="0.01"
                min={0}
                value={nvCredit}
                onChange={(e) => setNvCredit(Number(e.target.value) || 0)}
                className="erp-input"
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Attach Supporting Documents (PDF / Image)
            </label>
            <input
              type="file"
              multiple
              onChange={(e) => setPendingFiles(Array.from(e.target.files || []))}
              className="erp-input"
            />
            {pendingFiles.length > 0 && (
              <div className="mt-1 text-xs font-medium text-[#0071e3]">
                {pendingFiles.length} file(s) ready to attach on save
              </div>
            )}
          </div>

          <div
            className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold ${
              nvDebit > 0 && Math.abs(nvDebit - nvCredit) < 0.001
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-rose-50 text-rose-700'
            }`}
          >
            {nvDebit > 0 && Math.abs(nvDebit - nvCredit) < 0.001
              ? 'Balanced Double-Entry Verified: Diff $0.00'
              : `Unbalanced Entry (Diff: $${(nvDebit - nvCredit).toFixed(2)}) — Cannot advance out of DRAFT`}
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setNewModalOpen(false)} className="erp-btn-secondary">
              Cancel
            </button>
            <button type="submit" className="erp-btn-primary">
              Save as DRAFT
            </button>
          </div>
        </form>
      </Modal>

      <RecordViewModal
        open={Boolean(viewRow)}
        title={viewRow ? `GL Voucher — ${viewRow.voucherNo}` : 'GL Voucher'}
        subtitle={viewRow ? `${viewRow.companyCode} · ${viewRow.category} · ${viewRow.voucherDate}` : ''}
        fields={
          viewRow
            ? [
                { label: 'Voucher No', value: viewRow.voucherNo },
                { label: 'Type / Status', value: `${viewRow.voucherType} · ${viewRow.status}` },
                { label: 'Sister Concern', value: viewRow.companyCode },
                { label: 'Voucher Date', value: viewRow.voucherDate },
                { label: `Total Debit (${currency})`, value: formatMoney(viewRow.totalDebitUsd, currency, fxRateUsdBdt) },
                { label: `Total Credit (${currency})`, value: formatMoney(viewRow.totalCreditUsd, currency, fxRateUsdBdt) },
                { label: 'Category', value: viewRow.category },
                { label: 'Narration', value: viewRow.narration },
              ]
            : []
        }
        attachments={viewRow ? attachments.filter((a) => a.recordId === viewRow.voucherNo) : []}
        onClose={() => setViewRow(null)}
      />
    </div>
  );
};
