import { FileText, Image as ImageIcon, Paperclip, Trash2, Upload } from 'lucide-react';
import React, { useState } from 'react';
import { useErp } from '../store/ErpContext';
import { Modal } from './Modal';

export interface ClientAttachment {
  id: string;
  companyId: string;
  moduleKey: string;
  recordId: string;
  fileName: string;
  fileUrl: string;
  mimeType: string;
  fileSizeBytes: number;
  createdAt: string;
}

interface AttachmentDrawerModalProps {
  open: boolean;
  moduleKey: string;
  recordId: string;
  attachments: ClientAttachment[];
  onAddAttachment: (att: ClientAttachment) => void;
  onDeleteAttachment: (id: string) => void;
  onClose: () => void;
}

export const AttachmentDrawerModal: React.FC<AttachmentDrawerModalProps> = ({
  open,
  moduleKey,
  recordId,
  attachments,
  onAddAttachment,
  onDeleteAttachment,
  onClose,
}) => {
  const { activeCompany, showToast } = useErp();
  const [previewItem, setPreviewItem] = useState<ClientAttachment | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    const newAtt: ClientAttachment = {
      id: `att-${Date.now()}`,
      companyId: activeCompany.id,
      moduleKey,
      recordId,
      fileName: file.name,
      fileUrl: objectUrl,
      mimeType: file.type || 'application/octet-stream',
      fileSizeBytes: file.size,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    onAddAttachment(newAtt);
    showToast(`Uploaded ${file.name} to ${recordId}`, 'success');
    e.target.value = '';
  };

  return (
    <Modal
      open={open}
      title={`Attachments — ${recordId}`}
      subtitle={`Central attachments store · Module: ${moduleKey}`}
      onClose={onClose}
      maxWidthClass="sm:max-w-2xl"
    >
      <div className="space-y-4">
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-5 text-center transition hover:border-[#0071e3] hover:bg-blue-50/40">
          <Upload className="h-6 w-6 text-[#0071e3]" />
          <span className="mt-2 text-sm font-semibold text-[#1d1d1f]">
            Click to attach PDF, Image, or Supporting Voucher
          </span>
          <span className="mt-0.5 text-xs text-slate-500">
            Stored with company_id, module_key, record_id &amp; mime_type
          </span>
          <input type="file" onChange={handleFileChange} className="hidden" />
        </label>

        {attachments.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-400">
            <Paperclip className="mx-auto mb-2 h-5 w-5 opacity-50" />
            No files attached to {recordId} yet.
          </div>
        ) : (
          <div className="space-y-2">
            {attachments.map((att) => {
              const isImg = att.mimeType.startsWith('image/');
              return (
                <div
                  key={att.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5"
                >
                  <button
                    type="button"
                    onClick={() => setPreviewItem(att)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    {isImg ? (
                      <ImageIcon className="h-5 w-5 shrink-0 text-[#0071e3]" />
                    ) : (
                      <FileText className="h-5 w-5 shrink-0 text-amber-600" />
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-[#1d1d1f]">
                        {att.fileName}
                      </div>
                      <div className="text-xs text-slate-500">
                        {att.mimeType} · {Math.max(1, Math.round(att.fileSizeBytes / 1024))} KB ·{' '}
                        {att.createdAt}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteAttachment(att.id);
                      if (previewItem?.id === att.id) setPreviewItem(null);
                      showToast(`Removed ${att.fileName}`, 'info');
                    }}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    aria-label="Delete attachment"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {previewItem && (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
            <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-600">
              <span>Preview: {previewItem.fileName}</span>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="text-[#0071e3] hover:underline"
              >
                Close Preview
              </button>
            </div>
            {previewItem.mimeType.startsWith('image/') ? (
              <img
                src={previewItem.fileUrl}
                alt={previewItem.fileName}
                className="max-h-72 w-full rounded-xl object-contain bg-white"
              />
            ) : (
              <div className="rounded-xl bg-white p-4 text-xs text-slate-600">
                Document ready for viewer/download: <strong>{previewItem.fileName}</strong> (
                {previewItem.mimeType})
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};
