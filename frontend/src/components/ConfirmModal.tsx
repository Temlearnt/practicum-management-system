'use client';

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useFocusTrap } from '@/lib/useFocusTrap';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  requireReason?: boolean;
  reasonLabel?: string;
  reasonPlaceholder?: string;
  busy?: boolean;
  onConfirm: (reason: string) => void;
  onClose: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Konfirmasi',
  cancelLabel = 'Batal',
  danger = false,
  requireReason = false,
  reasonLabel = 'Alasan / catatan',
  reasonPlaceholder = 'Tuliskan alasan singkat...',
  busy = false,
  onConfirm,
  onClose,
}: ConfirmModalProps) {
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (open) setReason('');
  }, [open]);

  const dialogRef = useFocusTrap<HTMLDivElement>(open, onClose);

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3
              id="confirm-modal-title"
              className="font-display text-lg font-bold text-[#08243a]"
            >
              {title}
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">{description}</p>
          </div>
          <button
            type="button"
            aria-label="Tutup dialog"
            onClick={onClose}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:text-[#08243a]"
          >
            <X size={16} />
          </button>
        </div>

        {requireReason && (
          <div className="mt-4">
            <label
              htmlFor="confirm-modal-reason"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              {reasonLabel}
            </label>
            <textarea
              id="confirm-modal-reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={reasonPlaceholder}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#08243a] focus:border-[#08243a] focus:outline-none"
            />
          </div>
        )}

        <div className="mt-6 flex flex-wrap justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-[#08243a] transition-colors hover:bg-slate-50 disabled:opacity-60"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => onConfirm(reason.trim())}
            disabled={busy || (requireReason && reason.trim().length < 3)}
            className={`inline-flex min-h-[40px] items-center justify-center rounded-lg px-4 text-sm font-semibold text-white transition-colors disabled:opacity-50 ${
              danger
                ? 'bg-[#e53b27] hover:bg-[#c82e1c]'
                : 'bg-[#08243a] hover:bg-[#103857]'
            }`}
          >
            {busy ? 'Memproses...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
