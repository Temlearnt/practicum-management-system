'use client';

import { useEffect, useState } from 'react';
import { Radio, RefreshCw, ShieldCheck, Users } from 'lucide-react';

type LivePayload = {
  sessionId: string;
  practicumCode: string;
  sessionNumber: number;
  enrolledCount: number;
  presentCount: number;
  lateCount: number;
  totalMarked: number;
  latestAttendees: Array<{ id: string; name: string; nim: string; status: string; scannedAt: string }>;
  token: string | null;
  qrDataUrl: string | null;
  rotating: boolean;
  rotationSeconds: number;
  secondsRemaining: number;
  expired: boolean;
};

export function PortalLiveAttendanceBar({
  sessionId,
  onNewAttendance,
}: {
  sessionId: string;
  onNewAttendance?: () => void;
}) {
  const [live, setLive] = useState<LivePayload | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!sessionId) {
      setLive(null);
      return;
    }

    let lastTotal = -1;
    const es = new EventSource(`/api/v1/attendance/stream?sessionId=${encodeURIComponent(sessionId)}`, {
      withCredentials: true,
    });

    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false);
    es.onmessage = (evt) => {
      try {
        const data = JSON.parse(evt.data) as LivePayload;
        setConnected(true);
        setLive((prev) => ({
          ...data,
          qrDataUrl: data.qrDataUrl || prev?.qrDataUrl || null,
        }));
        if (lastTotal !== -1 && data.totalMarked > lastTotal) {
          onNewAttendance?.();
        }
        lastTotal = data.totalMarked;
      } catch {
        // Ignore malformed SSE frame
      }
    };

    return () => {
      es.close();
      setConnected(false);
    };
  }, [sessionId, onNewAttendance]);

  if (!sessionId || !live) return null;

  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-bold text-[#08243a]">
          <Radio size={15} className={connected ? 'text-[#1f5c43]' : 'text-slate-400'} aria-hidden="true" />
          <span>
            Presensi Live — {live.practicumCode} Sesi {live.sessionNumber}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <span className="mono-num inline-flex items-center gap-1.5 font-bold text-[#1f5c43]">
            <Users size={14} aria-hidden="true" />
            {live.presentCount + live.lateCount} / {live.enrolledCount} hadir
          </span>
          {live.rotating && !live.expired && (
            <span className="mono-num inline-flex items-center gap-1 text-slate-600">
              <RefreshCw size={12} aria-hidden="true" />
              Rotasi QR: {live.secondsRemaining}s
            </span>
          )}
        </div>
      </div>

      {!live.expired && live.token && (
        <div className="mt-3 flex flex-col items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row">
          {live.qrDataUrl && (
            <img
              src={live.qrDataUrl}
              alt={`QR Presensi Rotasi ${live.token}`}
              className="h-36 w-36 shrink-0 rounded-lg border border-slate-200"
            />
          )}
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#1f5c43]">
              <ShieldCheck size={13} aria-hidden="true" />
              Token Anti-Titip Absen (Rotasi otomatis tiap {live.rotationSeconds} detik)
            </p>
            <p className="mono-num mt-1.5 break-all text-xl font-extrabold tracking-wide text-[#08243a]">
              {live.token}
            </p>
            {live.latestAttendees.length > 0 && (
              <div className="mt-3 border-t border-slate-100 pt-2 text-[11px] text-slate-600">
                <strong className="text-[#08243a]">Terbaru masuk:</strong>{' '}
                {live.latestAttendees.map((a) => `${a.name} (${a.nim})`).join(' · ')}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
