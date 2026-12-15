'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  MapPin,
  QrCode,
} from 'lucide-react';
import { apiFetch, readApiError } from '@/lib/api';
import { useAuth } from '@/components/AuthProvider';

type Registration = {
  id: string;
  practicumId: string;
  status: string;
  practicum: { code: string; name: string };
};

type Session = {
  id: string;
  sessionNumber: number;
  title: string;
  description?: string;
  scheduledAt: string;
  duration: number;
  location?: string;
  isOnline: boolean;
  meetingUrl?: string;
};

type PracticumModule = {
  id: string;
  practicumId: string;
  sessionNumber: number;
  title: string;
  description: string;
  fileName: string;
  sha3Hash: string;
  ipfsHash: string;
  practicumCode?: string;
};

type ScheduleItem = Session & { practicum: { code: string; name: string } };

export default function SchedulePage() {
  const { user, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<ScheduleItem[]>([]);
  const [modules, setModules] = useState<PracticumModule[]>([]);
  const [attendedSessionIds, setAttendedSessionIds] = useState<Set<string>>(new Set());
  const [qrToken, setQrToken] = useState('');
  const [scanBusy, setScanBusy] = useState(false);
  const [scanResult, setScanResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [regResponse, attResponse] = await Promise.all([
        apiFetch('/registrations/my'),
        apiFetch('/attendance'),
      ]);
      if (!regResponse.ok) throw new Error(await readApiError(regResponse));
      const registrations = (await regResponse.json()) as Registration[];

      if (attResponse.ok) {
        const attData = (await attResponse.json()) as {
          records?: Array<{ sessionId: string }>;
        };
        setAttendedSessionIds(
          new Set((attData.records || []).map((r) => r.sessionId)),
        );
      }

      const details = await Promise.all(
        registrations.map(async (registration) => {
          const detailResponse = await apiFetch(`/practicums/${registration.practicumId}`);
          if (!detailResponse.ok) return { sessions: [], modules: [] };
          const practicum = await detailResponse.json();
          return {
            sessions: (practicum.sessions || []).map((session: Session) => ({
              ...session,
              practicum: { code: practicum.code, name: practicum.name },
            })),
            modules: (practicum.modules || []).map((mod: PracticumModule) => ({
              ...mod,
              practicumCode: practicum.code,
            })),
          };
        }),
      );

      setItems(
        details
          .flatMap((d) => d.sessions)
          .sort(
            (a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
          ),
      );
      setModules(details.flatMap((d) => d.modules));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Jadwal belum dapat dimuat.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) {
      void load();
    }
  }, [authLoading, load]);

  async function handleScanSubmit(event: FormEvent) {
    event.preventDefault();
    if (!qrToken.trim()) return;
    setScanBusy(true);
    setScanResult(null);
    try {
      const response = await apiFetch('/attendance', {
        method: 'POST',
        body: JSON.stringify({ action: 'scan', token: qrToken.trim() }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(body?.message || 'Gagal mencatat presensi');
      }
      setScanResult({ ok: true, text: body?.message || 'Presensi berhasil dicatat.' });
      setQrToken('');
      await load();
    } catch (err) {
      setScanResult({
        ok: false,
        text: err instanceof Error ? err.message : 'Token presensi tidak valid.',
      });
    } finally {
      setScanBusy(false);
    }
  }

  return (
    <div className="portal-subpage">
      <div className="subpage-kicker">SIPRAM · Jadwal & Modul</div>
      <div className="subpage-heading">
        <div>
          <span className="eyebrow">Rencana Sesi Laboratorium</span>
          <h1>
            Jadwal <span>praktikum.</span>
          </h1>
          <p>Pantau jadwal sesi, unduh modul praktikum terverifikasi SHA3-256, dan isi presensi QR.</p>
        </div>
        <div className="subpage-symbol">
          <CalendarDays size={28} aria-hidden="true" />
        </div>
      </div>

      {user?.role === 'MAHASISWA' && (
        <div className="portal-card mb-6">
          <div className="portal-card-title">
            <span>Presensi QR Sesi Praktikum</span>
            <QrCode size={18} aria-hidden="true" />
          </div>
          <form onSubmit={handleScanSubmit} className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={qrToken}
              onChange={(e) => setQrToken(e.target.value)}
              placeholder="Masukkan token QR dari asisten lab (contoh: SIPRAM-ABSEN-WEB3)"
              className="h-11 flex-1 rounded-lg border border-slate-300 px-3.5 text-sm text-[#08243a] focus:border-[#e53b27] focus:outline-none"
            />
            <button
              type="submit"
              disabled={scanBusy || !qrToken.trim()}
              className="button button-primary shrink-0 disabled:opacity-60"
            >
              <span>{scanBusy ? 'Memverifikasi…' : 'Catat Kehadiran'}</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </form>
          {scanResult && (
            <div className={scanResult.ok ? 'form-success mt-3' : 'form-alert mt-3'} role="status">
              {scanResult.text}
            </div>
          )}
        </div>
      )}

      <div className="portal-card status-card">
        <div className="portal-card-title">
          <span>Sesi Praktikum Terjadwal</span>
        </div>
        {authLoading || (user && loading) ? (
          <p className="loading-copy">Memuat jadwal…</p>
        ) : !user ? (
          <div className="empty-state">
            <h2>Masuk untuk melihat jadwal</h2>
            <p>Jadwal personal tersedia setelah kamu login ke portal mahasiswa.</p>
            <Link href="/login" className="button button-primary">
              <span>Masuk Portal</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        ) : error ? (
          <div className="form-alert">
            {error}
            <button type="button" onClick={() => void load()}>
              Coba lagi
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <h2>Belum ada sesi terjadwal</h2>
            <p>Sesi praktikum yang sudah dibuat pengajar akan tampil di sini.</p>
            <Link href="/registrasi" className="button button-primary">
              <span>Lihat registrasi</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div className="schedule-list">
            {items.map((item) => {
              const present = attendedSessionIds.has(item.id);
              return (
                <article className="schedule-item" key={item.id}>
                  <div className="schedule-date">
                    <strong className="mono-num">
                      {new Date(item.scheduledAt).toLocaleDateString('id-ID', {
                        day: '2-digit',
                      })}
                    </strong>
                    <span>
                      {new Date(item.scheduledAt).toLocaleDateString('id-ID', {
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <div className="schedule-item-info">
                    <span className="mono-num">
                      {item.practicum.code} · Sesi {item.sessionNumber}
                    </span>
                    <h2>{item.title}</h2>
                    <p>{item.practicum.name}</p>
                    <div className="schedule-meta">
                      <span className="mono-num">
                        <Clock3 size={13} aria-hidden="true" />
                        {new Date(item.scheduledAt).toLocaleTimeString('id-ID', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        · {item.duration} menit
                      </span>
                      <span>
                        <MapPin size={13} aria-hidden="true" />
                        {item.isOnline ? 'Daring' : item.location || 'Lokasi menyusul'}
                      </span>
                    </div>
                  </div>
                  {present ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1f5c43]">
                      <CheckCircle2 size={15} aria-hidden="true" /> Hadir
                    </span>
                  ) : item.isOnline && item.meetingUrl ? (
                    <a
                      className="schedule-join"
                      href={item.meetingUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <span>Buka sesi</span>
                      <ArrowRight size={13} aria-hidden="true" />
                    </a>
                  ) : null}
                </article>
              );
            })}
          </div>
        )}
      </div>

      {user && modules.length > 0 && (
        <div className="portal-card mt-6">
          <div className="portal-card-title">
            <span>Modul Praktikum & Integritas SHA3-256</span>
            <FileText size={18} aria-hidden="true" />
          </div>
          <div className="mt-4 divide-y divide-slate-200">
            {modules.map((mod) => (
              <div
                key={mod.id}
                className="flex flex-wrap items-center justify-between gap-4 py-3.5"
              >
                <div>
                  <span className="mono-num text-[11px] font-semibold uppercase tracking-wider text-[#e53b27]">
                    {mod.practicumCode} · Sesi {mod.sessionNumber}
                  </span>
                  <h3 className="font-display text-base font-bold text-[#08243a]">{mod.title}</h3>
                  <p className="text-xs text-slate-500">
                    {mod.fileName} · SHA3-256:{' '}
                    <span className="mono-num">{mod.sha3Hash.slice(0, 20)}…</span>
                  </p>
                </div>
                <span className="mono-num text-xs font-medium text-slate-600">
                  IPFS: {mod.ipfsHash}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
