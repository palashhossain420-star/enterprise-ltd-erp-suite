import { Plus, Printer } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { ClientAttachment } from '../../components/AttachmentDrawerModal';
import { DataTable, DataTableColumn } from '../../components/DataTable';
import { GlassCard } from '../../components/GlassCard';
import { RecordViewModal } from '../../components/RecordViewModal';
import { useErp } from '../../store/ErpContext';
import { formatBdt } from '../../utils/currency';

type MushakFormType = 'MUSHAK_6_3' | 'MUSHAK_6_6_VDS' | 'MUSHAK_9_1_VAT' | 'TDS_AIT_CHALLAN' | 'CORPORATE_TAX';

interface MushakRow {
  id: string;
  challanNo: string;
  formType: MushakFormType;
  taxPeriod: string;
  companyCode: string;
  counterparty: string;
  counterpartyBin: string;
  taxableBdt: number;
  vatRatePct: number;
  vatTaxBdt: number;
  filingDate: string;
  status: 'DRAFT' | 'CHECKED' | 'APPROVED' | 'POSTED';
  attachmentCount?: number;
}

const INITIAL_MUSHAK: MushakRow[] = [
  { id: 'm1', challanNo: 'M63-2026-04101', formType: 'MUSHAK_6_3', taxPeriod: '2026-04', companyCode: 'ENT-TEX', counterparty: 'Bengal Packaging Accessories Ltd.', counterpartyBin: '001884210-0102', taxableBdt: 4500000, vatRatePct: 15, vatTaxBdt: 675000, filingDate: '2026-04-15', status: 'POSTED' },
  { id: 'm2', challanNo: 'M66-2026-04088', formType: 'MUSHAK_6_6_VDS', taxPeriod: '2026-04', companyCode: 'ENT-TEX', counterparty: 'Dhaka Industrial Logistics Co.', counterpartyBin: '001772901-0301', taxableBdt: 1200000, vatRatePct: 10, vatTaxBdt: 120000, filingDate: '2026-04-14', status: 'APPROVED' },
  { id: 'm3', challanNo: 'M91-2026-04002', formType: 'MUSHAK_9_1_VAT', taxPeriod: '2026-04', companyCode: 'ENT-STL', counterparty: 'NBR Large Taxpayers Unit (LTU)', counterpartyBin: '000000000-0001', taxableBdt: 18200000, vatRatePct: 15, vatTaxBdt: 2730000, filingDate: '2026-04-14', status: 'APPROVED' },
  { id: 'm4', challanNo: 'TDS-2026-04119', formType: 'TDS_AIT_CHALLAN', taxPeriod: '2026-04', companyCode: 'ENT-LOG', counterparty: 'Bangladesh Bank Treasury A-Challan', counterpartyBin: '000000000-0002', taxableBdt: 3400000, vatRatePct: 5, vatTaxBdt: 170000, filingDate: '2026-04-12', status: 'CHECKED' },
];

export const NbrMushakStudio: React.FC = () => {
  const { activeCompany, activeRole, showToast } = useErp();
  const [rows, setRows] = useState<MushakRow[]>(INITIAL_MUSHAK);
  const [attachments, setAttachments] = useState<ClientAttachment[]>([]);
  const [viewRow, setViewRow] = useState<MushakRow | null>(null);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);

  // Live Mushak Calculator Form
  const [formType, setFormType] = useState<MushakFormType>('MUSHAK_6_3');
  const [counterparty, setCounterparty] = useState('');
  const [counterpartyBin, setCounterpartyBin] = useState('001994120-0101');
  const [taxableBdt, setTaxableBdt] = useState(1000000);
  const [vatRatePct, setVatRatePct] = useState(15);

  const computedVatBdt = Math.round(((taxableBdt * vatRatePct) / 100) * 100) / 100;

  const scopedRows = useMemo(() => {
    const base = activeCompany.isGroup ? rows : rows.filter((r) => r.companyCode === activeCompany.code);
    return base.map((r) => ({
      ...r,
      attachmentCount: attachments.filter((a) => a.recordId === r.challanNo).length,
    }));
  }, [rows, activeCompany, attachments]);

  const handleIssueMushak = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeRole.code === 'AUDITOR') {
      showToast('RBAC Guard: Auditor role is read-only.', 'error');
      return;
    }
    const prefix = formType === 'MUSHAK_6_3' ? 'M63' : formType === 'MUSHAK_6_6_VDS' ? 'M66' : formType === 'MUSHAK_9_1_VAT' ? 'M91' : 'TDS';
    const challanNo = `${prefix}-2026-${Math.floor(41200 + Math.random() * 8000)}`;
    const newRow: MushakRow = {
      id: `m-${Date.now()}`,
      challanNo,
      formType,
      taxPeriod: new Date().toISOString().slice(0, 7),
      companyCode: activeCompany.isGroup ? 'ENT-TEX' : activeCompany.code,
      counterparty: counterparty.trim() || 'NBR Registered Supplier',
      counterpartyBin,
      taxableBdt,
      vatRatePct,
      vatTaxBdt: computedVatBdt,
      filingDate: new Date().toISOString().slice(0, 10),
      status: 'DRAFT',
    };
    setRows((prev) => [newRow, ...prev]);
    if (pendingFiles.length > 0) {
      const created: ClientAttachment[] = pendingFiles.map((f, idx) => ({
        id: `att-${Date.now()}-${idx}`,
        companyId: newRow.companyCode,
        moduleKey: 'taxation-mushak-nbr',
        recordId: newRow.challanNo,
        fileName: f.name,
        fileUrl: URL.createObjectURL(f),
        mimeType: f.type || 'application/octet-stream',
        fileSizeBytes: f.size,
        createdAt: newRow.filingDate,
      }));
      setAttachments((prev) => [...created, ...prev]);
      setPendingFiles([]);
    }
    setCounterparty('');
    showToast(`Issued NBR ${challanNo} (${formatBdt(computedVatBdt)} VAT/Tax)`, 'success');
  };

  const columns: DataTableColumn<MushakRow>[] = [
    {
      key: 'challanNo',
      header: 'Challan / Form No',
      sortable: true,
      render: (r) => <span className="font-semibold text-[#1d1d1f]">{r.challanNo}</span>,
      csvValue: (r) => r.challanNo,
      footerTotal: (list) => `Totals (${list.length})`,
    },
    {
      key: 'formType',
      header: 'NBR Form',
      sortable: true,
      render: (r) => (
        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-[#0071e3]">
          {r.formType.replace(/_/g, ' ')}
        </span>
      ),
      csvValue: (r) => r.formType,
    },
    {
      key: 'counterparty',
      header: 'Counterparty & BIN',
      render: (r) => (
        <div>
          <div className="text-xs font-semibold text-[#1d1d1f]">{r.counterparty}</div>
          <div className="text-[11px] text-slate-500">BIN: {r.counterpartyBin} · {r.companyCode}</div>
        </div>
      ),
      csvValue: (r) => `${r.counterparty} (${r.counterpartyBin})`,
    },
    {
      key: 'taxableBdt',
      header: 'Taxable Value (BDT)',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.taxableBdt,
      render: (r) => formatBdt(r.taxableBdt),
      csvValue: (r) => r.taxableBdt.toFixed(2),
      footerTotal: (list) => formatBdt(list.reduce((s, x) => s + x.taxableBdt, 0)),
    },
    {
      key: 'vatTaxBdt',
      header: 'VAT / VDS / TDS (BDT)',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.vatTaxBdt,
      render: (r) => (
        <div>
          <div className="font-semibold text-[#1d1d1f]">{formatBdt(r.vatTaxBdt)}</div>
          <div className="text-[10px] text-slate-500">@ {r.vatRatePct}%</div>
        </div>
      ),
      csvValue: (r) => r.vatTaxBdt.toFixed(2),
      footerTotal: (list) => formatBdt(list.reduce((s, x) => s + x.vatTaxBdt, 0)),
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
              : 'bg-amber-50 text-amber-700'
          }`}
        >
          {r.status}
        </span>
      ),
      csvValue: (r) => r.status,
    },
  ];

  return (
    <div className="space-y-5">
      <GlassCard
        showTrafficLights
        windowTitle="Bangladesh NBR Taxation & Mushak Calculator (6.3 / 6.6 VDS / 9.1 / TDS)"
        headerRight={
          <button type="button" onClick={() => window.print()} className="erp-btn-secondary py-1.5 text-xs">
            <Printer className="h-3.5 w-3.5" />
            Print Mushak A4
          </button>
        }
      >
        <form onSubmit={handleIssueMushak} className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">NBR Form Type</label>
            <select
              value={formType}
              onChange={(e) => setFormType(e.target.value as MushakFormType)}
              className="erp-input"
            >
              <option value="MUSHAK_6_3">Mushak 6.3 (VAT Invoice)</option>
              <option value="MUSHAK_6_6_VDS">Mushak 6.6 (VDS Cert.)</option>
              <option value="MUSHAK_9_1_VAT">Mushak 9.1 (VAT Return)</option>
              <option value="TDS_AIT_CHALLAN">TDS / AIT A-Challan</option>
              <option value="CORPORATE_TAX">Corporate Tax Return</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Counterparty Name</label>
            <input
              value={counterparty}
              onChange={(e) => setCounterparty(e.target.value)}
              placeholder="Supplier or NBR LTU"
              className="erp-input"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">13-Digit BIN</label>
            <input
              value={counterpartyBin}
              onChange={(e) => setCounterpartyBin(e.target.value)}
              className="erp-input"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Taxable Base (BDT)</label>
            <input
              type="number"
              min={0}
              value={taxableBdt}
              onChange={(e) => setTaxableBdt(Number(e.target.value) || 0)}
              className="erp-input"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">VAT / Tax Rate (%)</label>
            <select
              value={vatRatePct}
              onChange={(e) => setVatRatePct(Number(e.target.value) || 0)}
              className="erp-input"
            >
              <option value={15}>15% (Standard VAT)</option>
              <option value={10}>10% (Truncated / VDS)</option>
              <option value={7.5}>7.5% (Service VAT)</option>
              <option value={5}>5% (Reduced / TDS)</option>
              <option value={0}>0% (Export Zero-Rated)</option>
            </select>
          </div>
          <div className="sm:col-span-2 lg:col-span-5">
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Attach Challan / Mushak PDF or Scan
            </label>
            <input
              type="file"
              multiple
              onChange={(e) => setPendingFiles(Array.from(e.target.files || []))}
              className="erp-input"
            />
          </div>
          <div className="flex flex-col justify-end">
            <div className="mb-1 text-[11px] font-bold text-[#0071e3]">
              Computed: {formatBdt(computedVatBdt)}
            </div>
            <button type="submit" className="erp-btn-primary w-full">
              <Plus className="h-4 w-4" />
              Issue Challan
            </button>
          </div>
        </form>
      </GlassCard>

      <GlassCard showTrafficLights windowTitle="NBR Statutory Mushak & Tax Filing Register">
        <div className="p-5">
          <DataTable
            rows={scopedRows}
            columns={columns}
            exportFilename="enterprise_nbr_mushak_register"
            typeAccessor={(r) => r.formType}
            statusAccessor={(r) => r.status}
            dateAccessor={(r) => r.filingDate}
            searchAccessor={(r) => `${r.challanNo} ${r.counterparty} ${r.counterpartyBin}`}
            onViewClick={(r) => setViewRow(r)}
          />
        </div>
      </GlassCard>

      <RecordViewModal
        open={Boolean(viewRow)}
        title={viewRow ? `NBR Challan — ${viewRow.challanNo}` : 'NBR Challan'}
        subtitle={viewRow ? `${viewRow.companyCode} · ${viewRow.formType.replace(/_/g, ' ')} · ${viewRow.filingDate}` : ''}
        fields={
          viewRow
            ? [
                { label: 'Challan No', value: viewRow.challanNo },
                { label: 'NBR Form', value: viewRow.formType.replace(/_/g, ' ') },
                { label: 'Counterparty', value: viewRow.counterparty },
                { label: '13-Digit BIN', value: viewRow.counterpartyBin },
                { label: 'Taxable Base (BDT)', value: formatBdt(viewRow.taxableBdt) },
                { label: `VAT / Tax (${viewRow.vatRatePct}%)`, value: formatBdt(viewRow.vatTaxBdt) },
              ]
            : []
        }
        attachments={viewRow ? attachments.filter((a) => a.recordId === viewRow.challanNo) : []}
        onClose={() => setViewRow(null)}
      />
    </div>
  );
};
