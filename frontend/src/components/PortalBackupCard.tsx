'use client';

import { ChangeEvent, useRef, useState } from 'react';
import { Download, RotateCcw, ShieldCheck } from 'lucide-react';
import { apiFetch, readApiError } from '@/lib/api';
import { useToast } from './ToastProvider';
import { ConfirmModal } from './ConfirmModal';

interface BackupPayload {
  schema?: string;
  checksum?: string;
  exportedAt?: string;
  counts?: Record<string, number>;
  data?: Record<string, unknown>;
}

export function PortalBackupCard({ onRestored }: { onRestored: () => void }) {
  const { showToast } = useToast();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [pendingBackup, setPendingBackup] = useState<BackupPayload | null>(null);
  const [pendingName, setPendingName] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [restoring, setRestoring] = useState(false);

  async function handleFileSelect(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as BackupPayload;
      if (!parsed.schema || !['SIPRAM-BACKUP-1.0', 'SIPRAM-BACKUP-1.1'].includes(parsed.schema) || !parsed.data) {
        showToast('File bukan format backup SIPRAM yang valid.', 'error');
        return;
      }
      setPendingBackup(parsed);
      setPendingName(file.name);
      setConfirmOpen(true);
    } catch {
      showToast('Gagal membaca file JSON backup. Pastikan file tidak rusak.', 'error');
    }
  }

  async function confirmRestore() {
    if (!pendingBackup) return;
    setRestoring(true);
    try {
      const res = await apiFetch('/admin/backup', {
        method: 'POST',
        body: JSON.stringify(pendingBackup),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      const result = (await res.json()) as { message?: string };
      showToast(result.message || 'Data backup berhasil dipulihkan.', 'success', 'Restore Selesai');
      setConfirmOpen(false);
      setPendingBackup(null);
      setPendingName('');
      onRestored();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memulihkan backup.', 'error');
    } finally {
      setRestoring(false);
    }
  }

  return (
    <section className="portal-card">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-xl">
          <h2 className="inline-flex items-center gap-2 font-display text-base font-bold text-[#08243a]">
            <ShieldCheck size={18} className="text-[#e53b27]" aria-hidden="true" />
            Backup &amp; Pemulihan Data (JSON + SHA-256)
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Unduh arsip lengkap terproteksi checksum SHA-256 tanpa kata sandi atau kunci privat.
            Saat memulihkan backup, kata sandi dan 2FA pengguna yang sudah ada tetap aman.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="/api/v1/admin/backup"
            download
            className="inline-flex min-h-[42px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#08243a] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#e53b27]"
          >
            <Download size={14} aria-hidden="true" />
            <span>Unduh Backup</span>
          </a>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            onChange={(e) => void handleFileSelect(e)}
            className="hidden"
            aria-label="Pilih file JSON backup untuk dipulihkan"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex min-h-[42px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-[#F8FAFC] px-4 text-xs font-semibold text-[#08243a] transition-colors hover:border-[#08243a]"
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>Pulihkan Backup</span>
          </button>
        </div>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Konfirmasi Pemulihan Data"
        description={
          pendingBackup
            ? `Pulihkan data dari "${pendingName}" (${pendingBackup.schema}${
                pendingBackup.checksum ? ` · SHA-256 ${pendingBackup.checksum.slice(0, 12)}…` : ''
              })? Data operasional aktif akan diganti dengan isi backup ini. Kata sandi & 2FA pengguna tetap dipertahankan.`
            : ''
        }
        confirmLabel="Ya, Pulihkan Sekarang"
        cancelLabel="Batal"
        danger
        busy={restoring}
        onConfirm={() => void confirmRestore()}
        onClose={() => {
          if (!restoring) {
            setConfirmOpen(false);
            setPendingBackup(null);
          }
        }}
      />
    </section>
  );
}
