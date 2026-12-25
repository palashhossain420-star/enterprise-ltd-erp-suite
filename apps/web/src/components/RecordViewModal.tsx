import { Eye, FileText, Image as ImageIcon, Paperclip } from 'lucide-react';
import React, { useState } from 'react';
import { ClientAttachment } from './AttachmentDrawerModal';
import { Modal } from './Modal';

export interface RecordDetailField {
  label: string;
  value: React.ReactNode;
}

interface RecordViewModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  fields: RecordDetailField[];
  attachments: ClientAttachment[];
  onClose: () => void;
}

export const RecordViewModal: React.FC<RecordViewModalProps> = ({
  open,
  title,
  subtitle,
  fields,
  attachments,
  onClose,
}) => {
  const [previewItem, setPreviewItem] = useState<ClientAttachment | null>(null);

  return (
    <Modal
      open={open}
      title={title}
      subtitle={subtitle}
      onClose={() => {
        setPreviewItem(null);
        onClose();
      }}
      maxWidthClass="sm:max-w-2xl"
    >
      <div className="space-y-5">
        {/* Structured Record Fields */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {fields.map((f) => (
            <div
              key={f.label}
              className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5"
            >
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                {f.label}
              </div>
              <div className="mt-0.5 text-sm font-semibold text-[#1d1d1f]">{f.value}</div>
            </div>
          ))}
        </div>

        {/* Attached Documents Section */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
              <Paperclip className="h-3.5 w-3.5 text-[#0071e3]" />
              Attached Documents ({attachments.length})
            </span>
          </div>

          {attachments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-white p-5 text-center text-xs text-slate-400">
              No supporting files were attached during entry.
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
                    <div className="flex min-w-0 items-center gap-2.5">
                      {isImg ? (
                        <ImageIcon className="h-4 w-4 shrink-0 text-[#0071e3]" />
                      ) : (
                        <FileText className="h-4 w-4 shrink-0 text-amber-600" />
                      )}
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-[#1d1d1f]">
                          {att.fileName}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {att.mimeType} · {Math.max(1, Math.round(att.fileSizeBytes / 1024))} KB
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPreviewItem(att)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-[#0071e3] hover:bg-blue-50"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Preview
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {previewItem && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Attachment Preview: {previewItem.fileName}</span>
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="text-[#0071e3] hover:underline"
                >
                  Close Preview
                </button>
              </div>
              {previewItem.mimeType.startsWith('image/') && previewItem.fileUrl !== '#' ? (
                <img
                  src={previewItem.fileUrl}
                  alt={previewItem.fileName}
                  className="max-h-72 w-full rounded-xl bg-white object-contain"
                />
              ) : (
                <div className="rounded-xl bg-white p-4 text-xs text-slate-600">
                  Document attached: <strong>{previewItem.fileName}</strong> ({previewItem.mimeType})
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <button type="button" onClick={onClose} className="erp-btn-secondary">
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
};
