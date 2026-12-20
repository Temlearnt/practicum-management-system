'use client';

import React, { useRef, useState } from 'react';
import { FileUp, X } from 'lucide-react';

interface FileDropzoneProps {
  id?: string;
  accept?: string;
  file: File | null;
  onFileChange: (file: File | null) => void;
  label?: string;
  hint?: string;
  maxSizeMb?: number;
}

export function FileDropzone({
  id,
  accept,
  file,
  onFileChange,
  label = 'Pilih atau seret berkas ke sini',
  hint = 'PDF, DOCX, PNG, atau JPG · maks 5 MB',
  maxSizeMb = 5,
}: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);

  function handleSelect(candidate: File | null | undefined) {
    if (!candidate) return;
    if (candidate.size > maxSizeMb * 1024 * 1024) {
      onFileChange(null);
      return;
    }
    onFileChange(candidate);
  }

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleSelect(e.dataTransfer.files?.[0]);
        }}
        className={`flex min-h-[84px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed px-4 py-3 text-left transition-colors ${
          dragging
            ? 'border-[#e53b27] bg-[#e53b27]/5'
            : file
              ? 'border-[#08243a]/40 bg-slate-50'
              : 'border-slate-300 bg-[#F8FAFC] hover:border-[#08243a]/60'
        }`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-[#08243a] shadow-sm ring-1 ring-slate-200">
            <FileUp size={18} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#08243a]">
              {file ? file.name : label}
            </p>
            <p className="text-xs text-slate-500">
              {file ? `${(file.size / 1024).toFixed(1)} KB · Klik untuk mengganti` : hint}
            </p>
          </div>
        </div>
        {file && (
          <button
            type="button"
            aria-label="Hapus berkas"
            onClick={(e) => {
              e.stopPropagation();
              onFileChange(null);
              if (inputRef.current) inputRef.current.value = '';
            }}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:border-red-200 hover:text-[#e53b27]"
          >
            <X size={14} />
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(e) => handleSelect(e.target.files?.[0])}
      />
    </div>
  );
}
