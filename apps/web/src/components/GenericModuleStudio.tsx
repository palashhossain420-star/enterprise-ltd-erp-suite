import { Plus, ScanBarcode } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { ClientAttachment } from './AttachmentDrawerModal';
import { DataTable, DataTableColumn } from './DataTable';
import { GlassCard } from './GlassCard';
import { Modal } from './Modal';
import { RecordViewModal } from './RecordViewModal';
import { ErpModuleMeta } from '../store/erpCatalog';
import { useErp } from '../store/ErpContext';
import { formatMoney } from '../utils/currency';
import { useHidBarcodeScanner } from '../utils/hidScanner';

interface StudioRow {
  id: string;
  recordCode: string;
  companyCode: string;
  submodule: string;
  title: string;
  category: string;
  recordDate: string;
  ownerName: string;
  amountUsd: number;
  status: 'DRAFT' | 'CHECKED' | 'APPROVED' | 'POSTED';
  attachmentCount?: number;
}

const HID_ENABLED_MODULES = new Set([
  'inventory-warehouse',
  'security-gate-pass',
  'human-capital-hrm',
]);

export const GenericModuleStudio: React.FC<{
  moduleMeta: ErpModuleMeta;
  submoduleName: string;
}> = ({ moduleMeta, submoduleName }) => {
  const { activeCompany, currency, fxRateUsdBdt, activeRole, showToast } = useErp();

  const [records, setRecords] = useState<StudioRow[]>(() => {
    const prefix = moduleMeta.key.slice(0, 3).toUpperCase();
    return moduleMeta.submodules.slice(0, 4).map((sub, idx) => ({
      id: `${moduleMeta.key}-${idx + 1}`,
      recordCode: `${prefix}-2026-${1000 + moduleMeta.number * 10 + idx}`,
      companyCode: idx % 3 === 0 ? 'ENT-TEX' : idx % 3 === 1 ? 'ENT-STL' : 'ENT-LOG',
      submodule: sub,
      title: `${sub} — April 2026 Operational Register`,
      category: moduleMeta.domain,
      recordDate: `2026-04-${String(18 - idx).padStart(2, '0')}`,
      ownerName: idx % 2 === 0 ? 'Farhana Chowdhury' : 'Mahmudul Hasan',
      amountUsd: Number((14500 + (idx + 1) * 6250).toFixed(2)),
      status: idx === 0 ? 'APPROVED' : idx === 1 ? 'CHECKED' : 'DRAFT',
    }));
  });

  const [attachments, setAttachments] = useState<ClientAttachment[]>([]);
  const [viewRow, setViewRow] = useState<StudioRow | null>(null);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newAmount, setNewAmount] = useState(12500);
  const [lastScannedBarcode, setLastScannedBarcode] = useState<string | null>(null);

  const hidActive = HID_ENABLED_MODULES.has(moduleMeta.key);
  useHidBarcodeScanner(hidActive, (barcode) => {
    setLastScannedBarcode(barcode);
    showToast(`USB HID Barcode Scanned in ${moduleMeta.name}: ${barcode}`, 'success');
  });

  const canWrite = activeRole.code !== 'AUDITOR';
  const canApprove = ['SUPER_ADMIN', 'GROUP_CFO', 'PLANT_HEAD', 'HR_MANAGER'].includes(
    activeRole.code
  );

  const scopedRows = useMemo(() => {
    const base = activeCompany.isGroup
      ? records
      : records.filter((r) => r.companyCode === activeCompany.code);
    return base.map((r) => ({
      ...r,
      attachmentCount: attachments.filter((a) => a.recordId === r.recordCode).length,
    }));
  }, [records, activeCompany, attachments]);

  const handleBulkAction = (action: 'APPROVE' | 'PENDING' | 'DELETE', ids: string[]) => {
    if (!canApprove) {
      showToast(`RBAC Guard: Role ${activeRole.code} lacks bulk ${action} permission.`, 'error');
      return;
    }
    if (action === 'DELETE') {
      setRecords((prev) => prev.filter((r) => !ids.includes(r.id)));
      showToast(`Deleted ${ids.length} record(s).`, 'info');
      return;
    }
    setRecords((prev) =>
      prev.map((r) =>
        ids.includes(r.id) ? { ...r, status: action === 'APPROVE' ? 'APPROVED' : 'DRAFT' } : r
      )
    );
    showToast(`Bulk ${action} updated ${ids.length} record(s).`, 'success');
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWrite) {
      showToast(`RBAC Guard: Role ${activeRole.code} is read-only.`, 'error');
      return;
    }
    const prefix = moduleMeta.key.slice(0, 3).toUpperCase();
    const recordCode = `${prefix}-2026-${Math.floor(2000 + Math.random() * 7999)}`;
    const row: StudioRow = {
      id: `rec-${Date.now()}`,
      recordCode,
      companyCode: activeCompany.isGroup ? 'ENT-TEX' : activeCompany.code,
      submodule: submoduleName,
      title: newTitle.trim(),
      category: moduleMeta.domain,
      recordDate: new Date().toISOString().slice(0, 10),
      ownerName: activeRole.user,
      amountUsd: Number(newAmount || 0),
      status: 'DRAFT',
    };
    setRecords((prev) => [row, ...prev]);
    if (pendingFiles.length > 0) {
      const created: ClientAttachment[] = pendingFiles.map((f, idx) => ({
        id: `att-${Date.now()}-${idx}`,
        companyId: row.companyCode,
        moduleKey: moduleMeta.key,
        recordId: row.recordCode,
        fileName: f.name,
        fileUrl: URL.createObjectURL(f),
        mimeType: f.type || 'application/octet-stream',
        fileSizeBytes: f.size,
        createdAt: row.recordDate,
      }));
      setAttachments((prev) => [...created, ...prev]);
      setPendingFiles([]);
    }
    setNewTitle('');
    setAddModalOpen(false);
    showToast(`Created ${recordCode} in ${submoduleName}.`, 'success');
  };

  const columns: DataTableColumn<StudioRow>[] = [
    {
      key: 'recordCode',
      header: 'Record Code',
      sortable: true,
      render: (r) => <span className="font-semibold text-[#1d1d1f]">{r.recordCode}</span>,
      csvValue: (r) => r.recordCode,
      footerTotal: (rows) => `Total (${rows.length})`,
    },
    {
      key: 'companyCode',
      header: 'Entity',
      sortable: true,
      render: (r) => <span className="text-xs font-semibold text-slate-600">{r.companyCode}</span>,
      csvValue: (r) => r.companyCode,
    },
    {
      key: 'submodule',
      header: 'Sub-Module',
      sortable: true,
      render: (r) => <span className="text-xs font-medium text-[#0071e3]">{r.submodule}</span>,
      csvValue: (r) => r.submodule,
    },
    {
      key: 'title',
      header: 'Description / Title',
      render: (r) => <span className="text-sm text-[#1d1d1f]">{r.title}</span>,
      csvValue: (r) => r.title,
    },
    {
      key: 'recordDate',
      header: 'Date',
      sortable: true,
      render: (r) => <span className="text-xs text-slate-500">{r.recordDate}</span>,
      csvValue: (r) => r.recordDate,
    },
    {
      key: 'amountUsd',
      header: `Value (${currency})`,
      align: 'right',
      sortable: true,
      sortValue: (r) => r.amountUsd,
      render: (r) => formatMoney(r.amountUsd, currency, fxRateUsdBdt),
      csvValue: (r) => r.amountUsd.toFixed(2),
      footerTotal: (rows) =>
        formatMoney(
          rows.reduce((s, x) => s + x.amountUsd, 0),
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
            r.status === 'APPROVED' || r.status === 'POSTED'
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
  ];

  return (
    <div className="space-y-4">
      {hidActive && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-blue-200 bg-blue-50/80 px-4 py-2.5 text-xs font-semibold text-[#0071e3]">
          <span className="inline-flex items-center gap-2">
            <ScanBarcode className="h-4 w-4" />
            USB HID Barcode Scanner Listener Active — Scan any SKU, Gate Pass, or Employee Badge
          </span>
          {lastScannedBarcode && (
            <span className="rounded-lg bg-white px-2.5 py-1 font-mono text-[#1d1d1f]">
              Last Scan: {lastScannedBarcode}
            </span>
          )}
        </div>
      )}

      <GlassCard showTrafficLights windowTitle={`${moduleMeta.name} — ${submoduleName}`}>
        <div className="p-5">
          <DataTable
            rows={scopedRows}
            columns={columns}
            exportFilename={`enterprise_${moduleMeta.key}`}
            typeAccessor={(r) => r.submodule}
            statusAccessor={(r) => r.status}
            dateAccessor={(r) => r.recordDate}
            searchAccessor={(r) => `${r.recordCode} ${r.title} ${r.submodule} ${r.ownerName}`}
            onBulkAction={handleBulkAction}
            onViewClick={(r) => setViewRow(r)}
            toolbarRight={
              <button
                type="button"
                onClick={() => setAddModalOpen(true)}
                className="erp-btn-primary"
              >
                <Plus className="h-4 w-4" />
                Add Record
              </button>
            }
          />
        </div>
      </GlassCard>

      <Modal
        open={addModalOpen}
        title={`New Record — ${submoduleName}`}
        subtitle={`Module #${moduleMeta.number} · ${moduleMeta.name}`}
        onClose={() => setAddModalOpen(false)}
        maxWidthClass="sm:max-w-lg"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Record Title / Summary
            </label>
            <input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder={`Enter ${submoduleName} details...`}
              className="erp-input"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Amount / Value (USD)
            </label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={newAmount}
              onChange={(e) => setNewAmount(Number(e.target.value) || 0)}
              className="erp-input"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Attach Supporting Files (PDF / Image)
            </label>
            <input
              type="file"
              multiple
              onChange={(e) => setPendingFiles(Array.from(e.target.files || []))}
              className="erp-input"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddModalOpen(false)} className="erp-btn-secondary">
              Cancel
            </button>
            <button type="submit" className="erp-btn-primary">
              Save Record
            </button>
          </div>
        </form>
      </Modal>

      <RecordViewModal
        open={Boolean(viewRow)}
        title={viewRow ? `${moduleMeta.name} — ${viewRow.recordCode}` : moduleMeta.name}
        subtitle={viewRow ? `${viewRow.companyCode} · ${viewRow.submodule} · ${viewRow.recordDate}` : ''}
        fields={
          viewRow
            ? [
                { label: 'Record Code', value: viewRow.recordCode },
                { label: 'Entity', value: viewRow.companyCode },
                { label: 'Sub-Module', value: viewRow.submodule },
                { label: 'Status', value: viewRow.status },
                { label: 'Owner', value: viewRow.ownerName },
                { label: `Value (${currency})`, value: formatMoney(viewRow.amountUsd, currency, fxRateUsdBdt) },
                { label: 'Title / Summary', value: viewRow.title },
                { label: 'Record Date', value: viewRow.recordDate },
              ]
            : []
        }
        attachments={viewRow ? attachments.filter((a) => a.recordId === viewRow.recordCode) : []}
        onClose={() => setViewRow(null)}
      />
    </div>
  );
};
