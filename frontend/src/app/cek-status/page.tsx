'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  CheckCircle2,
  CircleAlert,
  ClipboardList,
  CreditCard,
  Printer,
  RefreshCw,
  X,
} from 'lucide-react';
import { apiFetch, readApiError } from '@/lib/api';
import { useAuth } from '@/components/AuthProvider';

type Payment = {
  id: string;
  amount: number;
  status: string;
  method: string;
  vaBank?: string;
  vaNumber?: string;
  midtransOrderId: string;
};

type Grade = {
  id: string;
  pretestScore: number;
  reportScore: number;
  examScore: number;
  finalScore: number;
  letterGrade: string;
  isPassed: boolean;
  status: string;
  feedbackNote?: string;
};

type Registration = {
  id: string;
  status: string;
  cardNumber?: string;
  registeredAt: string;
  practicum: { code: string; name: string; department: string; fee: number | string; rumpun?: string };
  payments?: Payment[];
  grade?: Grade | null;
  certificate?: {
    id: string;
    tokenId: string;
    status: string;
    letterGrade: string;
    finalScore: number;
    pqcAlgorithm: string;
  } | null;
  attendanceSummary?: { present: number; totalSessions: number };
};

const statusLabel: Record<string, string> = {
  PENDING: 'Menunggu persetujuan Kalab',
  APPROVED: 'Disetujui · Siap Bayar',
  PAID: 'Pembayaran lunas',
  ACTIVE: 'Aktif mengikuti praktikum',
  REJECTED: 'Belum disetujui',
  CANCELLED: 'Dibatalkan',
  COMPLETED: 'Selesai',
};

const gradeStatusLabel: Record<string, string> = {
  DRAFT: 'Draf Dosen',
  PUBLISHED: 'Input Dosen (Menunggu Kalab)',
  KALAB_VERIFIED: 'Terverifikasi Kalab (Menunggu Dekanat)',
  DEKANAT_VERIFIED: 'Disahkan Dekanat',
};

export default function StatusPage() {
  const { user, loading: authLoading } = useAuth();
  const [rows, setRows] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [cardModal, setCardModal] = useState<Registration | null>(null);

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const response = await apiFetch('/registrations/my');
      if (!response.ok) throw new Error(await readApiError(response));
      setRows(await response.json());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status belum dapat dimuat.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) {
      void load();
    }
  }, [authLoading, load]);

  async function handleCreatePayment(registrationId: string, method: 'VIRTUAL_ACCOUNT' | 'QRIS') {
    setActionBusyId(registrationId);
    setError('');
    setNotice('');
    try {
      const res = await apiFetch('/payments', {
        method: 'POST',
        body: JSON.stringify({ registrationId, method, vaBank: 'BNI' }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      setNotice('Tagihan pembayaran berhasil dibuat. Silakan selesaikan pembayaran.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat tagihan.');
    } finally {
      setActionBusyId(null);
    }
  }

  async function handleConfirmPayment(paymentId: string) {
    setActionBusyId(paymentId);
    setError('');
    setNotice('');
    try {
      const res = await apiFetch('/payments', {
        method: 'POST',
        body: JSON.stringify({ confirmPaymentId: paymentId }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      setNotice('Pembayaran terkonfirmasi! Status praktikum aktif dan Kartu Praktikum telah diterbitkan.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengonfirmasi pembayaran.');
    } finally {
      setActionBusyId(null);
    }
  }

  return (
    <div className="portal-subpage">
      <div className="subpage-kicker no-print">SIPRAM · Cek Status</div>
      <div className="subpage-heading no-print">
        <div>
          <span className="eyebrow">Pembaruan Pendaftaran & Nilai</span>
          <h1>
            Cek status <span>praktikum.</span>
          </h1>
          <p>
            Pantau persetujuan Kepala Lab, pembayaran VA BNI / QRIS, Kartu Praktikum, presensi,
            nilai berjenjang, dan sertifikat PQC.
          </p>
        </div>
        <div className="subpage-symbol">
          <ClipboardList size={28} aria-hidden="true" />
        </div>
      </div>

      {notice && (
        <div className="form-success no-print mb-5" role="status">
          {notice}
        </div>
      )}

      <div className="portal-card status-card no-print">
        <div className="portal-card-title">
          <span>Riwayat Pendaftaran Saya</span>
          {user && (
            <button
              type="button"
              className="icon-button"
              onClick={() => void load()}
              disabled={loading}
              aria-label="Muat ulang"
            >
              <RefreshCw size={15} className={loading ? 'spin-icon' : ''} aria-hidden="true" />
            </button>
          )}
        </div>

        {authLoading || (user && loading) ? (
          <p className="loading-copy">Memuat riwayat pendaftaran…</p>
        ) : !user ? (
          <div className="empty-state">
            <CircleAlert size={22} aria-hidden="true" />
            <h2>Masuk untuk melihat status</h2>
            <p>Status pendaftaran, pembayaran VA, dan kartu praktikum terhubung dengan akunmu.</p>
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
        ) : rows.length === 0 ? (
          <div className="empty-state">
            <h2>Belum ada pendaftaran</h2>
            <p>Praktikum yang kamu daftarkan akan muncul di sini.</p>
            <Link href="/registrasi" className="button button-primary">
              <span>Daftar praktikum</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {rows.map((row) => {
              const latestPayment = row.payments?.[0];
              return (
                <article className="py-6" key={row.id}>
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="registration-row-icon mt-1">
                        <ClipboardList size={18} aria-hidden="true" />
                      </div>
                      <div>
                        <span className="mono-num text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          {row.practicum.code} · {row.practicum.department}
                          {row.cardNumber ? ` · Kartu ${row.cardNumber}` : ''}
                        </span>
                        <h2 className="mt-1 font-display text-lg font-bold text-[#08243a]">
                          {row.practicum.name}
                        </h2>
                        <p className="text-xs text-slate-500">
                          Terdaftar{' '}
                          {new Date(row.registeredAt).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })}{' '}
                          · Kehadiran:{' '}
                          <strong className="text-[#08243a]">
                            {row.attendanceSummary?.present ?? 0}/
                            {row.attendanceSummary?.totalSessions ?? 0} sesi
                          </strong>
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className={`status-text status-${row.status.toLowerCase()} block`}>
                        {statusLabel[row.status] || row.status}
                      </span>
                      <span className="mono-num mt-1 block text-sm font-semibold text-[#08243a]">
                        Rp {Number(row.practicum.fee).toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>

                  {/* Payment Action Box when Approved */}
                  {row.status === 'APPROVED' && (
                    <div className="mt-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                      {!latestPayment || latestPayment.status !== 'PENDING' ? (
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <strong className="block text-sm font-semibold text-[#08243a]">
                              Pendaftaran Disetujui Kepala Lab
                            </strong>
                            <p className="text-xs text-slate-600">
                              Buat tagihan Virtual Account BNI atau QRIS untuk mengaktifkan Kartu
                              Praktikum.
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={actionBusyId === row.id}
                              onClick={() => void handleCreatePayment(row.id, 'VIRTUAL_ACCOUNT')}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#08243a] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#e53b27] disabled:opacity-60"
                            >
                              <CreditCard size={14} aria-hidden="true" />
                              <span>Buat VA BNI</span>
                            </button>
                            <button
                              type="button"
                              disabled={actionBusyId === row.id}
                              onClick={() => void handleCreatePayment(row.id, 'QRIS')}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#08243a] hover:border-[#08243a] disabled:opacity-60"
                            >
                              <span>Buat QRIS</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <span className="mono-num text-[11px] font-semibold uppercase tracking-wider text-[#e53b27]">
                              Menunggu Pembayaran · {latestPayment.method}
                            </span>
                            <p className="mt-0.5 text-sm font-bold text-[#08243a]">
                              {latestPayment.vaNumber
                                ? `VA ${latestPayment.vaBank || 'BNI'}: ${latestPayment.vaNumber}`
                                : `Order QRIS: ${latestPayment.midtransOrderId}`}
                            </p>
                            <p className="mono-num text-xs text-slate-500">
                              Nominal: Rp {latestPayment.amount.toLocaleString('id-ID')}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={actionBusyId === latestPayment.id}
                            onClick={() => void handleConfirmPayment(latestPayment.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#e53b27] px-4 py-2 text-xs font-semibold text-white hover:bg-[#c82e1c] disabled:opacity-60"
                          >
                            <CheckCircle2 size={14} aria-hidden="true" />
                            <span>
                              {actionBusyId === latestPayment.id
                                ? 'Memproses…'
                                : 'Konfirmasi Bayar VA/QRIS'}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Active / Grade / Certificate Action Strip */}
                  {(row.cardNumber || row.grade || row.certificate) && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
                      <div className="flex flex-wrap items-center gap-4 text-xs">
                        {row.grade ? (
                          <div>
                            <span className="text-slate-500">Nilai Akhir: </span>
                            <strong className="mono-num text-[#08243a]">
                              {row.grade.finalScore} ({row.grade.letterGrade})
                            </strong>
                            <span className="ml-2 text-slate-500">
                              · {gradeStatusLabel[row.grade.status] || row.grade.status}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-500">
                            Menunggu jadwal ujian & penilaian dosen.
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {row.cardNumber && (
                          <button
                            type="button"
                            onClick={() => setCardModal(row)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#08243a] hover:border-[#08243a]"
                          >
                            <BadgeCheck size={14} aria-hidden="true" />
                            <span>Kartu Praktikum</span>
                          </button>
                        )}
                        {row.certificate && (
                          <Link
                            href={`/verify/${encodeURIComponent(row.certificate.id)}`}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#08243a] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#e53b27]"
                          >
                            <Award size={14} aria-hidden="true" />
                            <span>Sertifikat PQC + SBT</span>
                          </Link>
                        )}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Printable Kartu Praktikum Modal */}
      {cardModal && user && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Kartu Praktikum"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="no-print mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
              <span className="mono-num text-xs font-semibold uppercase tracking-wider text-slate-500">
                Kartu Peserta Praktikum
              </span>
              <button
                type="button"
                onClick={() => setCardModal(null)}
                aria-label="Tutup kartu"
                className="rounded-md p-1 text-slate-500 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="rounded-xl border-2 border-[#08243a] p-5">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/assets/sipram/LOGO_LAB_FT_640x480.png"
                    alt="Logo Lab FT UNKRIS"
                    className="h-8 w-auto object-contain"
                  />
                  <div>
                    <strong className="block font-display text-sm text-[#08243a]">
                      LAB FAKULTAS TEKNIK UNKRIS
                    </strong>
                    <span className="mono-num text-[10px] uppercase tracking-wider text-slate-500">
                      Kartu Praktikum Resmi
                    </span>
                  </div>
                </div>
                <span className="mono-num text-xs font-bold text-[#e53b27]">
                  {cardModal.practicum.code}
                </span>
              </div>

              <dl className="mt-4 grid gap-2.5 text-sm">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">No. Kartu</dt>
                  <dd className="mono-num font-bold text-[#08243a]">{cardModal.cardNumber}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Nama</dt>
                  <dd className="font-semibold text-[#08243a]">{user.name}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">NIM</dt>
                  <dd className="mono-num font-semibold text-[#08243a]">{user.nim || '—'}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Praktikum</dt>
                  <dd className="text-right font-semibold text-[#08243a]">
                    {cardModal.practicum.name}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Status</dt>
                  <dd className="font-semibold text-[#1f5c43]">TERVERIFIKASI LUNAS</dd>
                </div>
              </dl>
            </div>

            <div className="no-print mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="button button-primary w-full"
              >
                <Printer size={15} aria-hidden="true" />
                <span>Cetak Kartu Praktikum</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
