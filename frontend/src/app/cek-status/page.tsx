'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Bell,
  Check,
  CheckCircle2,
  CircleAlert,
  ClipboardList,
  Copy,
  CreditCard,
  ExternalLink,
  FileDown,
  Printer,
  QrCode,
  RefreshCw,
  ShieldCheck,
  UserCog,
  X,
  XCircle,
} from 'lucide-react';
import { apiFetch, readApiError } from '@/lib/api';
import { useAuth } from '@/components/AuthProvider';
import { useToast } from '@/components/ToastProvider';
import { TableSkeleton } from '@/components/Skeleton';
import { StudentAppealsPanel } from '@/components/StudentAppealsPanel';

type MidtransConfig = {
  configured: boolean;
  isProduction: boolean;
  clientKey: string;
  snapScriptUrl: string;
};

type Payment = {
  id: string;
  amount: number;
  status: string;
  method: 'MIDTRANS_SNAP' | 'VIRTUAL_ACCOUNT' | 'QRIS';
  provider?: 'MIDTRANS' | 'SANDBOX_PREVIEW';
  vaBank?: string;
  vaNumber?: string;
  qrisUrl?: string;
  qrisString?: string;
  snapToken?: string;
  snapRedirectUrl?: string;
  midtransOrderId: string;
  expiresAt?: string;
  refundReason?: string;
};

type NotificationItem = {
  id: string;
  title: string;
  message: string;
  category: string;
  link?: string;
  read: boolean;
  createdAt: string;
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
  rejectedReason?: string;
  rejectionReason?: string;
  registeredAt: string;
  practicum: { id: string; code: string; name: string; department: string; fee: number | string; rumpun?: string };
  payments?: Payment[];
  midtrans?: MidtransConfig;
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

interface SnapGlobal {
  pay: (
    token: string,
    callbacks?: {
      onSuccess?: () => void;
      onPending?: () => void;
      onError?: () => void;
      onClose?: () => void;
    },
  ) => void;
}

const statusLabel: Record<string, string> = {
  PENDING: 'Menunggu persetujuan Kalab',
  APPROVED: 'Disetujui · Siap Bayar Midtrans',
  PAID: 'Pembayaran lunas',
  ACTIVE: 'Aktif mengikuti praktikum',
  REJECTED: 'Belum disetujui',
  CANCELLED: 'Dibatalkan',
  REFUNDED: 'Dana Dikembalikan (Refund)',
  COMPLETED: 'Selesai',
};

const gradeStatusLabel: Record<string, string> = {
  DRAFT: 'Draf Dosen',
  PUBLISHED: 'Input Dosen (Menunggu Kalab)',
  KALAB_VERIFIED: 'Terverifikasi Kalab (Menunggu Dekanat)',
  DEKANAT_VERIFIED: 'Disahkan Dekanat',
};

type FilterTab = 'all' | 'waiting' | 'active' | 'done';

function isSafeHttpsUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export default function StatusPage() {
  const { user, loading: authLoading, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [rows, setRows] = useState<Registration[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [midtransCfg, setMidtransCfg] = useState<MidtransConfig | null>(null);
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [loading, setLoading] = useState(true);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [cardModal, setCardModal] = useState<Registration | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({ name: '', phoneNumber: '', walletAddress: '' });
  const [pwForm, setPwForm] = useState({ oldPassword: '', newPassword: '' });
  const [profileBusy, setProfileBusy] = useState(false);

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [response, notifRes] = await Promise.all([
        apiFetch('/registrations/my'),
        apiFetch('/notifications'),
      ]);
      if (!response.ok) throw new Error(await readApiError(response));
      const data = (await response.json()) as Registration[];
      setRows(data);
      try {
        window.localStorage.setItem(
          `sipram-offline-regs-${user.id}`,
          JSON.stringify({ savedAt: Date.now(), items: data }),
        );
      } catch {
        // Ignore storage quota errors
      }
      const mt = data.find((r) => r.midtrans)?.midtrans || null;
      setMidtransCfg(mt);
      if (notifRes.ok) {
        const notifData = (await notifRes.json()) as {
          unreadCount?: number;
          notifications?: NotificationItem[];
        };
        setNotifications(notifData.notifications || []);
        setUnreadCount(notifData.unreadCount || 0);
      }
    } catch (err) {
      try {
        const cached = window.localStorage.getItem(`sipram-offline-regs-${user.id}`);
        if (cached) {
          const parsed = JSON.parse(cached) as
            | Registration[]
            | { savedAt?: number; items?: Registration[] };
          const maxAgeMs = 24 * 60 * 60 * 1000;
          if (Array.isArray(parsed)) {
            window.localStorage.removeItem(`sipram-offline-regs-${user.id}`);
          } else if (
            parsed &&
            Array.isArray(parsed.items) &&
            typeof parsed.savedAt === 'number' &&
            Date.now() - parsed.savedAt <= maxAgeMs
          ) {
            setRows(parsed.items);
            setError('');
            return;
          } else {
            window.localStorage.removeItem(`sipram-offline-regs-${user.id}`);
          }
        }
      } catch {
        // Ignore malformed cache
      }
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

  useEffect(() => {
    if (!midtransCfg?.configured || !midtransCfg.clientKey || !midtransCfg.snapScriptUrl) {
      return;
    }
    const existing = document.getElementById('midtrans-snap-script');
    if (existing) return;
    const script = document.createElement('script');
    script.id = 'midtrans-snap-script';
    script.src = midtransCfg.snapScriptUrl;
    script.setAttribute('data-client-key', midtransCfg.clientKey);
    script.async = true;
    document.body.appendChild(script);
  }, [midtransCfg]);

  const stats = useMemo(() => {
    const waiting = rows.filter((r) => r.status === 'PENDING' || r.status === 'APPROVED').length;
    const active = rows.filter((r) => r.status === 'PAID' || r.status === 'ACTIVE').length;
    const certs = rows.filter((r) => Boolean(r.certificate)).length;
    return { total: rows.length, waiting, active, certs };
  }, [rows]);

  const visibleRows = useMemo(() => {
    if (filterTab === 'waiting') {
      return rows.filter((r) => r.status === 'PENDING' || r.status === 'APPROVED');
    }
    if (filterTab === 'active') {
      return rows.filter((r) => r.status === 'PAID' || r.status === 'ACTIVE');
    }
    if (filterTab === 'done') {
      return rows.filter((r) =>
        ['COMPLETED', 'REJECTED', 'CANCELLED', 'REFUNDED'].includes(r.status),
      );
    }
    return rows;
  }, [rows, filterTab]);

  async function copyText(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      showToast('Nomor berhasil disalin.', 'success');
      setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 2000);
    } catch {
      showToast('Tidak dapat menyalin secara otomatis.', 'error');
    }
  }

  function openProfileModal() {
    if (!user) return;
    setProfileForm({
      name: user.name || '',
      phoneNumber: user.phoneNumber || '',
      walletAddress: user.walletAddress || '',
    });
    setPwForm({ oldPassword: '', newPassword: '' });
    setProfileOpen(true);
  }

  async function saveProfile() {
    setProfileBusy(true);
    try {
      const res = await apiFetch('/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify(profileForm),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.message || 'Gagal memperbarui profil.');
      await refreshUser();
      showToast('Profil & alamat wallet berhasil diperbarui.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui profil.', 'error');
    } finally {
      setProfileBusy(false);
    }
  }

  async function changePassword() {
    setProfileBusy(true);
    try {
      const res = await apiFetch('/auth/password', {
        method: 'POST',
        body: JSON.stringify(pwForm),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.message || 'Gagal mengubah kata sandi.');
      setPwForm({ oldPassword: '', newPassword: '' });
      showToast('Kata sandi berhasil diperbarui.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengubah kata sandi.', 'error');
    } finally {
      setProfileBusy(false);
    }
  }

  function handlePrintCard() {
    document.body.classList.add('printing-card');
    const cleanup = () => {
      document.body.classList.remove('printing-card');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    window.setTimeout(cleanup, 1200);
  }

  async function syncMidtransOrder(orderId: string) {
    setActionBusyId(orderId);
    setError('');
    try {
      const res = await apiFetch('/payments', {
        method: 'POST',
        body: JSON.stringify({ syncOrderId: orderId }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.message || 'Gagal sinkronisasi status Midtrans.');
      if (body?.syncedStatus === 'SUCCESS') {
        setNotice('Pembayaran Midtrans terkonfirmasi lunas dan Kartu Praktikum diterbitkan.');
      } else {
        setNotice(`Status transaksi Midtrans saat ini: ${body?.transactionStatus || 'PENDING'}.`);
      }
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memeriksa status Midtrans.');
    } finally {
      setActionBusyId(null);
    }
  }

  function openSnapPopup(payment: Payment) {
    const snap = (window as unknown as { snap?: SnapGlobal }).snap;
    if (snap && payment.snapToken && payment.provider === 'MIDTRANS') {
      snap.pay(payment.snapToken, {
        onSuccess: () => {
          void syncMidtransOrder(payment.midtransOrderId);
        },
        onPending: () => {
          setNotice('Transaksi Midtrans tercatat menunggu pembayaran. Silakan selesaikan instruksi pembayaran.');
          void load();
        },
        onError: () => {
          setError('Pembayaran Midtrans tidak berhasil diproses.');
        },
        onClose: () => {
          void load();
        },
      });
      return true;
    }
    return false;
  }

  async function handleCreatePayment(
    registrationId: string,
    method: 'MIDTRANS_SNAP' | 'VIRTUAL_ACCOUNT' | 'QRIS',
  ) {
    setActionBusyId(registrationId);
    setError('');
    setNotice('');
    try {
      const res = await apiFetch('/payments', {
        method: 'POST',
        body: JSON.stringify({ registrationId, method, vaBank: 'BNI' }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      const created = (await res.json()) as Payment & { midtrans?: MidtransConfig };
      if (created.midtrans) setMidtransCfg(created.midtrans);

      await load();

      if (method === 'MIDTRANS_SNAP' && created.provider === 'MIDTRANS' && created.snapToken) {
        const opened = openSnapPopup(created);
        if (!opened) {
          setNotice(
            'Token Midtrans Snap dibuat. Klik "Buka Pop-up Snap" atau gunakan tautan pembayaran Midtrans.',
          );
        }
      } else {
        setNotice(
          created.provider === 'MIDTRANS'
            ? `Transaksi Midtrans (${created.midtransOrderId}) berhasil dibuat.`
            : `Tagihan Midtrans Sandbox Preview (${created.midtransOrderId}) siap dikonfirmasi.`,
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat tagihan Midtrans.');
    } finally {
      setActionBusyId(null);
    }
  }

  async function handleConfirmPreviewPayment(paymentId: string) {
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

  async function handleCancelRegistration(registrationId: string) {
    setActionBusyId(registrationId);
    setError('');
    setNotice('');
    try {
      const res = await apiFetch(`/registrations/${encodeURIComponent(registrationId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ action: 'cancel' }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      setConfirmCancelId(null);
      setNotice('Pendaftaran praktikum berhasil dibatalkan.');
      showToast('Pendaftaran praktikum dibatalkan.', 'info');
      await load();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal membatalkan pendaftaran.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setActionBusyId(null);
    }
  }

  async function markNotificationRead(id?: string) {
    try {
      await apiFetch('/notifications', {
        method: 'PATCH',
        body: JSON.stringify(id ? { id } : { markAllRead: true }),
      });
      await load();
    } catch {
      // Ignore notification mark read transient failure
    }
  }

  return (
    <div className="portal-subpage">
      <div className="subpage-kicker no-print">SIPRAM · Cek Status & Midtrans</div>
      <div className="subpage-heading no-print">
        <div>
          <span className="eyebrow">Pembaruan Pendaftaran, Pembayaran & Nilai</span>
          <h1>
            Cek status <span>praktikum.</span>
          </h1>
          <p>
            Selesaikan pembayaran via Midtrans (Snap, Virtual Account BNI, atau QRIS), cetak Kartu
            Praktikum, dan pantau pengesahan nilai hingga sertifikat PQC terbit.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {user && (
            <button
              type="button"
              onClick={openProfileModal}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-[#08243a] transition-colors hover:border-[#08243a]"
            >
              <UserCog size={15} aria-hidden="true" />
              <span>Profil & Wallet Web3</span>
            </button>
          )}
          <div className="subpage-symbol">
            <ClipboardList size={28} aria-hidden="true" />
          </div>
        </div>
      </div>

      {notice && (
        <div className="form-success no-print mb-5" role="status">
          {notice}
        </div>
      )}

      {user && rows.length > 0 && (
        <div className="no-print mb-6 grid grid-cols-2 divide-x divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white sm:grid-cols-4 sm:divide-y-0">
          <div className="p-4">
            <span className="text-xs font-medium text-slate-500">Total Terdaftar</span>
            <strong className="mono-num mt-1 block font-display text-2xl font-bold text-[#08243a]">
              {stats.total}
            </strong>
          </div>
          <div className="p-4">
            <span className="text-xs font-medium text-slate-500">Menunggu / Bayar</span>
            <strong className="mono-num mt-1 block font-display text-2xl font-bold text-[#e53b27]">
              {stats.waiting}
            </strong>
          </div>
          <div className="p-4">
            <span className="text-xs font-medium text-slate-500">Praktikum Aktif</span>
            <strong className="mono-num mt-1 block font-display text-2xl font-bold text-[#1f5c43]">
              {stats.active}
            </strong>
          </div>
          <div className="p-4">
            <span className="text-xs font-medium text-slate-500">Sertifikat Terbit</span>
            <strong className="mono-num mt-1 block font-display text-2xl font-bold text-[#08243a]">
              {stats.certs}
            </strong>
          </div>
        </div>
      )}

      {user && notifications.length > 0 && (
        <div className="portal-card no-print mb-6">
          <div className="portal-card-title">
            <span className="inline-flex items-center gap-2">
              <Bell size={16} className="text-[#e53b27]" aria-hidden="true" />
              Notifikasi Terbaru {unreadCount > 0 ? `(${unreadCount} belum dibaca)` : ''}
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void markNotificationRead()}
                className="text-xs font-semibold text-[#e53b27] hover:underline"
              >
                Tandai semua dibaca
              </button>
            )}
          </div>
          <div className="mt-3 divide-y divide-slate-100">
            {notifications.slice(0, 4).map((n) => (
              <div
                key={n.id}
                className={`flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs ${
                  n.read ? 'opacity-65' : ''
                }`}
              >
                <div>
                  <strong className="font-semibold text-[#08243a]">{n.title}</strong>
                  <p className="text-slate-600">{n.message}</p>
                </div>
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => void markNotificationRead(n.id)}
                    className="min-h-[32px] rounded-md border border-slate-300 px-2.5 text-xs font-semibold text-[#08243a] hover:border-[#08243a]"
                  >
                    Tandai dibaca
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="portal-card status-card no-print">
        <div className="portal-card-title">
          <span>Riwayat Pendaftaran Saya</span>
          <div className="flex flex-wrap items-center gap-3">
            {midtransCfg && (
              <span className="mono-num text-xs font-medium text-slate-500">
                Midtrans:{' '}
                {midtransCfg.configured
                  ? midtransCfg.isProduction
                    ? 'Production'
                    : 'Sandbox Live'
                  : 'Mode Preview Lokal'}
              </span>
            )}
            {user && (
              <button
                type="button"
                className="icon-button"
                onClick={() => void load()}
                disabled={loading}
                aria-label="Muat ulang status"
              >
                <RefreshCw size={15} className={loading ? 'spin-icon' : ''} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {user && rows.length > 0 && (() => {
          const pendingCount = rows.filter((r) => r.status === 'PENDING').length;
          const unpaidCount = rows.filter((r) => r.status === 'APPROVED').length;
          const activeCount = rows.filter((r) => r.status === 'ACTIVE').length;
          const certCount = rows.filter((r) => Boolean(r.certificate)).length;
          const steps = [
            { label: 'Daftar', done: rows.length > 0 },
            { label: 'ACC Lab', done: unpaidCount > 0 || activeCount > 0 || certCount > 0 },
            { label: 'Bayar', done: activeCount > 0 || certCount > 0 },
            { label: 'Presensi', done: rows.some((r) => (r.attendanceSummary?.present || 0) > 0) },
            { label: 'Sertifikat', done: certCount > 0 },
          ];
          return (
            <>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                  <strong className="text-[#08243a]">Alur Saya:</strong>
                  {steps.map((st, idx) => (
                    <span
                      key={st.label}
                      className={`inline-flex items-center gap-1 font-semibold ${
                        st.done ? 'text-[#1f5c43]' : 'text-slate-400'
                      }`}
                    >
                      <span className="mono-num">{idx + 1}.</span>
                      <span>{st.label}</span>
                    </span>
                  ))}
                </div>
                {user.nim && (
                  <Link
                    href={`/portofolio/${encodeURIComponent(user.nim)}`}
                    className="shrink-0 whitespace-nowrap font-semibold text-[#e53b27] hover:underline"
                  >
                    Portofolio Publik Saya →
                  </Link>
                )}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <button
                  type="button"
                  onClick={() => setFilterTab('waiting')}
                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-left transition-colors hover:border-[#08243a]"
                >
                  <span className="text-[11px] font-medium text-slate-500">Menunggu Persetujuan</span>
                  <strong className="mono-num mt-0.5 block text-xl font-extrabold text-[#08243a]">
                    {pendingCount}
                  </strong>
                </button>
                <button
                  type="button"
                  onClick={() => setFilterTab('waiting')}
                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-left transition-colors hover:border-[#e53b27]"
                >
                  <span className="text-[11px] font-medium text-slate-500">Menunggu Pembayaran</span>
                  <strong className="mono-num mt-0.5 block text-xl font-extrabold text-[#e53b27]">
                    {unpaidCount}
                  </strong>
                </button>
                <Link
                  href="/jadwal"
                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-left transition-colors hover:border-[#1f5c43]"
                >
                  <span className="text-[11px] font-medium text-slate-500">Kelas Aktif / Jadwal →</span>
                  <strong className="mono-num mt-0.5 block text-xl font-extrabold text-[#1f5c43]">
                    {activeCount}
                  </strong>
                </Link>
                <button
                  type="button"
                  onClick={() => setFilterTab('done')}
                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-left transition-colors hover:border-[#08243a]"
                >
                  <span className="text-[11px] font-medium text-slate-500">Sertifikat Terbit</span>
                  <strong className="mono-num mt-0.5 block text-xl font-extrabold text-[#08243a]">
                    {certCount}
                  </strong>
                </button>
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Filter status">
                {(
                  [
                    ['all', 'Semua'],
                    ['waiting', 'Menunggu & Bayar'],
                    ['active', 'Aktif'],
                    ['done', 'Selesai / Arsip'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFilterTab(key)}
                    className={`min-h-[36px] whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-colors ${
                      filterTab === key
                        ? 'bg-[#08243a] text-white'
                        : 'border border-slate-200 bg-[#F8FAFC] text-slate-600 hover:border-slate-300 hover:text-[#08243a]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </>
          );
        })()}

        {authLoading || (user && loading) ? (
          <div className="mt-4">
            <TableSkeleton rows={4} />
          </div>
        ) : !user ? (
          <div className="empty-state">
            <CircleAlert size={22} aria-hidden="true" />
            <h2>Masuk untuk melihat status</h2>
            <p>Status pendaftaran, pembayaran Midtrans, dan kartu praktikum terhubung dengan akunmu.</p>
            <Link href="/login" className="button button-primary">
              <span>Masuk Portal</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        ) : error ? (
          <div className="form-alert mt-4">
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
        ) : visibleRows.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            Tidak ada pendaftaran pada kategori ini.
          </div>
        ) : (
          <div className="mt-4 divide-y divide-slate-200 border-t border-slate-200">
            {visibleRows.map((row) => {
              const latestPayment = row.payments?.[0];
              const isExpiredInvoice =
                latestPayment &&
                (latestPayment.status === 'EXPIRED' ||
                  (latestPayment.status === 'PENDING' &&
                    latestPayment.expiresAt &&
                    new Date(latestPayment.expiresAt).getTime() < Date.now()));
              const canCancel = row.status === 'PENDING' || row.status === 'APPROVED';

              return (
                <article className="py-6" key={row.id}>
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="registration-row-icon mt-0.5">
                        <ClipboardList size={18} aria-hidden="true" />
                      </div>
                      <div>
                        <span className="mono-num text-xs font-semibold text-slate-500">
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
                          <strong className="mono-num text-[#08243a]">
                            {row.attendanceSummary?.present ?? 0}/
                            {row.attendanceSummary?.totalSessions ?? 0} sesi
                          </strong>
                        </p>
                        {(row.rejectedReason || row.rejectionReason) && row.status === 'REJECTED' && (
                          <p className="mt-1.5 text-xs font-medium text-[#b02a37]">
                            Alasan: {row.rejectedReason || row.rejectionReason}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="text-right">
                      <span className={`status-text status-${row.status.toLowerCase()} block`}>
                        {statusLabel[row.status] || row.status}
                      </span>
                      <span className="mono-num mt-1 block text-sm font-semibold text-[#08243a]">
                        Rp {Number(row.practicum.fee).toLocaleString('id-ID')}
                      </span>

                      {canCancel && (
                        <div className="mt-2 flex justify-end gap-2">
                          {confirmCancelId === row.id ? (
                            <>
                              <button
                                type="button"
                                disabled={actionBusyId === row.id}
                                onClick={() => void handleCancelRegistration(row.id)}
                                className="rounded-md bg-[#b02a37] px-2.5 py-1 text-xs font-semibold text-white hover:opacity-90"
                              >
                                Ya, Batalkan
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmCancelId(null)}
                                className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-600"
                              >
                                Kembali
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmCancelId(row.id)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#b02a37]"
                            >
                              <XCircle size={13} aria-hidden="true" />
                              <span>Batalkan</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Midtrans Payment Action Sub-band (hairline separated, no nested card shadow) */}
                  {row.status === 'APPROVED' && (
                    <div className="mt-4 border-t border-slate-200 bg-[#F8FAFC] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <strong className="block text-sm font-semibold text-[#08243a]">
                            Pembayaran Midtrans · Fakultas Teknik UNKRIS
                          </strong>
                          <p className="text-xs text-slate-600">
                            Pilih metode pembayaran Midtrans untuk mengaktifkan Kartu Praktikum.
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={actionBusyId === row.id}
                            onClick={() => void handleCreatePayment(row.id, 'MIDTRANS_SNAP')}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#e53b27] px-3.5 text-xs font-semibold text-white hover:bg-[#c82e1c] disabled:opacity-60"
                          >
                            <ShieldCheck size={14} aria-hidden="true" />
                            <span>Bayar Midtrans Snap</span>
                          </button>
                          <button
                            type="button"
                            disabled={actionBusyId === row.id}
                            onClick={() => void handleCreatePayment(row.id, 'VIRTUAL_ACCOUNT')}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#08243a] px-3.5 text-xs font-semibold text-white hover:bg-[#e53b27] disabled:opacity-60"
                          >
                            <CreditCard size={14} aria-hidden="true" />
                            <span>Midtrans VA BNI</span>
                          </button>
                          <button
                            type="button"
                            disabled={actionBusyId === row.id}
                            onClick={() => void handleCreatePayment(row.id, 'QRIS')}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-[#08243a] hover:border-[#08243a] disabled:opacity-60"
                          >
                            <QrCode size={14} aria-hidden="true" />
                            <span>Midtrans QRIS</span>
                          </button>
                        </div>
                      </div>

                      {isExpiredInvoice && (
                        <div className="mt-3 border-t border-amber-200 pt-3 text-xs font-medium text-amber-800">
                          Tagihan sebelumnya ({latestPayment.midtransOrderId}) sudah kedaluwarsa.
                          Silakan klik salah satu metode pembayaran di atas untuk menerbitkan invoice baru.
                        </div>
                      )}

                      {latestPayment && latestPayment.status === 'PENDING' && !isExpiredInvoice && (
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-4">
                          <div className="flex items-center gap-4">
                            {latestPayment.qrisUrl && (
                              <img
                                src={latestPayment.qrisUrl}
                                alt={`QRIS Midtrans ${latestPayment.midtransOrderId}`}
                                className="h-24 w-24 rounded-lg border border-slate-200 bg-white p-1"
                              />
                            )}
                            <div>
                              <span className="mono-num text-xs font-semibold text-[#e53b27]">
                                Order {latestPayment.midtransOrderId} · {latestPayment.method}
                              </span>
                              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                                <p className="text-sm font-bold text-[#08243a]">
                                  {latestPayment.vaNumber
                                    ? `VA ${latestPayment.vaBank || 'BNI'}: ${latestPayment.vaNumber}`
                                    : latestPayment.qrisUrl
                                      ? 'Pindai QRIS Midtrans dengan e-Wallet / m-Banking'
                                      : 'Siap dibayar melalui Midtrans Snap'}
                                </p>
                                {latestPayment.vaNumber && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void copyText(
                                        `va-${latestPayment.id}`,
                                        latestPayment.vaNumber || '',
                                      )
                                    }
                                    className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-0.5 text-xs font-semibold text-[#08243a] hover:border-[#08243a]"
                                  >
                                    {copiedKey === `va-${latestPayment.id}` ? (
                                      <>
                                        <Check size={12} className="text-[#1f5c43]" />
                                        <span>Tersalin</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy size={12} />
                                        <span>Salin VA</span>
                                      </>
                                    )}
                                  </button>
                                )}
                              </div>
                              <p className="mono-num text-xs text-slate-500">
                                Nominal: Rp {latestPayment.amount.toLocaleString('id-ID')} ·{' '}
                                {latestPayment.provider === 'MIDTRANS'
                                  ? 'Midtrans Live'
                                  : 'Simulasi Sandbox Lokal'}
                                {latestPayment.expiresAt
                                  ? ` · Kedaluwarsa ${new Date(latestPayment.expiresAt).toLocaleString('id-ID')}`
                                  : ''}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            {latestPayment.provider === 'MIDTRANS' ? (
                              <>
                                {latestPayment.snapToken && (
                                  <button
                                    type="button"
                                    onClick={() => openSnapPopup(latestPayment)}
                                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#e53b27] px-3.5 text-xs font-semibold text-white hover:bg-[#c82e1c]"
                                  >
                                    <span>Buka Pop-up Snap</span>
                                  </button>
                                )}
                                {isSafeHttpsUrl(latestPayment.snapRedirectUrl) && (
                                  <a
                                    href={latestPayment.snapRedirectUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-[#08243a] hover:border-[#08243a]"
                                  >
                                    <span>Halaman Midtrans</span>
                                    <ExternalLink size={13} aria-hidden="true" />
                                  </a>
                                )}
                                <button
                                  type="button"
                                  disabled={actionBusyId === latestPayment.midtransOrderId}
                                  onClick={() =>
                                    void syncMidtransOrder(latestPayment.midtransOrderId)
                                  }
                                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#08243a] px-3.5 text-xs font-semibold text-white hover:bg-[#1f5c43] disabled:opacity-60"
                                >
                                  <RefreshCw size={13} aria-hidden="true" />
                                  <span>Cek Status Midtrans</span>
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                disabled={actionBusyId === latestPayment.id}
                                onClick={() => void handleConfirmPreviewPayment(latestPayment.id)}
                                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#1f5c43] px-4 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
                              >
                                <CheckCircle2 size={14} aria-hidden="true" />
                                <span>
                                  {actionBusyId === latestPayment.id
                                    ? 'Memproses…'
                                    : 'Simulasi Bayar Lunas'}
                                </span>
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Active / Grade / Certificate Strip */}
                  {(row.cardNumber || row.grade || row.certificate) && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3">
                      <div className="text-xs">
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
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 text-xs font-semibold text-[#08243a] hover:border-[#08243a]"
                          >
                            <BadgeCheck size={14} aria-hidden="true" />
                            <span>Kartu Praktikum</span>
                          </button>
                        )}
                        {row.certificate && (
                          <>
                            <Link
                              href={`/verify/${encodeURIComponent(row.certificate.id)}`}
                              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#08243a] px-3 text-xs font-semibold text-white hover:bg-[#e53b27]"
                            >
                              <Award size={14} aria-hidden="true" />
                              <span>Sertifikat PQC + SBT</span>
                            </Link>
                            <a
                              href={`/api/v1/certificates/verify/${encodeURIComponent(row.certificate.id)}?format=pdf`}
                              download
                              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-[#08243a] hover:border-[#08243a]"
                            >
                              <FileDown size={14} aria-hidden="true" />
                              <span>PDF Resmi</span>
                            </a>
                          </>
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

      {user && (
        <StudentAppealsPanel
          practicums={rows.map((r) => ({
            id: r.practicum.id,
            code: r.practicum.code,
            name: r.practicum.name,
          }))}
        />
      )}

      {/* Printable Kartu Praktikum Modal */}
      {cardModal && user && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Kartu Praktikum"
          className="print-card-modal fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={() => setCardModal(null)}
        >
          <div
            className="print-card-surface w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="no-print mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
              <span className="mono-num text-xs font-semibold uppercase tracking-wider text-slate-500">
                Kartu Peserta Praktikum
              </span>
              <button
                type="button"
                onClick={() => setCardModal(null)}
                aria-label="Tutup kartu"
                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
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
                  <dd className="font-semibold text-[#1f5c43]">TERVERIFIKASI LUNAS (MIDTRANS)</dd>
                </div>
              </dl>
            </div>

            <div className="no-print mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={handlePrintCard}
                className="button button-primary w-full"
              >
                <Printer size={15} aria-hidden="true" />
                <span>Cetak Kartu Praktikum</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Profile, Phone & Web3 Wallet Modal */}
      {profileOpen && user && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Profil dan Wallet Web3"
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={() => setProfileOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#08243a]">
                  Profil & Wallet Web3
                </h2>
                <p className="text-xs text-slate-500">
                  Alamat wallet digunakan untuk penerbitan sertifikat Soulbound Token (Polygon Amoy).
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup profil"
                onClick={() => setProfileOpen(false)}
                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-700">Nama Lengkap</span>
                <input
                  type="text"
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-[#08243a] focus:border-[#08243a] focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-700">Nomor WhatsApp / HP</span>
                <input
                  type="tel"
                  value={profileForm.phoneNumber}
                  onChange={(e) => setProfileForm({ ...profileForm, phoneNumber: e.target.value })}
                  placeholder="0812xxxxxxxx"
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-[#08243a] focus:border-[#08243a] focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-700">
                  Alamat Wallet Polygon / Ethereum (Opsional)
                </span>
                <input
                  type="text"
                  value={profileForm.walletAddress}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, walletAddress: e.target.value })
                  }
                  placeholder="0x..."
                  className="mono-num h-10 w-full rounded-lg border border-slate-300 px-3 text-xs text-[#08243a] focus:border-[#08243a] focus:outline-none"
                />
              </label>
              <button
                type="button"
                disabled={profileBusy}
                onClick={() => void saveProfile()}
                className="inline-flex min-h-[40px] w-full items-center justify-center rounded-lg bg-[#08243a] px-4 text-xs font-semibold text-white hover:bg-[#103857] disabled:opacity-60"
              >
                {profileBusy ? 'Menyimpan…' : 'Simpan Profil & Wallet'}
              </button>
            </div>

            <div className="mt-6 space-y-3 border-t border-slate-200 pt-5 text-sm">
              <h3 className="font-display text-sm font-bold text-[#08243a]">Ganti Kata Sandi</h3>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-700">
                  Kata Sandi Saat Ini
                </span>
                <input
                  type="password"
                  value={pwForm.oldPassword}
                  onChange={(e) => setPwForm({ ...pwForm, oldPassword: e.target.value })}
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-[#08243a] focus:border-[#08243a] focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-700">
                  Kata Sandi Baru (min. 8 karakter)
                </span>
                <input
                  type="password"
                  value={pwForm.newPassword}
                  onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                  className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-[#08243a] focus:border-[#08243a] focus:outline-none"
                />
              </label>
              <button
                type="button"
                disabled={profileBusy || !pwForm.oldPassword || pwForm.newPassword.length < 8}
                onClick={() => void changePassword()}
                className="inline-flex min-h-[40px] w-full items-center justify-center rounded-lg border border-slate-300 bg-[#F8FAFC] px-4 text-xs font-semibold text-[#08243a] hover:border-[#08243a] disabled:opacity-50"
              >
                Perbarui Kata Sandi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
