import { X } from 'lucide-react';
import React, { useEffect } from 'react';
import { useErp } from '../store/ErpContext';

interface ModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  title,
  subtitle,
  onClose,
  children,
  maxWidthClass = 'sm:max-w-2xl',
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-end justify-center bg-slate-900/35 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      {/* Bottom-sheet on mobile (360px-414px), centered macOS window on desktop */}
      <div
        className={`w-full ${maxWidthClass} max-h-[90vh] overflow-y-auto rounded-t-3xl border border-white/80 bg-white/95 shadow-2xl backdrop-blur-2xl sm:rounded-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200/75 bg-white/90 px-5 py-3.5 backdrop-blur-xl">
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
              <h2 className="truncate text-base font-semibold text-[#1d1d1f]">{title}</h2>
              {subtitle && <p className="truncate text-xs text-slate-500">{subtitle}</p>}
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
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmModalHost: React.FC = () => {
  const { confirmState, closeConfirm } = useErp();
  if (!confirmState?.open) return null;

  return (
    <Modal
      open={confirmState.open}
      title={confirmState.title}
      onClose={closeConfirm}
      maxWidthClass="sm:max-w-md"
    >
      <p className="text-sm leading-relaxed text-slate-600">{confirmState.message}</p>
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={closeConfirm} className="erp-btn-secondary">
          Cancel
        </button>
        <button
          type="button"
          onClick={() => {
            confirmState.onConfirm();
            closeConfirm();
          }}
          className={
            confirmState.danger
              ? 'inline-flex items-center justify-center rounded-xl bg-rose-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-rose-700'
              : 'erp-btn-primary'
          }
        >
          {confirmState.confirmLabel}
        </button>
      </div>
    </Modal>
  );
};
