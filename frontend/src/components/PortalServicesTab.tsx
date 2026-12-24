'use client';

import { useCallback, useEffect, useState } from 'react';
import { CalendarClock, Download, Eye, FileCheck2, HelpCircle, X } from 'lucide-react';
import { apiFetch, readApiError } from '@/lib/api';
import { useToast } from '@/components/ToastProvider';
import { useFocusTrap } from '@/lib/useFocusTrap';

type SubmissionRow = {
  id: string;
  title: string;
  fileName: string;
  mimeType?: string;
  sha3Hash: string;
  status: 'SUBMITTED' | 'REVIEWED' | 'REVISION';
  version?: number;
  isLate?: boolean;
  rubric?: { format: number; analysis: number; conclusion: number };
  score?: number;
  feedback?: string;
  submittedAt: string;
  student?: { name: string; nim?: string } | null;
  practicum?: { code: string; name: string } | null;
  session?: { sessionNumber: number; title: string } | null;
};

type LeaveRow = {
  id: string;
  leaveType: 'SICK' | 'PERMISSION' | 'MAKEUP';
  reason: string;
  attachmentFileName?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewNote?: string;
  createdAt: string;
  student?: { name: string; nim?: string } | null;
  practicum?: { code: string; name: string } | null;
  session?: { sessionNumber: number; title: string } | null;
};

type AppealRow = {
  id: string;
  category: string;
  subject: string;
  message: string;
  status: 'OPEN' | 'IN_REVIEW' | 'RESOLVED';
  response?: string;
  createdAt: string;
  student?: { name: string; nim?: string; email?: string } | null;
  practicum?: { code: string; name: string } | null;
};

export function PortalServicesTab({
  userRole,
  onChanged,
}: {
  userRole: string;
  onChanged?: () => void;
}) {
  const { showToast } = useToast();
  const [submissions, setSubmissions] = useState<SubmissionRow[]>([]);
  const [leaves, setLeaves] = useState<LeaveRow[]>([]);
  const [appeals, setAppeals] = useState<AppealRow[]>([]);
  const [scoreMap, setScoreMap] = useState<Record<string, string>>({});
  const [rubricMap, setRubricMap] = useState<
    Record<string, { format: string; analysis: string; conclusion: string }>
  >({});
  const [feedbackMap, setFeedbackMap] = useState<Record<string, string>>({});
  const [leaveNoteMap, setLeaveNoteMap] = useState<Record<string, string>>({});
  const [replyMap, setReplyMap] = useState<Record<string, string>>({});
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [previewSub, setPreviewSub] = useState<SubmissionRow | null>(null);
  const closePreview = useCallback(() => setPreviewSub(null), []);
  const previewDialogRef = useFocusTrap<HTMLDivElement>(Boolean(previewSub), closePreview);

  const canReplyAppeals = ['DOSEN', 'KEPALA_LAB', 'DEKANAT'].includes(userRole);

  const loadAll = useCallback(async () => {
    const [subRes, lvRes, appRes] = await Promise.all([
      apiFetch('/submissions'),
      apiFetch('/leave-requests'),
      apiFetch('/appeals'),
    ]);
    if (subRes.ok) setSubmissions(await subRes.json());
    if (lvRes.ok) setLeaves(await lvRes.json());
    if (appRes.ok) setAppeals(await appRes.json());
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function reviewSubmission(id: string, status: 'REVIEWED' | 'REVISION') {
    setBusyKey(`sub-${id}`);
    try {
      const scoreRaw = scoreMap[id];
      const rub = rubricMap[id];
      const hasRubric =
        rub && rub.format !== '' && rub.analysis !== '' && rub.conclusion !== '';
      const res = await apiFetch(`/submissions/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          score: !hasRubric && scoreRaw !== undefined && scoreRaw !== '' ? Number(scoreRaw) : undefined,
          rubric: hasRubric
            ? {
                format: Number(rub.format),
                analysis: Number(rub.analysis),
                conclusion: Number(rub.conclusion),
              }
            : undefined,
          feedback: feedbackMap[id]?.trim() || undefined,
        }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      showToast(
        status === 'REVIEWED' ? 'Laporan berhasil dinilai.' : 'Permintaan revisi dikirim ke mahasiswa.',
        'success',
      );
      await loadAll();
      onChanged?.();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengevaluasi laporan.', 'error');
    } finally {
      setBusyKey(null);
    }
  }

  async function decideLeave(id: string, status: 'APPROVED' | 'REJECTED') {
    setBusyKey(`lv-${id}`);
    try {
      const res = await apiFetch(`/leave-requests/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          reviewNote: leaveNoteMap[id]?.trim() || undefined,
        }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      showToast(
        status === 'APPROVED' ? 'Pengajuan izin disetujui.' : 'Pengajuan izin ditolak.',
        'info',
      );
      await loadAll();
      onChanged?.();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memproses izin.', 'error');
    } finally {
      setBusyKey(null);
    }
  }

  async function respondAppeal(id: string, status: 'IN_REVIEW' | 'RESOLVED') {
    const reply = (replyMap[id] || '').trim();
    if (reply.length < 3) {
      showToast('Tuliskan tanggapan minimal 3 karakter.', 'error');
      return;
    }
    setBusyKey(`tkt-${id}`);
    try {
      const res = await apiFetch(`/appeals/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, response: reply }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      setReplyMap((prev) => ({ ...prev, [id]: '' }));
      showToast('Tanggapan tiket berhasil dikirim.', 'success');
      await loadAll();
      onChanged?.();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menanggapi tiket.', 'error');
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Submissions Review */}
      <section className="portal-card">
        <div className="portal-card-title">
          <span>Laporan Praktikum Masuk ({submissions.length})</span>
          <FileCheck2 size={18} aria-hidden="true" />
        </div>
        {submissions.length === 0 ? (
          <p className="mt-4 py-6 text-center text-xs text-slate-500">
            Belum ada laporan praktikum yang dikumpulkan mahasiswa.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-slate-200 border-t border-slate-200 text-xs">
            {submissions.map((s) => (
              <div key={s.id} className="space-y-2.5 py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="mono-num font-bold text-[#e53b27]">
                        {s.practicum?.code} · Sesi {s.session?.sessionNumber} · {s.status}
                      </span>
                      {(s.version ?? 1) > 1 && (
                        <span className="mono-num font-semibold text-[#08243a]">v{s.version}</span>
                      )}
                      {s.isLate && (
                        <span className="font-bold text-red-700">· Terlambat</span>
                      )}
                    </div>
                    <h3 className="font-display text-sm font-bold text-[#08243a]">
                      {s.title} — {s.student?.name}{' '}
                      <span className="mono-num font-normal text-slate-500">
                        ({s.student?.nim || '-'})
                      </span>
                    </h3>
                    <p className="mono-num text-[11px] text-slate-500">
                      {s.fileName} · SHA3 {s.sha3Hash.slice(0, 14)}…
                      {s.score !== undefined ? ` · Skor: ${s.score}` : ''}
                      {s.rubric
                        ? ` (F:${s.rubric.format} A:${s.rubric.analysis} K:${s.rubric.conclusion})`
                        : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {(s.mimeType === 'application/pdf' || s.mimeType?.startsWith('image/')) && (
                      <button
                        type="button"
                        onClick={() => setPreviewSub(s)}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 font-semibold text-[#08243a] hover:border-[#08243a]"
                      >
                        <Eye size={13} aria-hidden="true" /> Pratinjau
                      </button>
                    )}
                    <a
                      href={`/api/v1/submissions/${encodeURIComponent(s.id)}/download`}
                      download
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 font-semibold text-[#08243a] hover:border-[#08243a]"
                    >
                      <Download size={13} aria-hidden="true" /> Unduh
                    </a>
                  </div>
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  {(['format', 'analysis', 'conclusion'] as const).map((key) => {
                    const label =
                      key === 'format'
                        ? 'Format (20%)'
                        : key === 'analysis'
                          ? 'Analisis (50%)'
                          : 'Kesimpulan (30%)';
                    const current = rubricMap[s.id] || {
                      format: s.rubric ? String(s.rubric.format) : '',
                      analysis: s.rubric ? String(s.rubric.analysis) : '',
                      conclusion: s.rubric ? String(s.rubric.conclusion) : '',
                    };
                    return (
                      <label key={key} className="text-[11px] font-semibold text-slate-600">
                        {label}
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={current[key]}
                          onChange={(e) =>
                            setRubricMap((prev) => ({
                              ...prev,
                              [s.id]: { ...current, [key]: e.target.value },
                            }))
                          }
                          placeholder="0–100"
                          className="mono-num mt-1 h-8 w-full rounded-md border border-slate-300 bg-white px-2 text-xs text-[#08243a]"
                        />
                      </label>
                    );
                  })}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={scoreMap[s.id] ?? (s.score !== undefined ? String(s.score) : '')}
                    onChange={(e) => setScoreMap({ ...scoreMap, [s.id]: e.target.value })}
                    placeholder="Atau skor manual"
                    className="mono-num h-9 w-32 rounded-md border border-slate-300 bg-white px-2.5 text-xs"
                  />
                  <input
                    value={feedbackMap[s.id] ?? s.feedback ?? ''}
                    onChange={(e) => setFeedbackMap({ ...feedbackMap, [s.id]: e.target.value })}
                    placeholder="Catatan evaluasi / arahan revisi…"
                    className="h-9 min-w-[200px] flex-1 rounded-md border border-slate-300 bg-white px-2.5 text-xs"
                  />
                  <button
                    type="button"
                    disabled={busyKey === `sub-${s.id}`}
                    onClick={() => void reviewSubmission(s.id, 'REVIEWED')}
                    className="min-h-[36px] rounded-md bg-[#1f5c43] px-3 font-semibold text-white hover:opacity-90"
                  >
                    Setujui & Nilai
                  </button>
                  <button
                    type="button"
                    disabled={busyKey === `sub-${s.id}`}
                    onClick={() => void reviewSubmission(s.id, 'REVISION')}
                    className="min-h-[36px] rounded-md border border-red-200 bg-red-50 px-3 font-semibold text-red-700 hover:bg-red-100"
                  >
                    Minta Revisi
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {previewSub && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Pratinjau ${previewSub.fileName}`}
          className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          onClick={() => setPreviewSub(null)}
        >
          <div
            ref={previewDialogRef}
            tabIndex={-1}
            className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
              <div className="min-w-0">
                <h2 className="truncate font-display text-sm font-bold text-[#08243a]">
                  {previewSub.title} — {previewSub.fileName}
                </h2>
                <p className="mono-num text-[11px] text-slate-500">
                  SHA3-256: {previewSub.sha3Hash}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewSub(null)}
                aria-label="Tutup pratinjau"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-auto bg-slate-100 p-4">
              {previewSub.mimeType?.startsWith('image/') ? (
                <img
                  src={`/api/v1/submissions/${encodeURIComponent(previewSub.id)}/download?inline=1`}
                  alt={previewSub.fileName}
                  className="mx-auto max-h-[72vh] rounded-lg border border-slate-200 bg-white object-contain"
                />
              ) : (
                <iframe
                  title={`Pratinjau PDF ${previewSub.fileName}`}
                  src={`/api/v1/submissions/${encodeURIComponent(previewSub.id)}/download?inline=1`}
                  className="h-[72vh] w-full rounded-lg border border-slate-200 bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Leave Requests */}
      <section className="portal-card">
        <div className="portal-card-title">
          <span>Pengajuan Izin, Sakit & Susulan ({leaves.length})</span>
          <CalendarClock size={18} aria-hidden="true" />
        </div>
        {leaves.length === 0 ? (
          <p className="mt-4 py-6 text-center text-xs text-slate-500">
            Tidak ada pengajuan izin atau praktikum susulan saat ini.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-slate-200 border-t border-slate-200 text-xs">
            {leaves.map((lv) => (
              <div key={lv.id} className="space-y-2.5 py-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="mono-num font-bold text-[#e53b27]">
                      {lv.practicum?.code} · Sesi {lv.session?.sessionNumber} · {lv.leaveType}
                    </span>
                    <strong className="ml-2 text-[#08243a]">
                      {lv.student?.name} ({lv.student?.nim || '-'})
                    </strong>
                    <p className="mt-0.5 text-slate-600">{lv.reason}</p>
                    {lv.reviewNote && (
                      <p className="mt-0.5 text-slate-500">Catatan: {lv.reviewNote}</p>
                    )}
                  </div>
                  <strong
                    className={
                      lv.status === 'APPROVED'
                        ? 'text-[#1f5c43]'
                        : lv.status === 'REJECTED'
                          ? 'text-red-700'
                          : 'text-amber-700'
                    }
                  >
                    {lv.status}
                  </strong>
                </div>
                {lv.status === 'PENDING' && (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      value={leaveNoteMap[lv.id] || ''}
                      onChange={(e) => setLeaveNoteMap({ ...leaveNoteMap, [lv.id]: e.target.value })}
                      placeholder="Catatan persetujuan / jadwal susulan…"
                      className="h-9 min-w-[200px] flex-1 rounded-md border border-slate-300 bg-white px-2.5 text-xs"
                    />
                    <button
                      type="button"
                      disabled={busyKey === `lv-${lv.id}`}
                      onClick={() => void decideLeave(lv.id, 'APPROVED')}
                      className="min-h-[36px] rounded-md bg-[#1f5c43] px-3 font-semibold text-white"
                    >
                      Setujui
                    </button>
                    <button
                      type="button"
                      disabled={busyKey === `lv-${lv.id}`}
                      onClick={() => void decideLeave(lv.id, 'REJECTED')}
                      className="min-h-[36px] rounded-md border border-red-200 bg-red-50 px-3 font-semibold text-red-700"
                    >
                      Tolak
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Grade Appeals & Helpdesk Tickets */}
      <section className="portal-card">
        <div className="portal-card-title">
          <span>Banding Nilai & Tiket Bantuan ({appeals.length})</span>
          <HelpCircle size={18} aria-hidden="true" />
        </div>
        {appeals.length === 0 ? (
          <p className="mt-4 py-6 text-center text-xs text-slate-500">
            Belum ada tiket banding nilai atau bantuan mahasiswa.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-slate-200 border-t border-slate-200 text-xs">
            {appeals.map((t) => (
              <div key={t.id} className="space-y-2.5 py-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="mono-num font-bold text-[#e53b27]">
                      {t.category}
                      {t.practicum ? ` · ${t.practicum.code}` : ''}
                    </span>
                    <h3 className="font-display text-sm font-bold text-[#08243a]">
                      {t.subject} — {t.student?.name}
                    </h3>
                    <p className="text-slate-600">{t.message}</p>
                    {t.response && (
                      <p className="mt-1 rounded bg-[#F8FAFC] px-2.5 py-1.5 text-slate-700">
                        <strong>Tanggapan:</strong> {t.response}
                      </p>
                    )}
                  </div>
                  <strong
                    className={
                      t.status === 'RESOLVED'
                        ? 'text-[#1f5c43]'
                        : t.status === 'IN_REVIEW'
                          ? 'text-amber-700'
                          : 'text-[#e53b27]'
                    }
                  >
                    {t.status}
                  </strong>
                </div>
                {canReplyAppeals && t.status !== 'RESOLVED' && (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      value={replyMap[t.id] || ''}
                      onChange={(e) => setReplyMap({ ...replyMap, [t.id]: e.target.value })}
                      placeholder="Tuliskan tanggapan resmi…"
                      className="h-9 min-w-[200px] flex-1 rounded-md border border-slate-300 bg-white px-2.5 text-xs"
                    />
                    <button
                      type="button"
                      disabled={busyKey === `tkt-${t.id}`}
                      onClick={() => void respondAppeal(t.id, 'IN_REVIEW')}
                      className="min-h-[36px] rounded-md border border-slate-300 bg-white px-3 font-semibold text-[#08243a]"
                    >
                      Sedang Ditinjau
                    </button>
                    <button
                      type="button"
                      disabled={busyKey === `tkt-${t.id}`}
                      onClick={() => void respondAppeal(t.id, 'RESOLVED')}
                      className="min-h-[36px] rounded-md bg-[#08243a] px-3 font-semibold text-white hover:bg-[#e53b27]"
                    >
                      Selesaikan Tiket
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
