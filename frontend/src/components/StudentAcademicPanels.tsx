'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { CalendarPlus, Download, FileUp, Send } from 'lucide-react';
import { apiFetch, apiUploadWithProgress } from '@/lib/api';
import { useToast } from '@/components/ToastProvider';
import { FileDropzone } from '@/components/FileDropzone';

export type SessionChoice = {
  id: string;
  sessionNumber: number;
  title: string;
  practicum: { code: string; name: string };
};

type SubmissionItem = {
  id: string;
  title: string;
  notes?: string;
  fileName: string;
  sha3Hash: string;
  status: 'SUBMITTED' | 'REVIEWED' | 'REVISION';
  version?: number;
  isLate?: boolean;
  score?: number;
  feedback?: string;
  submittedAt: string;
  practicum?: { code: string; name: string } | null;
  session?: { sessionNumber: number; title: string } | null;
};

type LeaveItem = {
  id: string;
  leaveType: 'SICK' | 'PERMISSION' | 'MAKEUP';
  reason: string;
  attachmentFileName?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewNote?: string;
  createdAt: string;
  practicum?: { code: string; name: string } | null;
  session?: { sessionNumber: number; title: string } | null;
};

export function StudentAcademicPanels({ sessions }: { sessions: SessionChoice[] }) {
  const { showToast } = useToast();
  const [submissions, setSubmissions] = useState<SubmissionItem[]>([]);
  const [leaves, setLeaves] = useState<LeaveItem[]>([]);
  const [subSessionId, setSubSessionId] = useState('');
  const [subTitle, setSubTitle] = useState('');
  const [subNotes, setSubNotes] = useState('');
  const [subFile, setSubFile] = useState<File | null>(null);
  const [subBusy, setSubBusy] = useState(false);
  const [subProgress, setSubProgress] = useState(0);

  const [leaveSessionId, setLeaveSessionId] = useState('');
  const [leaveType, setLeaveType] = useState<'SICK' | 'PERMISSION' | 'MAKEUP'>('PERMISSION');
  const [leaveReason, setLeaveReason] = useState('');
  const [leaveFile, setLeaveFile] = useState<File | null>(null);
  const [leaveBusy, setLeaveBusy] = useState(false);
  const [leaveProgress, setLeaveProgress] = useState(0);

  useEffect(() => {
    if (sessions[0]) {
      setSubSessionId((prev) => prev || sessions[0].id);
      setLeaveSessionId((prev) => prev || sessions[0].id);
    }
  }, [sessions]);

  const loadData = useCallback(async () => {
    const [subRes, lvRes] = await Promise.all([
      apiFetch('/submissions'),
      apiFetch('/leave-requests'),
    ]);
    if (subRes.ok) {
      setSubmissions(await subRes.json());
    }
    if (lvRes.ok) {
      setLeaves(await lvRes.json());
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleSubmitReport(e: FormEvent) {
    e.preventDefault();
    if (!subSessionId || !subTitle.trim() || !subFile) {
      showToast('Lengkapi sesi, judul laporan, dan berkas unggahan.', 'error');
      return;
    }
    setSubBusy(true);
    setSubProgress(0);
    try {
      const fd = new FormData();
      fd.append('sessionId', subSessionId);
      fd.append('title', subTitle.trim());
      if (subNotes.trim()) fd.append('notes', subNotes.trim());
      fd.append('file', subFile);
      const res = await apiUploadWithProgress('/submissions', fd, setSubProgress);
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { message?: string } | null;
        throw new Error(body?.message || 'Gagal mengumpulkan laporan.');
      }
      setSubProgress(100);
      setSubTitle('');
      setSubNotes('');
      setSubFile(null);
      showToast('Laporan praktikum berhasil dikumpulkan dan diverifikasi SHA3-256.', 'success');
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengumpulkan laporan.', 'error');
    } finally {
      setSubBusy(false);
      setSubProgress(0);
    }
  }

  async function handleSubmitLeave(e: FormEvent) {
    e.preventDefault();
    if (!leaveSessionId || leaveReason.trim().length < 5) {
      showToast('Pilih sesi dan jelaskan alasan izin minimal 5 karakter.', 'error');
      return;
    }
    setLeaveBusy(true);
    setLeaveProgress(0);
    try {
      const fd = new FormData();
      fd.append('sessionId', leaveSessionId);
      fd.append('leaveType', leaveType);
      fd.append('reason', leaveReason.trim());
      if (leaveFile) fd.append('file', leaveFile);
      const res = await apiUploadWithProgress('/leave-requests', fd, setLeaveProgress);
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { message?: string } | null;
        throw new Error(body?.message || 'Gagal mengirim pengajuan izin.');
      }
      setLeaveProgress(100);
      setLeaveReason('');
      setLeaveFile(null);
      showToast('Pengajuan izin / susulan dikirim ke Asisten Lab & Dosen.', 'success');
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengirim pengajuan izin.', 'error');
    } finally {
      setLeaveBusy(false);
      setLeaveProgress(0);
    }
  }

  if (sessions.length === 0) return null;

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-2">
      {/* Lab Report Submission */}
      <section className="portal-card">
        <div className="portal-card-title">
          <span>Kumpulkan Laporan Praktikum</span>
          <FileUp size={18} aria-hidden="true" />
        </div>
        <form onSubmit={handleSubmitReport} className="portal-form">
          <label>
            Sesi praktikum
            <select value={subSessionId} onChange={(e) => setSubSessionId(e.target.value)}>
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.practicum.code} · Sesi {s.sessionNumber}: {s.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            Judul laporan
            <input
              required
              value={subTitle}
              onChange={(e) => setSubTitle(e.target.value)}
              placeholder="Mis. Laporan Modul 1 — Kelompok 3"
            />
          </label>
          <label>
            Catatan singkat (opsional)
            <input
              value={subNotes}
              onChange={(e) => setSubNotes(e.target.value)}
              placeholder="Tautan demo atau catatan pengerjaan"
            />
          </label>
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-[#08243a]">
              Berkas laporan (PDF / DOCX / ZIP / Gambar)
            </span>
            <FileDropzone
              id="student-report-dropzone"
              accept=".pdf,.docx,.doc,.zip,.txt,.png,.jpg,.jpeg"
              file={subFile}
              onFileChange={setSubFile}
              label="Pilih atau seret berkas laporan"
              hint="PDF, DOCX, ZIP, TXT, PNG, atau JPG · maks 5 MB"
              maxSizeMb={5}
            />
          </div>
          {subBusy && (
            <div className="space-y-1" role="progressbar" aria-valuenow={subProgress} aria-valuemin={0} aria-valuemax={100} aria-label="Progres unggah laporan">
              <div className="flex justify-between text-xs font-semibold text-[#08243a]">
                <span>Mengunggah berkas…</span>
                <span className="mono-num">{subProgress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div className="h-full bg-[#e53b27] transition-all duration-150" style={{ width: `${subProgress}%` }} />
              </div>
            </div>
          )}
          <button
            type="submit"
            disabled={subBusy}
            className="button button-primary w-full justify-center"
          >
            <Send size={14} aria-hidden="true" />
            <span>{subBusy ? `Mengunggah (${subProgress}%)…` : 'Kumpulkan Laporan'}</span>
          </button>
        </form>

        {submissions.length > 0 && (
          <div className="mt-5 divide-y divide-slate-200 border-t border-slate-200 text-xs">
            {submissions.slice(0, 8).map((s) => (
              <div key={s.id} className="flex flex-wrap items-start justify-between gap-2 py-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mono-num font-semibold text-[#e53b27]">
                      {s.practicum?.code} · S{s.session?.sessionNumber}
                    </span>
                    <span className="mono-num rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-bold text-[#08243a]">
                      Revisi v{s.version || 1}
                    </span>
                    {s.isLate && (
                      <span className="rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                        Terlambat
                      </span>
                    )}
                  </div>
                  <strong className="mt-0.5 block truncate text-[#08243a]">{s.title}</strong>
                  <p className="mono-num text-[11px] text-slate-500">
                    {s.fileName} · {new Date(s.submittedAt).toLocaleString('id-ID')} · SHA3{' '}
                    {s.sha3Hash.slice(0, 12)}…
                  </p>
                  <p className="mt-0.5 text-slate-600">
                    Status:{' '}
                    <strong
                      className={
                        s.status === 'REVIEWED'
                          ? 'text-[#1f5c43]'
                          : s.status === 'REVISION'
                            ? 'text-red-700'
                            : 'text-[#08243a]'
                      }
                    >
                      {s.status === 'REVIEWED'
                        ? 'Dinilai'
                        : s.status === 'REVISION'
                          ? 'Perlu Revisi'
                          : 'Terkirim'}
                    </strong>
                    {s.score !== undefined ? ` · Skor ${s.score}` : ''}
                    {s.feedback ? ` · ${s.feedback}` : ''}
                  </p>
                </div>
                <a
                  href={`/api/v1/submissions/${encodeURIComponent(s.id)}/download`}
                  download
                  className="inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded border border-slate-300 bg-[#F8FAFC] px-2.5 font-semibold text-[#08243a] hover:border-[#08243a]"
                >
                  <Download size={12} aria-hidden="true" /> Unduh
                </a>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Leave / Sick / Make-Up Lab Request */}
      <section className="portal-card">
        <div className="portal-card-title">
          <span>Pengajuan Izin, Sakit & Susulan</span>
          <CalendarPlus size={18} aria-hidden="true" />
        </div>
        <form onSubmit={handleSubmitLeave} className="portal-form">
          <label>
            Sesi yang berhalangan
            <select value={leaveSessionId} onChange={(e) => setLeaveSessionId(e.target.value)}>
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.practicum.code} · Sesi {s.sessionNumber}: {s.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            Jenis pengajuan
            <select
              value={leaveType}
              onChange={(e) =>
                setLeaveType(e.target.value as 'SICK' | 'PERMISSION' | 'MAKEUP')
              }
            >
              <option value="SICK">Sakit (Surat Dokter)</option>
              <option value="PERMISSION">Izin Akademik / Mendesak</option>
              <option value="MAKEUP">Permohonan Praktikum Susulan</option>
            </select>
          </label>
          <label>
            Alasan singkat
            <textarea
              required
              rows={3}
              value={leaveReason}
              onChange={(e) => setLeaveReason(e.target.value)}
              placeholder="Jelaskan alasan berhalangan hadir atau jadwal susulan yang diusulkan…"
            />
          </label>
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-[#08243a]">
              Lampiran bukti (opsional)
            </span>
            <FileDropzone
              id="student-leave-dropzone"
              accept=".pdf,.png,.jpg,.jpeg,.docx"
              file={leaveFile}
              onFileChange={setLeaveFile}
              label="Surat dokter atau bukti pendukung"
              hint="PDF, PNG, JPG, atau DOCX · maks 4 MB"
              maxSizeMb={4}
            />
          </div>
          {leaveBusy && leaveFile && (
            <div className="space-y-1" role="progressbar" aria-valuenow={leaveProgress} aria-valuemin={0} aria-valuemax={100} aria-label="Progres unggah lampiran izin">
              <div className="flex justify-between text-xs font-semibold text-[#08243a]">
                <span>Mengunggah lampiran…</span>
                <span className="mono-num">{leaveProgress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div className="h-full bg-[#e53b27] transition-all duration-150" style={{ width: `${leaveProgress}%` }} />
              </div>
            </div>
          )}
          <button
            type="submit"
            disabled={leaveBusy}
            className="button button-primary w-full justify-center"
          >
            <Send size={14} aria-hidden="true" />
            <span>{leaveBusy ? `Mengirim (${leaveProgress}%)…` : 'Kirim Pengajuan'}</span>
          </button>
        </form>

        {leaves.length > 0 && (
          <div className="mt-5 divide-y divide-slate-200 border-t border-slate-200 text-xs">
            {leaves.slice(0, 6).map((lv) => (
              <div key={lv.id} className="py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="mono-num font-semibold text-[#e53b27]">
                    {lv.practicum?.code} · S{lv.session?.sessionNumber} · {lv.leaveType}
                  </span>
                  <strong
                    className={
                      lv.status === 'APPROVED'
                        ? 'text-[#1f5c43]'
                        : lv.status === 'REJECTED'
                          ? 'text-red-700'
                          : 'text-amber-700'
                    }
                  >
                    {lv.status === 'APPROVED'
                      ? 'Disetujui'
                      : lv.status === 'REJECTED'
                        ? 'Ditolak'
                        : 'Menunggu'}
                  </strong>
                </div>
                <p className="mt-0.5 text-slate-600">{lv.reason}</p>
                {lv.reviewNote && (
                  <p className="mt-0.5 text-slate-500">Catatan staf: {lv.reviewNote}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
