import { ArrowRight, Plus } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { ClientAttachment } from '../../components/AttachmentDrawerModal';
import { DataTable, DataTableColumn } from '../../components/DataTable';
import { GlassCard } from '../../components/GlassCard';
import { RecordViewModal } from '../../components/RecordViewModal';
import { useErp } from '../../store/ErpContext';
import { formatMoney } from '../../utils/currency';

type ProcDocType = 'PR' | 'RFQ' | 'PO' | 'GRN';
type ProcStatus = 'DRAFT' | 'CHECKED' | 'APPROVED' | 'POSTED';

interface ProcurementRow {
  id: string;
  docNo: string;
  docType: ProcDocType;
  companyCode: string;
  vendorName: string;
  itemSummary: string;
  amountUsd: number;
  docDate: string;
  status: ProcStatus;
  attachmentCount?: number;
}

const INITIAL_PROC: ProcurementRow[] = [
  { id: 'pr-1', docNo: 'PO-2026-4410', docType: 'PO', companyCode: 'ENT-TEX', vendorName: 'Vardhman Combed Yarns Pvt Ltd.', itemSummary: '50,000 kg 30s Combed Compact Cotton Yarn', amountUsd: 172500, docDate: '2026-04-17', status: 'POSTED' },
  { id: 'pr-2', docNo: 'GRN-2026-3109', docType: 'GRN', companyCode: 'ENT-TEX', vendorName: 'YKK Bangladesh Pte Ltd.', itemSummary: '120,000 pcs Brass Denim Zippers (Lot #92)', amountUsd: 28400, docDate: '2026-04-18', status: 'APPROVED' },
  { id: 'pr-3', docNo: 'RFQ-2026-1982', docType: 'RFQ', companyCode: 'ENT-STL', vendorName: 'Nippon Refractories & Alloys', itemSummary: 'Induction Furnace Refractory Lining Bricks (25 MT)', amountUsd: 64200, docDate: '2026-04-16', status: 'CHECKED' },
  { id: 'pr-4', docNo: 'PR-2026-5521', docType: 'PR', companyCode: 'ENT-LOG', vendorName: 'Bashundhara Diesel & Lubricants', itemSummary: 'Heavy Fleet Hydraulic Oil & Filter Kit Q2', amountUsd: 14800, docDate: '2026-04-18', status: 'DRAFT' },
];

export const ProcurementStudio: React.FC = () => {
  const { activeCompany, currency, fxRateUsdBdt, activeRole, showToast } = useErp();
  const [rows, setRows] = useState<ProcurementRow[]>(INITIAL_PROC);
  const [attachments, setAttachments] = useState<ClientAttachment[]>([]);
  const [viewRow, setViewRow] = useState<ProcurementRow | null>(null);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);

  const [docType, setDocType] = useState<ProcDocType>('PR');
  const [vendorName, setVendorName] = useState('');
  const [itemSummary, setItemSummary] = useState('');
  const [amountUsd, setAmountUsd] = useState(18500);

  const canApprove = ['SUPER_ADMIN', 'GROUP_CFO', 'PLANT_HEAD'].includes(activeRole.code);

  const scopedRows = useMemo(() => {
    const base = activeCompany.isGroup ? rows : rows.filter((r) => r.companyCode === activeCompany.code);
    return base.map((r) => ({
      ...r,
      attachmentCount: attachments.filter((a) => a.recordId === r.docNo).length,
    }));
  }, [rows, activeCompany, attachments]);

  const advanceProc = (row: ProcurementRow) => {
    if (!canApprove) {
      showToast(`RBAC Guard: Role ${activeRole.code} lacks procurement approval authority.`, 'error');
      return;
    }
    const nextMap: Record<ProcStatus, ProcStatus | null> = {
      DRAFT: 'CHECKED',
      CHECKED: 'APPROVED',
      APPROVED: 'POSTED',
      POSTED: null,
    };
    const next = nextMap[row.status];
    if (!next) return;
    setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, status: next } : r)));
    showToast(`${row.docNo} transitioned: ${row.status} -> ${next}`, 'success');
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeRole.code === 'AUDITOR') {
      showToast('RBAC Guard: Auditor role is read-only.', 'error');
      return;
    }
    const docNo = `${docType}-2026-${Math.floor(6000 + Math.random() * 3900)}`;
    const newDoc: ProcurementRow = {
      id: `pr-${Date.now()}`,
      docNo,
      docType,
      companyCode: activeCompany.isGroup ? 'ENT-TEX' : activeCompany.code,
      vendorName: vendorName.trim(),
      itemSummary: itemSummary.trim(),
      amountUsd: Number(amountUsd) || 0,
      docDate: new Date().toISOString().slice(0, 10),
      status: 'DRAFT',
    };
    setRows((prev) => [newDoc, ...prev]);
    if (pendingFiles.length > 0) {
      const created: ClientAttachment[] = pendingFiles.map((f, idx) => ({
        id: `att-${Date.now()}-${idx}`,
        companyId: newDoc.companyCode,
        moduleKey: 'supply-chain-procurement',
        recordId: newDoc.docNo,
        fileName: f.name,
        fileUrl: URL.createObjectURL(f),
        mimeType: f.type || 'application/octet-stream',
        fileSizeBytes: f.size,
        createdAt: newDoc.docDate,
      }));
      setAttachments((prev) => [...created, ...prev]);
      setPendingFiles([]);
    }
    setVendorName('');
    setItemSummary('');
    showToast(`Created ${docNo} in DRAFT status.`, 'success');
  };

  const columns: DataTableColumn<ProcurementRow>[] = [
    {
      key: 'docNo',
      header: 'Document No',
      sortable: true,
      render: (r) => <span className="font-semibold text-[#1d1d1f]">{r.docNo}</span>,
      csvValue: (r) => r.docNo,
      footerTotal: (list) => `Docs (${list.length})`,
    },
    {
      key: 'docType',
      header: 'Stage',
      sortable: true,
      render: (r) => (
        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-[#0071e3]">
          {r.docType}
        </span>
      ),
      csvValue: (r) => r.docType,
    },
    {
      key: 'vendorName',
      header: 'Vendor & Scope',
      render: (r) => (
        <div>
          <div className="text-xs font-semibold text-[#1d1d1f]">{r.vendorName}</div>
          <div className="text-[11px] text-slate-500">
            {r.companyCode} · {r.itemSummary}
          </div>
        </div>
      ),
      csvValue: (r) => `${r.vendorName}: ${r.itemSummary}`,
    },
    {
      key: 'amountUsd',
      header: `Amount (${currency})`,
      align: 'right',
      sortable: true,
      sortValue: (r) => r.amountUsd,
      render: (r) => formatMoney(r.amountUsd, currency, fxRateUsdBdt),
      csvValue: (r) => r.amountUsd.toFixed(2),
      footerTotal: (list) =>
        formatMoney(
          list.reduce((s, x) => s + x.amountUsd, 0),
          currency,
          fxRateUsdBdt
        ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (r) => (
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            r.status === 'POSTED' || r.status === 'APPROVED'
              ? 'bg-emerald-50 text-emerald-700'
              : r.status === 'CHECKED'
                ? 'bg-amber-50 text-amber-700'
                : 'bg-slate-100 text-slate-600'
          }`}
        >
          {r.status}
        </span>
      ),
      csvValue: (r) => r.status,
    },
    {
      key: 'workflow',
      header: 'Maker-Checker',
      align: 'center',
      render: (r) =>
        r.status === 'POSTED' ? (
          <span className="text-xs text-slate-400">Posted</span>
        ) : (
          <button
            type="button"
            onClick={() => advanceProc(r)}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            Advance <ArrowRight className="h-3 w-3" />
          </button>
        ),
      csvValue: (r) => r.status,
    },
  ];

  return (
    <div className="space-y-4">
      <GlassCard showTrafficLights windowTitle="Create Procurement Document (PR / RFQ / PO / GRN)">
        <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Stage</label>
            <select value={docType} onChange={(e) => setDocType(e.target.value as ProcDocType)} className="erp-input">
              <option value="PR">PR — Requisition</option>
              <option value="RFQ">RFQ — Quotation</option>
              <option value="PO">PO — Purchase Order</option>
              <option value="GRN">GRN — Goods Receipt</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Vendor / Supplier</label>
            <input value={vendorName} onChange={(e) => setVendorName(e.target.value)} placeholder="Approved supplier name" className="erp-input" required />
          </div>
          <div className="lg:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-600">Item Summary</label>
            <input value={itemSummary} onChange={(e) => setItemSummary(e.target.value)} placeholder="Material specification & quantity" className="erp-input" required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Total (USD)</label>
            <input
              type="number"
              min={0}
              value={amountUsd}
              onChange={(e) => setAmountUsd(Number(e.target.value) || 0)}
              className="erp-input"
              required
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-5">
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Attach Vendor Quotation / PO / Challan (PDF / Image)
            </label>
            <input
              type="file"
              multiple
              onChange={(e) => setPendingFiles(Array.from(e.target.files || []))}
              className="erp-input"
            />
          </div>
          <div className="flex items-end">
            <button type="submit" className="erp-btn-primary w-full">
              <Plus className="h-4 w-4" />
              Create {docType}
            </button>
          </div>
        </form>
      </GlassCard>

      <GlassCard showTrafficLights windowTitle="Procure-to-Pay Register (PR -> RFQ -> PO -> GRN)">
        <div className="p-5">
          <DataTable
            rows={scopedRows}
            columns={columns}
            exportFilename="enterprise_procurement_p2p"
            typeAccessor={(r) => r.docType}
            statusAccessor={(r) => r.status}
            dateAccessor={(r) => r.docDate}
            searchAccessor={(r) => `${r.docNo} ${r.vendorName} ${r.itemSummary}`}
            onViewClick={(r) => setViewRow(r)}
          />
        </div>
      </GlassCard>

      <RecordViewModal
        open={Boolean(viewRow)}
        title={viewRow ? `Procurement ${viewRow.docType} — ${viewRow.docNo}` : 'Procurement Document'}
        subtitle={viewRow ? `${viewRow.companyCode} · ${viewRow.vendorName} · ${viewRow.docDate}` : ''}
        fields={
          viewRow
            ? [
                { label: 'Document No', value: viewRow.docNo },
                { label: 'Stage / Status', value: `${viewRow.docType} · ${viewRow.status}` },
                { label: 'Vendor', value: viewRow.vendorName },
                { label: 'Entity', value: viewRow.companyCode },
                { label: `Amount (${currency})`, value: formatMoney(viewRow.amountUsd, currency, fxRateUsdBdt) },
                { label: 'Item Scope', value: viewRow.itemSummary },
              ]
            : []
        }
        attachments={viewRow ? attachments.filter((a) => a.recordId === viewRow.docNo) : []}
        onClose={() => setViewRow(null)}
      />
    </div>
  );
};
