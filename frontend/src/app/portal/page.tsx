'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  Bell,
  CalendarPlus,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  Download,
  FileSpreadsheet,
  FileUp,
  History,
  KeyRound,
  PlusCircle,
  QrCode,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { apiFetch, readApiError } from '@/lib/api';
import { useAuth } from '@/components/AuthProvider';

type PracticumOption = {
  id: string;
  code: string;
  name: string;
  department: string;
  rumpun: string;
  fee: number;
  quota: number;
  sessions?: Array<{
    id: string;
    practicumId: string;
    sessionNumber: number;
    title: string;
    scheduledAt: string;
    duration: number;
    location: string;
    isOnline: boolean;
  }>;
  modules?: Array<{
    id: string;
    sessionNumber: number;
    title: string;
    fileName: string;
    sha3Hash: string;
    ipfsHash: string;
  }>;
  _count?: { registrations: number };
};

type StaffRegistration = {
  id: string;
  practicumId: string;
  userId: string;
  status: string;
  cardNumber?: string;
  registeredAt: string;
  student: { id: string; name: string; nim?: string; email: string } | null;
  practicum: { id: string; code: string; name: string } | null;
  grade: {
    id: string;
    pretestScore: number;
    reportScore: number;
    examScore: number;
    finalScore: number;
    letterGrade: string;
    isPassed: boolean;
    status: string;
  } | null;
  certificate: {
    id: string;
    tokenId: string;
    status: string;
    pqcAlgorithm: string;
    documentSha3Hash: string;
  } | null;
  attendanceCount: number;
};

type ActiveQR = {
  id: string;
  sessionId: string;
  token: string;
  expiresAt: string;
  qrDataUrl: string;
  session: { title: string; sessionNumber: number } | null;
  practicum: { code: string; name: string } | null;
};

type AuditLog = {
  id: string;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  createdAt: string;
};

type PaymentItem = {
  id: string;
  registrationId: string;
  userId: string;
  amount: number;
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'EXPIRED' | 'REFUNDED';
  method: string;
  provider?: string;
  midtransOrderId: string;
  createdAt: string;
  paidAt?: string;
  refundReason?: string;
};

type ManagedUser = {
  id: string;
  name: string;
  email: string;
  nim?: string;
  nip?: string;
  role: 'KEPALA_LAB' | 'DEKANAT' | 'DOSEN' | 'ASISTEN_LAB' | 'MAHASISWA';
  isActive: boolean;
};

type PendingReset = {
  id: string;
  userId: string;
  email: string;
  requestedAt: string;
};

type NotificationItem = {
  id: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
};

type SystemStatus = {
  storage: { mode: string; ready: boolean };
  pqc: { ready: boolean; signatureAlgorithm: string; kemAlgorithm: string };
  midtrans: { configured: boolean; isProduction: boolean };
  web3: { ipfsConfigured: boolean; polygonConfigured: boolean; polygonChainId: number };
};

export default function PortalPage() {
  const { user, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [practicums, setPracticums] = useState<PracticumOption[]>([]);
  const [registrations, setRegistrations] = useState<StaffRegistration[]>([]);
  const [activeQRs, setActiveQRs] = useState<ActiveQR[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [managedUsers, setManagedUsers] = useState<ManagedUser[]>([]);
  const [pendingResets, setPendingResets] = useState<PendingReset[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [systemStatus, setSystemStatus] = useState<SystemStatus | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busyKey, setBusyKey] = useState<string | null>(null);

  // Forms state
  const [qrSessionId, setQrSessionId] = useState('');
  const [modPracticumId, setModPracticumId] = useState('');
  const [modTitle, setModTitle] = useState('');
  const [modSessionNum, setModSessionNum] = useState('1');
  const [modFile, setModFile] = useState<File | null>(null);

  const [newPrk, setNewPrk] = useState({
    code: '',
    name: '',
    department: 'Teknik Informatika',
    rumpun: 'ELITS' as 'ELITS' | 'ARSIP' | 'MENTRI' | 'FISKAL',
    quota: '30',
    fee: '150000',
  });

  const [newSes, setNewSes] = useState({
    practicumId: '',
    title: '',
    scheduledAt: '',
    location: 'Lab Terpadu · FT UNKRIS',
    duration: '150',
    isOnline: false,
    meetingUrl: '',
  });

  const [gradeDrafts, setGradeDrafts] = useState<
    Record<string, { pretest: string; report: string; exam: string }>
  >({});

  const [signFileMap, setSignFileMap] = useState<Record<string, File | null>>({});
  const [resetPassMap, setResetPassMap] = useState<Record<string, string>>({});
  const [pwForm, setPwForm] = useState({ oldPassword: '', newPassword: '' });

  const loadWorkspace = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    if (user.role === 'MAHASISWA') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [prkRes, regRes, attRes, notifRes, sysRes] = await Promise.all([
        apiFetch('/practicums'),
        apiFetch('/registrations'),
        apiFetch('/attendance'),
        apiFetch('/notifications'),
        apiFetch('/system/status'),
      ]);

      if (prkRes.ok) {
        const prkData = (await prkRes.json()) as PracticumOption[];
        setPracticums(prkData);
        if (prkData[0]) {
          setModPracticumId((prev) => prev || prkData[0].id);
          setNewSes((prev) => (prev.practicumId ? prev : { ...prev, practicumId: prkData[0].id }));
          const firstSession = prkData.flatMap((p) => p.sessions || [])[0];
          if (firstSession) setQrSessionId((prev) => prev || firstSession.id);
        }
      }

      if (regRes.ok) {
        const regData = (await regRes.json()) as StaffRegistration[];
        setRegistrations(regData);
        const drafts: Record<string, { pretest: string; report: string; exam: string }> = {};
        for (const r of regData) {
          drafts[r.id] = {
            pretest: String(r.grade?.pretestScore ?? 85),
            report: String(r.grade?.reportScore ?? 88),
            exam: String(r.grade?.examScore ?? 86),
          };
        }
        setGradeDrafts(drafts);
      }

      if (attRes.ok) {
        const attData = (await attRes.json()) as { activeQRs?: ActiveQR[] };
        setActiveQRs(attData.activeQRs || []);
      }

      if (notifRes.ok) {
        const notifData = (await notifRes.json()) as {
          unreadCount?: number;
          notifications?: NotificationItem[];
        };
        setNotifications(notifData.notifications || []);
        setUnreadCount(notifData.unreadCount || 0);
      }

      if (sysRes.ok) {
        setSystemStatus(await sysRes.json());
      }

      if (['KEPALA_LAB', 'DEKANAT', 'DOSEN'].includes(user.role)) {
        const audRes = await apiFetch('/audit');
        if (audRes.ok) {
          setAuditLogs(await audRes.json());
        }
      }

      if (['KEPALA_LAB', 'DEKANAT'].includes(user.role)) {
        const [payRes, usrRes] = await Promise.all([apiFetch('/payments'), apiFetch('/users')]);
        if (payRes.ok) {
          const payData = (await payRes.json()) as { payments?: PaymentItem[] };
          setPayments(payData.payments || []);
        }
        if (usrRes.ok) {
          const usrData = (await usrRes.json()) as {
            users?: ManagedUser[];
            pendingResets?: PendingReset[];
          };
          setManagedUsers(usrData.users || []);
          setPendingResets(usrData.pendingResets || []);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data portal kerja.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) {
      void loadWorkspace();
    }
  }, [authLoading, loadWorkspace]);

  async function handleGenerateQR(e: FormEvent) {
    e.preventDefault();
    if (!qrSessionId) return;
    setBusyKey('qr');
    setError('');
    setNotice('');
    try {
      const res = await apiFetch('/attendance', {
        method: 'POST',
        body: JSON.stringify({ action: 'generate-qr', sessionId: qrSessionId, validMinutes: 45 }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      setNotice('QR Presensi sesi berhasil dibuat dan siap dipindai mahasiswa.');
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat QR presensi.');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleUploadModule(e: FormEvent) {
    e.preventDefault();
    if (!modPracticumId || !modTitle.trim()) return;
    setBusyKey('module');
    setError('');
    setNotice('');
    try {
      const formData = new FormData();
      formData.append('practicumId', modPracticumId);
      formData.append('sessionNumber', modSessionNum);
      formData.append('title', modTitle.trim());
      if (modFile) formData.append('file', modFile);

      const res = await apiFetch('/modules', { method: 'POST', body: formData });
      if (!res.ok) throw new Error(await readApiError(res));
      setModTitle('');
      setModFile(null);
      setNotice('Modul praktikum berhasil diunggah dengan hash integritas SHA3-256.');
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah modul.');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleRegistrationDecision(id: string, action: 'approve' | 'reject') {
    setBusyKey(id);
    setError('');
    setNotice('');
    try {
      const res = await apiFetch(`/registrations/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ action }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      setNotice(
        action === 'approve'
          ? 'Pendaftaran disetujui. Mahasiswa kini dapat membayar VA BNI / QRIS.'
          : 'Pendaftaran ditolak.',
      );
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui pendaftaran.');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleCreatePracticum(e: FormEvent) {
    e.preventDefault();
    setBusyKey('new-prk');
    setError('');
    setNotice('');
    try {
      const res = await apiFetch('/practicums', {
        method: 'POST',
        body: JSON.stringify({
          code: newPrk.code,
          name: newPrk.name,
          department: newPrk.department,
          rumpun: newPrk.rumpun,
          quota: Number(newPrk.quota),
          fee: Number(newPrk.fee),
        }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      setNewPrk({ ...newPrk, code: '', name: '' });
      setNotice('Praktikum baru dan Sesi 1 berhasil dibuka.');
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat praktikum.');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleSubmitGrade(regId: string) {
    const draft = gradeDrafts[regId];
    if (!draft) return;
    setBusyKey(`grd-${regId}`);
    setError('');
    setNotice('');
    try {
      const res = await apiFetch('/grades', {
        method: 'POST',
        body: JSON.stringify({
          registrationId: regId,
          pretestScore: Number(draft.pretest),
          reportScore: Number(draft.report),
          examScore: Number(draft.exam),
        }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      setNotice('Nilai berhasil dihitung dan dikirim ke Kepala Lab untuk verifikasi.');
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan nilai.');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleVerifyGrade(gradeId: string, stage: 'kalab' | 'dekanat') {
    setBusyKey(`ver-${gradeId}`);
    setError('');
    setNotice('');
    try {
      const res = await apiFetch('/grades', {
        method: 'PATCH',
        body: JSON.stringify({ gradeId, stage }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      setNotice(
        stage === 'kalab'
          ? 'Nilai terverifikasi Kepala Lab dan diteruskan ke Dekanat.'
          : 'Disahkan Dekanat! Sertifikat ML-DSA-87 + Polygon Amoy SBT otomatis diterbitkan.',
      );
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memverifikasi nilai.');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleSignCertificateFile(reg: StaffRegistration) {
    setBusyKey(`sign-${reg.id}`);
    setError('');
    setNotice('');
    try {
      const formData = new FormData();
      formData.append('practicumId', reg.practicumId);
      formData.append('userId', reg.userId);
      const uploaded = signFileMap[reg.id];
      if (uploaded) {
        formData.append('file', uploaded);
      }

      const res = await apiFetch('/certificates/issue', {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) throw new Error(await readApiError(res));
      setNotice(
        uploaded
          ? `Berkas "${uploaded.name}" di-hash SHA3-256 dan ditandatangani dengan ML-DSA-87.`
          : 'Sertifikat berhasil diterbitkan / ditandatangani ulang dengan ML-DSA-87.',
      );
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menandatangani sertifikat.');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleRevokeCertificate(certId: string) {
    setBusyKey(`rev-${certId}`);
    setError('');
    setNotice('');
    try {
      const res = await apiFetch('/certificates/revoke', {
        method: 'PATCH',
        body: JSON.stringify({
          certificateId: certId,
          reason: 'Dicabut oleh pimpinan Fakultas Teknik melalui Portal Kerja',
        }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      setNotice('Status sertifikat diperbarui menjadi REVOKED dan ditandatangani ulang.');
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mencabut sertifikat.');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleCreateSession(e: FormEvent) {
    e.preventDefault();
    if (!newSes.practicumId || !newSes.title.trim()) return;
    setBusyKey('new-ses');
    setError('');
    setNotice('');
    try {
      const res = await apiFetch('/sessions', {
        method: 'POST',
        body: JSON.stringify({
          practicumId: newSes.practicumId,
          title: newSes.title.trim(),
          scheduledAt: newSes.scheduledAt || undefined,
          location: newSes.location.trim(),
          duration: Number(newSes.duration) || 150,
          isOnline: newSes.isOnline,
          meetingUrl: newSes.meetingUrl.trim() || undefined,
        }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      setNewSes({ ...newSes, title: '', meetingUrl: '' });
      setNotice('Sesi praktikum baru berhasil ditambahkan ke jadwal.');
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menambah sesi praktikum.');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleDeleteSession(sessionId: string) {
    setBusyKey(`del-ses-${sessionId}`);
    setError('');
    setNotice('');
    try {
      const res = await apiFetch(`/sessions/${sessionId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(await readApiError(res));
      setNotice('Sesi praktikum berhasil dihapus dari jadwal.');
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus sesi.');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleRefundPayment(paymentId: string) {
    setBusyKey(`ref-${paymentId}`);
    setError('');
    setNotice('');
    try {
      const res = await apiFetch('/payments', {
        method: 'POST',
        body: JSON.stringify({
          refundPaymentId: paymentId,
          refundReason: 'Pengembalian dana biaya praktikum oleh Kepala Lab/Dekanat',
        }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      setNotice('Refund pembayaran berhasil diproses dan notifikasi dikirim ke mahasiswa.');
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses refund.');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleUpdateUser(
    targetUserId: string,
    patch: { role?: ManagedUser['role']; isActive?: boolean; resetPassword?: string },
  ) {
    setBusyKey(`usr-${targetUserId}`);
    setError('');
    setNotice('');
    try {
      const res = await apiFetch('/users', {
        method: 'PATCH',
        body: JSON.stringify({ userId: targetUserId, ...patch }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      if (patch.resetPassword) {
        setResetPassMap((prev) => ({ ...prev, [targetUserId]: '' }));
      }
      setNotice('Perubahan akun pengguna berhasil disimpan.');
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui akun pengguna.');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleChangeOwnPassword(e: FormEvent) {
    e.preventDefault();
    setBusyKey('own-pw');
    setError('');
    setNotice('');
    try {
      const res = await apiFetch('/auth/password', {
        method: 'POST',
        body: JSON.stringify(pwForm),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      setPwForm({ oldPassword: '', newPassword: '' });
      setNotice('Kata sandi akun Anda berhasil diperbarui.');
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah kata sandi.');
    } finally {
      setBusyKey(null);
    }
  }

  async function markAllNotificationsRead() {
    await apiFetch('/notifications', {
      method: 'PATCH',
      body: JSON.stringify({ markAllRead: true }),
    });
    await loadWorkspace();
  }

  if (authLoading || loading) {
    return (
      <div className="portal-subpage">
        <p className="loading-copy">Memuat Portal Kerja SIPRAM…</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="portal-subpage">
        <div className="portal-card">
          <div className="empty-state">
            <ShieldCheck size={24} aria-hidden="true" />
            <h1>Masuk ke Portal Kerja</h1>
            <p>
              Silakan masuk menggunakan akun Mahasiswa, Asisten Lab, Dosen, Kepala Lab, atau
              Dekanat untuk mengakses fitur operasional.
            </p>
            <Link href="/login" className="button button-primary">
              <span>Masuk Sekarang</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (user.role === 'MAHASISWA') {
    return (
      <div className="portal-subpage">
        <div className="subpage-kicker">SIPRAM · Portal Mahasiswa</div>
        <div className="subpage-heading">
          <div>
            <span className="eyebrow">Halo, {user.name}</span>
            <h1>
              Portal <span>mahasiswa.</span>
            </h1>
            <p>Akses cepat menuju pendaftaran praktikum, jadwal sesi, presensi QR, dan sertifikat.</p>
          </div>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          <Link href="/registrasi" className="portal-card block hover:border-[#08243a]">
            <span className="eyebrow">01 · Daftar</span>
            <h2 className="mt-2 font-display text-xl font-bold text-[#08243a]">Registrasi Praktikum</h2>
            <p className="mt-1 text-sm text-slate-600">Pilih mata praktikum aktif & cek kuota.</p>
          </Link>
          <Link href="/cek-status" className="portal-card block hover:border-[#08243a]">
            <span className="eyebrow">02 · Tagihan & Nilai</span>
            <h2 className="mt-2 font-display text-xl font-bold text-[#08243a]">Status, VA & Kartu</h2>
            <p className="mt-1 text-sm text-slate-600">
              Bayar VA BNI/QRIS, cetak Kartu Praktikum, dan pantau pengesahan nilai.
            </p>
          </Link>
          <Link href="/jadwal" className="portal-card block hover:border-[#08243a]">
            <span className="eyebrow">03 · Laboratorium</span>
            <h2 className="mt-2 font-display text-xl font-bold text-[#08243a]">Jadwal & Presensi QR</h2>
            <p className="mt-1 text-sm text-slate-600">Isi token kehadiran & unduh modul SHA3-256.</p>
          </Link>
        </div>
      </div>
    );
  }

  const allSessions = practicums.flatMap((p) =>
    (p.sessions || []).map((s) => ({ ...s, practicumCode: p.code, practicumName: p.name })),
  );

  return (
    <div className="portal-subpage">
      <div className="subpage-kicker">SIPRAM · Portal Kerja ({user.role})</div>
      <div className="subpage-heading">
        <div>
          <span className="eyebrow">{user.name}</span>
          <h1>
            Operasional <span>laboratorium.</span>
          </h1>
          <p>
            Kelola presensi QR, modul praktikum, penilaian SIMAK, pengesahan berjenjang, dan
            sertifikat ML-DSA-87 + Blockchain.
          </p>
        </div>
        <div className="subpage-symbol">
          <ShieldCheck size={28} aria-hidden="true" />
        </div>
      </div>

      {error && (
        <div className="form-alert mb-5" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="form-success mb-5" role="status">
          {notice}
        </div>
      )}

      {/* STATUS INTEGRASI & NOTIFIKASI STAF */}
      {(systemStatus || notifications.length > 0) && (
        <div className="mb-8 grid gap-6 lg:grid-cols-2">
          {systemStatus && (
            <section className="portal-card">
              <div className="portal-card-title">
                <span>Kesiapan Infrastruktur & Integrasi</span>
                <ShieldCheck size={18} aria-hidden="true" />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-2.5">
                  <span className="text-slate-500">Kriptografi PQC</span>
                  <strong className="mt-0.5 block text-[#1f5c43]">
                    {systemStatus.pqc.signatureAlgorithm} Aktif
                  </strong>
                </div>
                <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-2.5">
                  <span className="text-slate-500">Berkas Fisik Modul</span>
                  <strong className="mt-0.5 block text-[#1f5c43]">Penyimpanan Server Aktif</strong>
                </div>
                <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-2.5">
                  <span className="text-slate-500">Midtrans Gateway</span>
                  <strong className="mt-0.5 block text-[#08243a]">
                    {systemStatus.midtrans.configured
                      ? systemStatus.midtrans.isProduction
                        ? 'Production Live'
                        : 'Sandbox Live'
                      : 'Simulasi Sandbox Lokal'}
                  </strong>
                </div>
                <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-2.5">
                  <span className="text-slate-500">Polygon SBT & IPFS</span>
                  <strong className="mt-0.5 block text-[#08243a]">
                    {systemStatus.web3.polygonConfigured && systemStatus.web3.ipfsConfigured
                      ? `Live Amoy (${systemStatus.web3.polygonChainId})`
                      : 'Mode Anchor Deterministik'}
                  </strong>
                </div>
              </div>
            </section>
          )}

          <section className="portal-card">
            <div className="portal-card-title">
              <span className="inline-flex items-center gap-2">
                <Bell size={16} className="text-[#e53b27]" aria-hidden="true" />
                Notifikasi Masuk {unreadCount > 0 ? `(${unreadCount} baru)` : ''}
              </span>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => void markAllNotificationsRead()}
                  className="text-xs font-semibold text-[#e53b27] hover:underline"
                >
                  Tandai dibaca
                </button>
              )}
            </div>
            <div className="mt-3 divide-y divide-slate-100 text-xs">
              {notifications.length === 0 ? (
                <p className="py-3 text-slate-500">Belum ada notifikasi baru.</p>
              ) : (
                notifications.slice(0, 3).map((n) => (
                  <div key={n.id} className="py-2">
                    <strong className="text-[#08243a]">
                      {!n.read && <span className="mr-1.5 text-[#e53b27]">●</span>}
                      {n.title}
                    </strong>
                    <p className="text-slate-600">{n.message}</p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      {/* ASISTEN LAB / DOSEN / KEPALA LAB: QR PRESENSI & UPLOAD MODUL */}
      {['ASISTEN_LAB', 'DOSEN', 'KEPALA_LAB'].includes(user.role) && (
        <div className="mb-8 grid gap-6 lg:grid-cols-2">
          <section className="portal-card">
            <div className="portal-card-title">
              <span>Generator QR Presensi Sesi</span>
              <QrCode size={18} aria-hidden="true" />
            </div>
            <form onSubmit={handleGenerateQR} className="portal-form">
              <label>
                Pilih sesi praktikum
                <select value={qrSessionId} onChange={(e) => setQrSessionId(e.target.value)}>
                  {allSessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.practicumCode} · Sesi {s.sessionNumber}: {s.title}
                    </option>
                  ))}
                </select>
              </label>
              <button type="submit" disabled={busyKey === 'qr'} className="button button-primary">
                <span>{busyKey === 'qr' ? 'Membuat QR…' : 'Buat QR Presensi Baru'}</span>
                <QrCode size={16} aria-hidden="true" />
              </button>
            </form>

            {activeQRs.length > 0 && (
              <div className="mt-5 grid gap-3 border-t border-slate-200 pt-4">
                {activeQRs.slice(0, 2).map((q) => (
                  <div
                    key={q.id}
                    className="flex items-center gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3"
                  >
                    <img
                      src={q.qrDataUrl}
                      alt={`QR ${q.token}`}
                      className="h-24 w-24 shrink-0 rounded-lg border border-slate-200 bg-white p-1"
                    />
                    <div className="min-w-0">
                      <span className="mono-num text-[11px] font-semibold text-[#e53b27]">
                        {q.practicum?.code} · Sesi {q.session?.sessionNumber}
                      </span>
                      <p className="mono-num truncate text-sm font-bold text-[#08243a]">
                        {q.token}
                      </p>
                      <p className="text-xs text-slate-500">
                        Berlaku s.d.{' '}
                        {new Date(q.expiresAt).toLocaleTimeString('id-ID', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="portal-card">
            <div className="portal-card-title">
              <span>Unggah Modul Praktikum (SHA3-256)</span>
              <FileUp size={18} aria-hidden="true" />
            </div>
            <form onSubmit={handleUploadModule} className="portal-form">
              <label>
                Mata praktikum
                <select
                  value={modPracticumId}
                  onChange={(e) => setModPracticumId(e.target.value)}
                >
                  {practicums.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} — {p.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-3 gap-3">
                <label className="col-span-1">
                  Sesi ke-
                  <input
                    type="number"
                    min={1}
                    value={modSessionNum}
                    onChange={(e) => setModSessionNum(e.target.value)}
                  />
                </label>
                <label className="col-span-2">
                  Judul modul
                  <input
                    required
                    value={modTitle}
                    onChange={(e) => setModTitle(e.target.value)}
                    placeholder="Contoh: Modul 03 REST API"
                  />
                </label>
              </div>
              <label>
                Berkas modul (PDF / DOCX / TXT / Gambar, maks. 5 MB)
                <input
                  type="file"
                  accept=".pdf,.docx,.txt,.png,.jpg,.jpeg"
                  onChange={(e) => setModFile(e.target.files?.[0] || null)}
                  className="pt-2.5 text-xs"
                />
              </label>
              <button
                type="submit"
                disabled={busyKey === 'module'}
                className="button button-primary"
              >
                <span>{busyKey === 'module' ? 'Mengunggah…' : 'Simpan Modul'}</span>
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            </form>

            {practicums.flatMap((p) => p.modules || []).length > 0 && (
              <div className="mt-5 divide-y divide-slate-200 border-t border-slate-200 pt-3">
                {practicums
                  .flatMap((p) => (p.modules || []).map((m) => ({ ...m, code: p.code })))
                  .slice(0, 4)
                  .map((m) => (
                    <div key={m.id} className="flex items-center justify-between gap-3 py-2 text-xs">
                      <div className="min-w-0">
                        <strong className="block truncate text-[#08243a]">
                          {m.code} · {m.title}
                        </strong>
                        <span className="mono-num text-[11px] text-slate-500">{m.fileName}</span>
                      </div>
                      <a
                        href={`/api/v1/modules/${encodeURIComponent(m.id)}/download`}
                        download
                        className="inline-flex shrink-0 items-center gap-1 rounded border border-slate-300 px-2.5 py-1 font-semibold text-[#08243a] hover:border-[#08243a]"
                      >
                        <Download size={12} aria-hidden="true" /> Unduh
                      </a>
                    </div>
                  ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* KELOLA SESI & JADWAL PRAKTIKUM */}
      {['ASISTEN_LAB', 'DOSEN', 'KEPALA_LAB', 'DEKANAT'].includes(user.role) && (
        <section className="portal-card mb-8">
          <div className="portal-card-title">
            <span>Kelola Sesi & Jadwal Praktikum</span>
            <CalendarPlus size={18} aria-hidden="true" />
          </div>
          <form onSubmit={handleCreateSession} className="mt-4 grid gap-3 md:grid-cols-4">
            <select
              value={newSes.practicumId}
              onChange={(e) => setNewSes({ ...newSes, practicumId: e.target.value })}
              className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-[#08243a]"
            >
              {practicums.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </option>
              ))}
            </select>
            <input
              required
              value={newSes.title}
              onChange={(e) => setNewSes({ ...newSes, title: e.target.value })}
              placeholder="Judul Sesi Baru (mis. Sesi 3: Pengujian Load)"
              className="h-10 rounded-lg border border-slate-300 px-3 text-xs text-[#08243a]"
            />
            <input
              value={newSes.location}
              onChange={(e) => setNewSes({ ...newSes, location: e.target.value })}
              placeholder="Ruang Lab / Lokasi"
              className="h-10 rounded-lg border border-slate-300 px-3 text-xs text-[#08243a]"
            />
            <button
              type="submit"
              disabled={busyKey === 'new-ses'}
              className="button button-primary h-10 justify-center text-xs"
            >
              <span>{busyKey === 'new-ses' ? 'Menyimpan…' : 'Tambah Sesi'}</span>
              <PlusCircle size={14} aria-hidden="true" />
            </button>
          </form>

          <div className="mt-4 divide-y divide-slate-100">
            {allSessions.slice(0, 8).map((s) => (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-xs">
                <div>
                  <span className="mono-num font-bold text-[#e53b27]">
                    {s.practicumCode} · Sesi {s.sessionNumber}
                  </span>{' '}
                  <strong className="text-[#08243a]">{s.title}</strong>
                  <span className="ml-2 text-slate-500">
                    ({s.location} · {new Date(s.scheduledAt).toLocaleDateString('id-ID')})
                  </span>
                </div>
                {['DOSEN', 'KEPALA_LAB', 'DEKANAT'].includes(user.role) && (
                  <button
                    type="button"
                    disabled={busyKey === `del-ses-${s.id}`}
                    onClick={() => void handleDeleteSession(s.id)}
                    className="inline-flex items-center gap-1 rounded border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100"
                  >
                    <Trash2 size={12} aria-hidden="true" /> Hapus
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* KEPALA LAB: PERSETUJUAN PENDAFTARAN & BUKA PRAKTIKUM BARU */}
      {['KEPALA_LAB', 'DEKANAT'].includes(user.role) && (
        <div className="mb-8 grid gap-6 lg:grid-cols-3">
          <section className="portal-card lg:col-span-2">
            <div className="portal-card-title">
              <span>Persetujuan Pendaftaran Mahasiswa</span>
              <ClipboardCheck size={18} aria-hidden="true" />
            </div>
            <div className="mt-4 divide-y divide-slate-200">
              {registrations
                .filter((r) => r.status === 'PENDING')
                .map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-wrap items-center justify-between gap-4 py-3.5"
                  >
                    <div>
                      <span className="mono-num text-[11px] font-semibold text-[#e53b27]">
                        {r.practicum?.code} · NIM {r.student?.nim || '—'}
                      </span>
                      <h3 className="font-display text-base font-bold text-[#08243a]">
                        {r.student?.name}
                      </h3>
                      <p className="text-xs text-slate-500">{r.practicum?.name}</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busyKey === r.id}
                        onClick={() => void handleRegistrationDecision(r.id, 'approve')}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#1f5c43] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                      >
                        <CheckCircle2 size={13} aria-hidden="true" /> Setujui
                      </button>
                      <button
                        type="button"
                        disabled={busyKey === r.id}
                        onClick={() => void handleRegistrationDecision(r.id, 'reject')}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                      >
                        <XCircle size={13} aria-hidden="true" /> Tolak
                      </button>
                    </div>
                  </div>
                ))}
              {registrations.filter((r) => r.status === 'PENDING').length === 0 && (
                <p className="py-6 text-sm text-slate-500">
                  Tidak ada pendaftaran berstatus menunggu persetujuan saat ini.
                </p>
              )}
            </div>
          </section>

          <section className="portal-card">
            <div className="portal-card-title">
              <span>Buka Praktikum Baru</span>
              <PlusCircle size={18} aria-hidden="true" />
            </div>
            <form onSubmit={handleCreatePracticum} className="portal-form">
              <label>
                Kode mata praktikum
                <input
                  required
                  value={newPrk.code}
                  onChange={(e) => setNewPrk({ ...newPrk, code: e.target.value })}
                  placeholder="IF308"
                />
              </label>
              <label>
                Nama praktikum
                <input
                  required
                  value={newPrk.name}
                  onChange={(e) => setNewPrk({ ...newPrk, name: e.target.value })}
                  placeholder="Keamanan Siber"
                />
              </label>
              <label>
                Rumpun Lab
                <select
                  value={newPrk.rumpun}
                  onChange={(e) =>
                    setNewPrk({
                      ...newPrk,
                      rumpun: e.target.value as 'ELITS' | 'ARSIP' | 'MENTRI' | 'FISKAL',
                    })
                  }
                >
                  <option value="ELITS">ELITS (Elektro & Informatika)</option>
                  <option value="ARSIP">ARSIP (Arsitektur & Sipil)</option>
                  <option value="MENTRI">MENTRI (Mesin & Industri)</option>
                  <option value="FISKAL">FISKAL (Fisika & Material)</option>
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label>
                  Kuota
                  <input
                    type="number"
                    min={5}
                    value={newPrk.quota}
                    onChange={(e) => setNewPrk({ ...newPrk, quota: e.target.value })}
                  />
                </label>
                <label>
                  Biaya (Rp)
                  <input
                    type="number"
                    min={0}
                    value={newPrk.fee}
                    onChange={(e) => setNewPrk({ ...newPrk, fee: e.target.value })}
                  />
                </label>
              </div>
              <button
                type="submit"
                disabled={busyKey === 'new-prk'}
                className="button button-primary"
              >
                <span>{busyKey === 'new-prk' ? 'Menyimpan…' : 'Buka Praktikum'}</span>
              </button>
            </form>
          </section>
        </div>
      )}

      {/* DOSEN / KEPALA LAB / DEKANAT: PENILAIAN SIMAK -> VERIFIKASI BERJENJANG -> SERTIFIKAT PQC+SBT */}
      {['DOSEN', 'KEPALA_LAB', 'DEKANAT'].includes(user.role) && (
        <section className="portal-card mb-8">
          <div className="portal-card-title">
            <span>Penilaian SIMAK, Verifikasi Berjenjang & Penerbitan Sertifikat PQC + SBT</span>
            <div className="flex items-center gap-3">
              <a
                href="/api/v1/grades/export"
                download
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#08243a] hover:border-[#08243a]"
              >
                <FileSpreadsheet size={14} aria-hidden="true" />
                <span>Ekspor Rekap SIMAK (CSV)</span>
              </a>
              <Award size={18} aria-hidden="true" />
            </div>
          </div>
          <div className="mt-4 divide-y divide-slate-200">
            {registrations
              .filter((r) => ['ACTIVE', 'PAID', 'COMPLETED'].includes(r.status))
              .map((r) => {
                const draft = gradeDrafts[r.id] || { pretest: '85', report: '85', exam: '85' };
                const isDosenOrKalab = user.role === 'DOSEN' || user.role === 'KEPALA_LAB';
                const isKalab = user.role === 'KEPALA_LAB';
                const isDekanat = user.role === 'DEKANAT' || user.role === 'KEPALA_LAB';

                return (
                  <div key={r.id} className="py-4">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <span className="mono-num text-[11px] font-semibold uppercase tracking-wider text-[#e53b27]">
                          {r.practicum?.code} · {r.cardNumber || r.status} · Hadir {r.attendanceCount}x
                        </span>
                        <h3 className="font-display text-base font-bold text-[#08243a]">
                          {r.student?.name}{' '}
                          <span className="mono-num text-xs font-normal text-slate-500">
                            ({r.student?.nim || r.student?.email})
                          </span>
                        </h3>
                        <p className="text-xs text-slate-500">
                          {r.grade
                            ? `Nilai SIMAK: ${r.grade.finalScore} (${r.grade.letterGrade}) · Tahap: ${r.grade.status}`
                            : 'Belum ada nilai dari Dosen pengampu.'}
                        </p>
                      </div>

                      {r.certificate && (
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/verify/${encodeURIComponent(r.certificate.id)}`}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#08243a] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#e53b27]"
                          >
                            <Award size={13} aria-hidden="true" />
                            <span>
                              {r.certificate.id} ({r.certificate.status})
                            </span>
                          </Link>
                          {isDekanat && r.certificate.status === 'VALID' && (
                            <button
                              type="button"
                              disabled={busyKey === `rev-${r.certificate.id}`}
                              onClick={() => void handleRevokeCertificate(r.certificate!.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                            >
                              <ShieldAlert size={13} aria-hidden="true" /> Cabut
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Input Nilai Dosen */}
                    <div className="mt-3 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
                      {isDosenOrKalab && (
                        <>
                          <label className="text-xs font-semibold text-[#08243a]">
                            Pretest
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={draft.pretest}
                              onChange={(e) =>
                                setGradeDrafts({
                                  ...gradeDrafts,
                                  [r.id]: { ...draft, pretest: e.target.value },
                                })
                              }
                              className="mt-1 block h-9 w-20 rounded-md border border-slate-300 bg-white px-2 text-xs"
                            />
                          </label>
                          <label className="text-xs font-semibold text-[#08243a]">
                            Laporan
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={draft.report}
                              onChange={(e) =>
                                setGradeDrafts({
                                  ...gradeDrafts,
                                  [r.id]: { ...draft, report: e.target.value },
                                })
                              }
                              className="mt-1 block h-9 w-20 rounded-md border border-slate-300 bg-white px-2 text-xs"
                            />
                          </label>
                          <label className="text-xs font-semibold text-[#08243a]">
                            Ujian
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={draft.exam}
                              onChange={(e) =>
                                setGradeDrafts({
                                  ...gradeDrafts,
                                  [r.id]: { ...draft, exam: e.target.value },
                                })
                              }
                              className="mt-1 block h-9 w-20 rounded-md border border-slate-300 bg-white px-2 text-xs"
                            />
                          </label>
                          <button
                            type="button"
                            disabled={busyKey === `grd-${r.id}`}
                            onClick={() => void handleSubmitGrade(r.id)}
                            className="h-9 rounded-lg bg-[#08243a] px-3 text-xs font-semibold text-white hover:bg-[#e53b27]"
                          >
                            {busyKey === `grd-${r.id}` ? 'Menyimpan…' : 'Simpan Nilai SIMAK'}
                          </button>
                        </>
                      )}

                      {isKalab && r.grade && r.grade.status === 'PUBLISHED' && (
                        <button
                          type="button"
                          disabled={busyKey === `ver-${r.grade.id}`}
                          onClick={() => void handleVerifyGrade(r.grade!.id, 'kalab')}
                          className="h-9 rounded-lg bg-[#1f5c43] px-3 text-xs font-semibold text-white hover:opacity-90"
                        >
                          Verifikasi Kepala Lab (Tahap 1)
                        </button>
                      )}

                      {isDekanat &&
                        r.grade &&
                        (r.grade.status === 'KALAB_VERIFIED' || r.grade.status === 'PUBLISHED') && (
                          <button
                            type="button"
                            disabled={busyKey === `ver-${r.grade.id}`}
                            onClick={() => void handleVerifyGrade(r.grade!.id, 'dekanat')}
                            className="h-9 rounded-lg bg-[#e53b27] px-3.5 text-xs font-semibold text-white hover:bg-[#c82e1c]"
                          >
                            Sahkan Dekanat & Terbitkan Sertifikat PQC+SBT
                          </button>
                        )}

                      {/* Upload PDF/Gambar Sertifikat Resmi & Tandatangani ML-DSA-87 */}
                      {isDekanat && r.grade?.isPassed && (
                        <div className="flex flex-wrap items-center gap-2 border-l border-slate-300 pl-3">
                          <input
                            type="file"
                            accept=".pdf,.png,.jpg,.jpeg"
                            onChange={(e) =>
                              setSignFileMap({
                                ...signFileMap,
                                [r.id]: e.target.files?.[0] || null,
                              })
                            }
                            className="max-w-[185px] text-[11px] text-slate-600"
                          />
                          <button
                            type="button"
                            disabled={busyKey === `sign-${r.id}`}
                            onClick={() => void handleSignCertificateFile(r)}
                            className="h-9 rounded-lg border border-[#08243a] bg-white px-3 text-xs font-semibold text-[#08243a] hover:bg-[#08243a] hover:text-white"
                          >
                            {busyKey === `sign-${r.id}`
                              ? 'Menandatangani…'
                              : 'Ikat File PDF + ML-DSA-87'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        </section>
      )}

      {/* TRANSAKSI MIDTRANS & REFUND (KEPALA LAB / DEKANAT) */}
      {['KEPALA_LAB', 'DEKANAT'].includes(user.role) && payments.length > 0 && (
        <section className="portal-card mb-8">
          <div className="portal-card-title">
            <span>Riwayat Pembayaran Midtrans & Pengembalian Dana (Refund)</span>
            <CreditCard size={18} aria-hidden="true" />
          </div>
          <div className="mt-4 divide-y divide-slate-100">
            {payments.slice(0, 10).map((pay) => (
              <div key={pay.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                <div>
                  <span className="mono-num font-bold text-[#08243a]">{pay.midtransOrderId}</span>{' '}
                  <span className="text-slate-500">
                    ({pay.method} · Rp {pay.amount.toLocaleString('id-ID')})
                  </span>
                  <p className="text-slate-500">
                    Status: <strong className="text-[#08243a]">{pay.status}</strong>
                    {pay.refundReason ? ` · ${pay.refundReason}` : ''}
                  </p>
                </div>
                {pay.status === 'SUCCESS' && (
                  <button
                    type="button"
                    disabled={busyKey === `ref-${pay.id}`}
                    onClick={() => void handleRefundPayment(pay.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                  >
                    <RotateCcw size={13} aria-hidden="true" />
                    <span>{busyKey === `ref-${pay.id}` ? 'Memproses…' : 'Refund Midtrans'}</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* KELOLA PENGGUNA, PERAN & RESET KATA SANDI */}
      {['KEPALA_LAB', 'DEKANAT'].includes(user.role) && managedUsers.length > 0 && (
        <section className="portal-card mb-8">
          <div className="portal-card-title">
            <span>Kelola Akun Pengguna, Peran & Permintaan Reset Sandi</span>
            <Users size={18} aria-hidden="true" />
          </div>
          {pendingResets.length > 0 && (
            <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <strong>Permintaan Reset Sandi Menunggu ({pendingResets.length}):</strong>{' '}
              {pendingResets.map((r) => r.email).join(', ')}
            </div>
          )}
          <div className="mt-4 divide-y divide-slate-100">
            {managedUsers.map((u) => (
              <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                <div>
                  <strong className="text-[#08243a]">{u.name}</strong>{' '}
                  <span className="mono-num text-slate-500">({u.email})</span>
                  <p className="text-slate-500">
                    {u.nim ? `NIM ${u.nim} · ` : ''}Status:{' '}
                    <strong className={u.isActive ? 'text-[#1f5c43]' : 'text-red-600'}>
                      {u.isActive ? 'Aktif' : 'Nonaktif'}
                    </strong>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={u.role}
                    disabled={u.id === user.id || busyKey === `usr-${u.id}`}
                    onChange={(e) =>
                      void handleUpdateUser(u.id, { role: e.target.value as ManagedUser['role'] })
                    }
                    className="h-8 rounded border border-slate-300 bg-white px-2 text-xs"
                  >
                    <option value="MAHASISWA">MAHASISWA</option>
                    <option value="ASISTEN_LAB">ASISTEN_LAB</option>
                    <option value="DOSEN">DOSEN</option>
                    <option value="KEPALA_LAB">KEPALA_LAB</option>
                    <option value="DEKANAT">DEKANAT</option>
                  </select>
                  <button
                    type="button"
                    disabled={u.id === user.id || busyKey === `usr-${u.id}`}
                    onClick={() => void handleUpdateUser(u.id, { isActive: !u.isActive })}
                    className="h-8 rounded border border-slate-300 px-2.5 text-xs font-semibold text-[#08243a] hover:border-[#08243a] disabled:opacity-50"
                  >
                    {u.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                  </button>
                  <input
                    type="password"
                    minLength={8}
                    value={resetPassMap[u.id] || ''}
                    onChange={(e) => setResetPassMap({ ...resetPassMap, [u.id]: e.target.value })}
                    placeholder="Sandi baru (min 8)"
                    className="h-8 w-36 rounded border border-slate-300 px-2 text-xs"
                  />
                  <button
                    type="button"
                    disabled={(resetPassMap[u.id] || '').length < 8 || busyKey === `usr-${u.id}`}
                    onClick={() =>
                      void handleUpdateUser(u.id, { resetPassword: resetPassMap[u.id] })
                    }
                    className="h-8 rounded bg-[#08243a] px-2.5 text-xs font-semibold text-white hover:bg-[#e53b27] disabled:opacity-50"
                  >
                    Set Sandi
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* UBAH KATA SANDI AKUN SAYA */}
      <section className="portal-card mb-8">
        <div className="portal-card-title">
          <span>Keamanan Akun — Ganti Kata Sandi</span>
          <KeyRound size={18} aria-hidden="true" />
        </div>
        <form onSubmit={handleChangeOwnPassword} className="mt-4 grid gap-3 sm:grid-cols-3">
          <input
            required
            type="password"
            value={pwForm.oldPassword}
            onChange={(e) => setPwForm({ ...pwForm, oldPassword: e.target.value })}
            placeholder="Kata sandi lama"
            className="h-10 rounded-lg border border-slate-300 px-3 text-xs text-[#08243a]"
          />
          <input
            required
            type="password"
            minLength={8}
            value={pwForm.newPassword}
            onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
            placeholder="Kata sandi baru (min. 8 karakter)"
            className="h-10 rounded-lg border border-slate-300 px-3 text-xs text-[#08243a]"
          />
          <button
            type="submit"
            disabled={busyKey === 'own-pw'}
            className="button button-primary h-10 justify-center text-xs"
          >
            <span>{busyKey === 'own-pw' ? 'Menyimpan…' : 'Simpan Kata Sandi Baru'}</span>
          </button>
        </form>
      </section>

      {/* JEJAK AUDIT (KEPALA LAB / DEKANAT / DOSEN) */}
      {auditLogs.length > 0 && (
        <section className="portal-card">
          <div className="portal-card-title">
            <span>Jejak Audit Sistem & Kriptografi</span>
            <History size={18} aria-hidden="true" />
          </div>
          <div className="mt-4 divide-y divide-slate-100">
            {auditLogs.slice(0, 20).map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
              >
                <div>
                  <span className="mono-num font-bold text-[#e53b27]">{log.action}</span>{' '}
                  <span className="font-semibold text-[#08243a]">({log.actorName})</span>
                  <p className="text-slate-600">{log.details}</p>
                </div>
                <span className="mono-num text-[11px] text-slate-400">
                  {new Date(log.createdAt).toLocaleString('id-ID')}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
