'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  Bell,
  BookOpenCheck,
  CalendarDays,
  CalendarPlus,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  CreditCard,
  Download,
  Edit3,
  FileSpreadsheet,
  FileUp,
  History,
  KeyRound,
  LayoutDashboard,
  PlusCircle,
  QrCode,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  X,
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
    meetingUrl?: string;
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

type WorkspaceTab =
  | 'overview'
  | 'attendance'
  | 'modules'
  | 'registrations'
  | 'grading'
  | 'security';

export default function PortalPage() {
  const { user, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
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
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Filters & Inline confirmations
  const [modSearch, setModSearch] = useState('');
  const [modFilterPrk, setModFilterPrk] = useState('ALL');
  const [gradeSearch, setGradeSearch] = useState('');
  const [gradeFilterPrk, setGradeFilterPrk] = useState('ALL');
  const [userSearch, setUserSearch] = useState('');
  const [auditSearch, setAuditSearch] = useState('');

  const [rejectDraftId, setRejectDraftId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [confirmRefundId, setConfirmRefundId] = useState<string | null>(null);
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);
  const [confirmDeleteSessionId, setConfirmDeleteSessionId] = useState<string | null>(null);

  // Inline session edit
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editSes, setEditSes] = useState({ title: '', location: '', duration: '150' });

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
      setLoading(true);
      try {
        const notifRes = await apiFetch('/notifications');
        if (notifRes.ok) {
          const notifData = (await notifRes.json()) as {
            unreadCount?: number;
            notifications?: NotificationItem[];
          };
          setNotifications(notifData.notifications || []);
          setUnreadCount(notifData.unreadCount || 0);
        }
      } catch {
        // Ignore transient notification fetch error
      } finally {
        setLoading(false);
      }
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

  const roleTabs = useMemo(() => {
    if (!user) return [];
    const tabs: Array<{
      id: WorkspaceTab;
      label: string;
      icon: typeof LayoutDashboard;
      badge?: number;
    }> = [{ id: 'overview', label: 'Ringkasan', icon: LayoutDashboard, badge: unreadCount || undefined }];

    tabs.push({ id: 'attendance', label: 'Presensi QR & Sesi', icon: QrCode });

    if (['ASISTEN_LAB', 'DOSEN', 'KEPALA_LAB'].includes(user.role)) {
      tabs.push({ id: 'modules', label: 'Modul Praktikum', icon: FileUp });
    }

    if (['KEPALA_LAB', 'DEKANAT'].includes(user.role)) {
      const pendingRegCount = registrations.filter((r) => r.status === 'PENDING').length;
      tabs.push({
        id: 'registrations',
        label: 'Pendaftaran & Midtrans',
        icon: ClipboardCheck,
        badge: pendingRegCount || undefined,
      });
    }

    if (['DOSEN', 'KEPALA_LAB', 'DEKANAT'].includes(user.role)) {
      tabs.push({ id: 'grading', label: 'Penilaian & Sertifikat', icon: Award });
    }

    tabs.push({ id: 'security', label: 'Akun & Keamanan', icon: KeyRound });
    return tabs;
  }, [user, unreadCount, registrations]);

  useEffect(() => {
    if (roleTabs.length > 0 && !roleTabs.some((t) => t.id === activeTab)) {
      setActiveTab('overview');
    }
  }, [roleTabs, activeTab]);

  async function copyText(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((c) => (c === key ? null : c)), 2000);
    } catch {
      // Clipboard fallback unavailable
    }
  }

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

  async function handleRegistrationDecision(
    id: string,
    action: 'approve' | 'reject',
    reason?: string,
  ) {
    setBusyKey(id);
    setError('');
    setNotice('');
    try {
      const res = await apiFetch(`/registrations/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ action, rejectionReason: reason?.trim() || undefined }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      setRejectDraftId(null);
      setRejectReason('');
      setNotice(
        action === 'approve'
          ? 'Pendaftaran disetujui. Mahasiswa kini dapat membayar melalui Midtrans.'
          : 'Pendaftaran ditolak dan notifikasi dikirim ke mahasiswa.',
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
      setConfirmRevokeId(null);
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

  async function handleUpdateSession(sessionId: string) {
    if (!editSes.title.trim()) return;
    setBusyKey(`upd-ses-${sessionId}`);
    setError('');
    setNotice('');
    try {
      const res = await apiFetch(`/sessions/${sessionId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: editSes.title.trim(),
          location: editSes.location.trim(),
          duration: Number(editSes.duration) || 150,
        }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      setEditingSessionId(null);
      setNotice('Jadwal sesi praktikum berhasil diperbarui.');
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui sesi.');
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
      setConfirmDeleteSessionId(null);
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
      setConfirmRefundId(null);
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
              Dekanat untuk mengakses layanan operasional laboratorium.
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

  // Ergonomic Student Hub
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
            <p>
              Akses cepat menuju registrasi praktikum, pembayaran Midtrans & Kartu Praktikum, jadwal
              presensi QR, serta verifikasi sertifikat PQC.
            </p>
          </div>
          <div className="subpage-symbol">
            <BookOpenCheck size={28} aria-hidden="true" />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/registrasi"
            className="portal-card group flex flex-col justify-between transition-colors hover:border-[#08243a]"
          >
            <div>
              <span className="eyebrow">01 · Daftar</span>
              <h2 className="mt-2 font-display text-lg font-bold text-[#08243a] group-hover:text-[#e53b27]">
                Registrasi Praktikum
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Cari rumpun lab, periksa sisa kuota ruang, dan ajukan pendaftaran.
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#08243a]">
              Buka registrasi <ArrowRight size={13} aria-hidden="true" />
            </span>
          </Link>

          <Link
            href="/cek-status"
            className="portal-card group flex flex-col justify-between transition-colors hover:border-[#08243a]"
          >
            <div>
              <span className="eyebrow">02 · Tagihan & Nilai</span>
              <h2 className="mt-2 font-display text-lg font-bold text-[#08243a] group-hover:text-[#e53b27]">
                Status, Midtrans & Kartu
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Bayar via Snap / VA BNI / QRIS, cetak Kartu Praktikum, dan pantau nilai.
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#08243a]">
              Cek status <ArrowRight size={13} aria-hidden="true" />
            </span>
          </Link>

          <Link
            href="/jadwal"
            className="portal-card group flex flex-col justify-between transition-colors hover:border-[#08243a]"
          >
            <div>
              <span className="eyebrow">03 · Laboratorium</span>
              <h2 className="mt-2 font-display text-lg font-bold text-[#08243a] group-hover:text-[#e53b27]">
                Jadwal & Presensi QR
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Pindai QR kehadiran asisten lab dan unduh modul SHA3-256.
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#08243a]">
              Lihat jadwal <ArrowRight size={13} aria-hidden="true" />
            </span>
          </Link>

          <Link
            href="/sertifikat"
            className="portal-card group flex flex-col justify-between transition-colors hover:border-[#08243a]"
          >
            <div>
              <span className="eyebrow">04 · Kredensial</span>
              <h2 className="mt-2 font-display text-lg font-bold text-[#08243a] group-hover:text-[#e53b27]">
                Verifikasi Sertifikat PQC
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Uji keaslian file sertifikat dan unduh kredensial ML-DSA-87 + SBT.
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#08243a]">
              Periksa sertifikat <ArrowRight size={13} aria-hidden="true" />
            </span>
          </Link>
        </div>

        {notifications.length > 0 && (
          <section className="portal-card mt-6">
            <div className="portal-card-title">
              <span className="inline-flex items-center gap-2">
                <Bell size={16} className="text-[#e53b27]" aria-hidden="true" />
                Notifikasi Terbaru {unreadCount > 0 ? `(${unreadCount} belum dibaca)` : ''}
              </span>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => void markAllNotificationsRead()}
                  className="text-xs font-semibold text-[#e53b27] hover:underline"
                >
                  Tandai semua dibaca
                </button>
              )}
            </div>
            <div className="mt-3 divide-y divide-slate-100 text-xs">
              {notifications.slice(0, 5).map((n) => (
                <div key={n.id} className={`py-2.5 ${n.read ? 'opacity-65' : ''}`}>
                  <strong className="font-semibold text-[#08243a]">{n.title}</strong>
                  <p className="text-slate-600">{n.message}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  // Computed KPI metrics & filtered lists for staff workspace
  const pendingApprovalCount = registrations.filter((r) => r.status === 'PENDING').length;
  const activeParticipantCount = registrations.filter((r) =>
    ['ACTIVE', 'PAID', 'COMPLETED'].includes(r.status),
  ).length;
  const issuedCertificateCount = registrations.filter(
    (r) => r.certificate && r.certificate.status === 'VALID',
  ).length;

  const allSessions = practicums.flatMap((p) =>
    (p.sessions || []).map((s) => ({ ...s, practicumCode: p.code, practicumName: p.name })),
  );

  const allModules = practicums.flatMap((p) =>
    (p.modules || []).map((m) => ({ ...m, practicumId: p.id, code: p.code })),
  );

  const filteredModules = allModules.filter((m) => {
    const q = modSearch.trim().toLowerCase();
    const matchPrk = modFilterPrk === 'ALL' || m.practicumId === modFilterPrk;
    const matchQ =
      !q ||
      m.title.toLowerCase().includes(q) ||
      m.fileName.toLowerCase().includes(q) ||
      m.code.toLowerCase().includes(q);
    return matchPrk && matchQ;
  });

  const filteredGradingRows = registrations
    .filter((r) => ['ACTIVE', 'PAID', 'COMPLETED'].includes(r.status))
    .filter((r) => {
      const q = gradeSearch.trim().toLowerCase();
      const matchPrk = gradeFilterPrk === 'ALL' || r.practicumId === gradeFilterPrk;
      const matchQ =
        !q ||
        (r.student?.name || '').toLowerCase().includes(q) ||
        (r.student?.nim || '').toLowerCase().includes(q) ||
        (r.practicum?.code || '').toLowerCase().includes(q);
      return matchPrk && matchQ;
    });

  const filteredUsers = managedUsers.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    return (
      !q ||
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.nim || '').toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q)
    );
  });

  const filteredAuditLogs = auditLogs.filter((l) => {
    const q = auditSearch.trim().toLowerCase();
    return (
      !q ||
      l.action.toLowerCase().includes(q) ||
      l.actorName.toLowerCase().includes(q) ||
      l.details.toLowerCase().includes(q)
    );
  });

  return (
    <div className="portal-subpage !max-w-[1280px]">
      <div className="subpage-kicker">SIPRAM · Portal Kerja ({user.role})</div>
      <div className="subpage-heading">
        <div>
          <span className="eyebrow">{user.name}</span>
          <h1>
            Operasional <span>laboratorium.</span>
          </h1>
          <p>
            Kelola jadwal & presensi QR, modul praktikum, persetujuan pendaftaran, penilaian SIMAK,
            dan sertifikat ML-DSA-87 + Blockchain dari satu ruang kerja terstruktur.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadWorkspace()}
            disabled={loading}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-[#08243a] hover:border-[#08243a]"
          >
            <RefreshCw size={14} className={loading ? 'spin-icon' : ''} aria-hidden="true" />
            <span>Segarkan Data</span>
          </button>
        </div>
      </div>

      {/* 4-KPI Summary Strip */}
      <div className="mb-6 grid grid-cols-2 divide-x divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white lg:grid-cols-4 lg:divide-y-0">
        <div className="p-4 sm:p-5">
          <span className="text-xs font-medium text-slate-500">Menunggu Approval</span>
          <strong className="mono-num mt-1 block font-display text-2xl font-bold text-[#e53b27]">
            {pendingApprovalCount}
          </strong>
        </div>
        <div className="p-4 sm:p-5">
          <span className="text-xs font-medium text-slate-500">Peserta Aktif</span>
          <strong className="mono-num mt-1 block font-display text-2xl font-bold text-[#08243a]">
            {activeParticipantCount}
          </strong>
        </div>
        <div className="p-4 sm:p-5">
          <span className="text-xs font-medium text-slate-500">Sertifikat Terbit</span>
          <strong className="mono-num mt-1 block font-display text-2xl font-bold text-[#1f5c43]">
            {issuedCertificateCount}
          </strong>
        </div>
        <div className="p-4 sm:p-5">
          <span className="text-xs font-medium text-slate-500">Notifikasi Belum Dibaca</span>
          <strong className="mono-num mt-1 block font-display text-2xl font-bold text-[#08243a]">
            {unreadCount}
          </strong>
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

      {/* Responsive Workspace Shell: Horizontal Scroll Tab Bar on Mobile + Sticky Sidebar on Desktop */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        {/* Mobile Tab Strip */}
        <div
          className="flex gap-1.5 overflow-x-auto pb-1 lg:hidden"
          role="tablist"
          aria-label="Navigasi ruang kerja"
        >
          {roleTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex min-h-[42px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#08243a] text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                <Icon size={15} aria-hidden="true" />
                <span>{tab.label}</span>
                {tab.badge ? (
                  <span
                    className={`mono-num rounded px-1.5 py-0.5 text-[11px] font-bold ${
                      active ? 'bg-white/20 text-white' : 'bg-[#e53b27] text-white'
                    }`}
                  >
                    {tab.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Desktop Left Rail Navigation */}
        <aside className="hidden w-60 shrink-0 lg:sticky lg:top-24 lg:block">
          <nav
            className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white"
            aria-label="Menu Ruang Kerja"
          >
            {roleTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex min-h-[46px] w-full items-center justify-between gap-2 px-4 py-3 text-left text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#08243a] text-white'
                      : 'text-slate-700 hover:bg-[#F8FAFC] hover:text-[#08243a]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon size={15} aria-hidden="true" />
                    <span>{tab.label}</span>
                  </span>
                  {tab.badge ? (
                    <span
                      className={`mono-num rounded px-1.5 py-0.5 text-[11px] font-bold ${
                        active ? 'bg-white/20 text-white' : 'bg-[#e53b27] text-white'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Active Workspace Pane */}
        <main className="min-w-0 flex-1 space-y-6">
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <>
              {systemStatus && (
                <section className="portal-card">
                  <div className="portal-card-title">
                    <span>Kesiapan Infrastruktur & Integrasi</span>
                    <ShieldCheck size={18} aria-hidden="true" />
                  </div>
                  <dl className="mt-4 grid gap-4 border-t border-slate-200 pt-4 text-xs sm:grid-cols-2">
                    <div>
                      <dt className="text-slate-500">Kriptografi Pasca-Kuantum</dt>
                      <dd className="mt-1 font-bold text-[#1f5c43]">
                        {systemStatus.pqc.signatureAlgorithm} + {systemStatus.pqc.kemAlgorithm} Aktif
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Penyimpanan Berkas & Modul</dt>
                      <dd className="mt-1 font-bold text-[#1f5c43]">
                        Server Storage Terverifikasi SHA3-256
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Gateway Pembayaran Midtrans</dt>
                      <dd className="mt-1 font-bold text-[#08243a]">
                        {systemStatus.midtrans.configured
                          ? systemStatus.midtrans.isProduction
                            ? 'Production Live'
                            : 'Sandbox Live'
                          : 'Simulasi Sandbox Lokal'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Jangkar Polygon SBT & IPFS</dt>
                      <dd className="mt-1 font-bold text-[#08243a]">
                        {systemStatus.web3.polygonConfigured && systemStatus.web3.ipfsConfigured
                          ? `Live Amoy (Chain ${systemStatus.web3.polygonChainId})`
                          : 'Mode Anchor Deterministik'}
                      </dd>
                    </div>
                  </dl>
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
                      Tandai semua dibaca
                    </button>
                  )}
                </div>
                <div className="mt-3 divide-y divide-slate-100 text-xs">
                  {notifications.length === 0 ? (
                    <p className="py-4 text-slate-500">Belum ada notifikasi baru.</p>
                  ) : (
                    notifications.slice(0, 6).map((n) => (
                      <div key={n.id} className={`py-3 ${n.read ? 'opacity-65' : ''}`}>
                        <div className="flex items-center justify-between gap-2">
                          <strong className="font-semibold text-[#08243a]">{n.title}</strong>
                          <span className="mono-num text-[11px] text-slate-400">
                            {new Date(n.createdAt).toLocaleDateString('id-ID')}
                          </span>
                        </div>
                        <p className="mt-0.5 text-slate-600">{n.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </section>

              {auditLogs.length > 0 && (
                <section className="portal-card">
                  <div className="portal-card-title">
                    <span>Aktivitas Audit Terakhir</span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('security')}
                      className="text-xs font-semibold text-[#e53b27] hover:underline"
                    >
                      Lihat semua audit →
                    </button>
                  </div>
                  <div className="mt-3 divide-y divide-slate-100 text-xs">
                    {auditLogs.slice(0, 5).map((log) => (
                      <div key={log.id} className="flex flex-wrap justify-between gap-2 py-2.5">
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
            </>
          )}

          {/* TAB 2: PRESENSI QR & KELOLA SESI */}
          {activeTab === 'attendance' && (
            <>
              {['ASISTEN_LAB', 'DOSEN', 'KEPALA_LAB'].includes(user.role) && (
                <section className="portal-card">
                  <div className="portal-card-title">
                    <span>Generator QR Presensi Sesi</span>
                    <QrCode size={18} aria-hidden="true" />
                  </div>
                  <form onSubmit={handleGenerateQR} className="mt-4 flex flex-col gap-3 sm:flex-row">
                    <select
                      value={qrSessionId}
                      onChange={(e) => setQrSessionId(e.target.value)}
                      aria-label="Pilih sesi praktikum"
                      className="h-11 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm text-[#08243a]"
                    >
                      {allSessions.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.practicumCode} · Sesi {s.sessionNumber}: {s.title}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      disabled={busyKey === 'qr' || !qrSessionId}
                      className="button button-primary shrink-0"
                    >
                      <span>{busyKey === 'qr' ? 'Membuat QR…' : 'Buat QR Presensi'}</span>
                      <QrCode size={16} aria-hidden="true" />
                    </button>
                  </form>

                  {activeQRs.length > 0 && (
                    <div className="mt-5 grid gap-4 border-t border-slate-200 pt-4 sm:grid-cols-2">
                      {activeQRs.slice(0, 4).map((q) => (
                        <div
                          key={q.id}
                          className="flex items-center gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3"
                        >
                          <img
                            src={q.qrDataUrl}
                            alt={`QR ${q.token}`}
                            className="h-24 w-24 shrink-0 rounded-lg border border-slate-200 bg-white p-1"
                          />
                          <div className="min-w-0 flex-1">
                            <span className="mono-num text-xs font-semibold text-[#e53b27]">
                              {q.practicum?.code} · Sesi {q.session?.sessionNumber}
                            </span>
                            <p className="mono-num mt-0.5 truncate text-sm font-bold text-[#08243a]">
                              {q.token}
                            </p>
                            <p className="text-xs text-slate-500">
                              Berlaku s.d.{' '}
                              {new Date(q.expiresAt).toLocaleTimeString('id-ID', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </p>
                            <button
                              type="button"
                              onClick={() => void copyText(`qr-${q.id}`, q.token)}
                              className="mt-2 inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-[#08243a] hover:border-[#08243a]"
                            >
                              {copiedKey === `qr-${q.id}` ? (
                                <>
                                  <Check size={12} className="text-[#1f5c43]" />
                                  <span>Token Tersalin</span>
                                </>
                              ) : (
                                <>
                                  <Copy size={12} />
                                  <span>Salin Token</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              <section className="portal-card">
                <div className="portal-card-title">
                  <span>Kelola Sesi & Jadwal Praktikum</span>
                  <CalendarPlus size={18} aria-hidden="true" />
                </div>
                <form onSubmit={handleCreateSession} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
                    placeholder="Judul sesi baru (mis. Sesi 3: Pengujian)"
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

                <div className="mt-5 divide-y divide-slate-200 border-t border-slate-200">
                  {allSessions.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-500">
                      Belum ada sesi praktikum terjadwal.
                    </p>
                  ) : (
                    allSessions.map((s) => {
                      const isEditing = editingSessionId === s.id;
                      const isConfirmDel = confirmDeleteSessionId === s.id;
                      return (
                        <div key={s.id} className="py-3 text-xs">
                          {isEditing ? (
                            <div className="grid gap-2 sm:grid-cols-[1.4fr_1fr_90px_auto]">
                              <input
                                value={editSes.title}
                                onChange={(e) => setEditSes({ ...editSes, title: e.target.value })}
                                placeholder="Judul sesi"
                                className="h-9 rounded-md border border-slate-300 px-2.5 text-xs text-[#08243a]"
                              />
                              <input
                                value={editSes.location}
                                onChange={(e) => setEditSes({ ...editSes, location: e.target.value })}
                                placeholder="Lokasi"
                                className="h-9 rounded-md border border-slate-300 px-2.5 text-xs text-[#08243a]"
                              />
                              <input
                                type="number"
                                min={30}
                                max={480}
                                value={editSes.duration}
                                onChange={(e) => setEditSes({ ...editSes, duration: e.target.value })}
                                className="mono-num h-9 rounded-md border border-slate-300 px-2 text-xs text-[#08243a]"
                              />
                              <div className="flex gap-1.5">
                                <button
                                  type="button"
                                  disabled={busyKey === `upd-ses-${s.id}`}
                                  onClick={() => void handleUpdateSession(s.id)}
                                  className="h-9 rounded-md bg-[#1f5c43] px-3 text-xs font-semibold text-white"
                                >
                                  Simpan
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingSessionId(null)}
                                  className="h-9 rounded-md border border-slate-300 px-2.5 text-xs text-slate-600"
                                >
                                  <X size={14} />
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div>
                                <span className="mono-num font-bold text-[#e53b27]">
                                  {s.practicumCode} · Sesi {s.sessionNumber}
                                </span>{' '}
                                <strong className="text-[#08243a]">{s.title}</strong>
                                <p className="mt-0.5 text-slate-500">
                                  <CalendarDays size={12} className="mr-1 inline" aria-hidden="true" />
                                  {new Date(s.scheduledAt).toLocaleDateString('id-ID', {
                                    day: 'numeric',
                                    month: 'short',
                                    year: 'numeric',
                                  })}{' '}
                                  · <span className="mono-num">{s.duration} mnt</span> · {s.location}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingSessionId(s.id);
                                    setEditSes({
                                      title: s.title,
                                      location: s.location,
                                      duration: String(s.duration),
                                    });
                                  }}
                                  className="inline-flex min-h-[32px] items-center gap-1 rounded border border-slate-300 px-2.5 text-xs font-semibold text-[#08243a] hover:border-[#08243a]"
                                >
                                  <Edit3 size={12} aria-hidden="true" /> Ubah
                                </button>
                                {['DOSEN', 'KEPALA_LAB', 'DEKANAT'].includes(user.role) &&
                                  (isConfirmDel ? (
                                    <>
                                      <button
                                        type="button"
                                        disabled={busyKey === `del-ses-${s.id}`}
                                        onClick={() => void handleDeleteSession(s.id)}
                                        className="min-h-[32px] rounded bg-[#b02a37] px-2.5 text-xs font-semibold text-white"
                                      >
                                        Ya, Hapus
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteSessionId(null)}
                                        className="min-h-[32px] rounded border border-slate-300 px-2 text-xs text-slate-600"
                                      >
                                        Batal
                                      </button>
                                    </>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteSessionId(s.id)}
                                      className="inline-flex min-h-[32px] items-center gap-1 rounded border border-red-200 bg-red-50 px-2.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                                    >
                                      <Trash2 size={12} aria-hidden="true" /> Hapus
                                    </button>
                                  ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            </>
          )}

          {/* TAB 3: MODUL PRAKTIKUM */}
          {activeTab === 'modules' && (
            <div className="grid gap-6 lg:grid-cols-[0.95fr_1.15fr]">
              <section className="portal-card">
                <div className="portal-card-title">
                  <span>Unggah Modul Baru (SHA3-256)</span>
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
                    className="button button-primary w-full"
                  >
                    <span>{busyKey === 'module' ? 'Mengunggah…' : 'Simpan Modul'}</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </button>
                </form>
              </section>

              <section className="portal-card">
                <div className="portal-card-title">
                  <span>Pustaka Modul Praktikum ({filteredModules.length})</span>
                </div>
                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <div className="relative flex-1">
                    <Search
                      size={14}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="search"
                      value={modSearch}
                      onChange={(e) => setModSearch(e.target.value)}
                      placeholder="Cari judul atau file modul…"
                      className="h-9 w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3 text-xs text-[#08243a]"
                    />
                  </div>
                  <select
                    value={modFilterPrk}
                    onChange={(e) => setModFilterPrk(e.target.value)}
                    aria-label="Filter mata praktikum modul"
                    className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-[#08243a]"
                  >
                    <option value="ALL">Semua Praktikum</option>
                    {practicums.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mt-4 divide-y divide-slate-200 border-t border-slate-200">
                  {filteredModules.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-500">
                      Belum ada modul yang sesuai filter.
                    </p>
                  ) : (
                    filteredModules.map((m) => (
                      <div key={m.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                        <div className="min-w-0">
                          <span className="mono-num text-[11px] font-semibold text-[#e53b27]">
                            {m.code} · Sesi {m.sessionNumber}
                          </span>
                          <strong className="block truncate text-[#08243a]">{m.title}</strong>
                          <span className="mono-num text-[11px] text-slate-500">
                            {m.fileName} · SHA3 {m.sha3Hash.slice(0, 14)}…
                          </span>
                        </div>
                        <a
                          href={`/api/v1/modules/${encodeURIComponent(m.id)}/download`}
                          download
                          className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 font-semibold text-[#08243a] hover:border-[#08243a]"
                        >
                          <Download size={13} aria-hidden="true" /> Unduh
                        </a>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </div>
          )}

          {/* TAB 4: PENDAFTARAN & MIDTRANS (KEPALA LAB / DEKANAT) */}
          {activeTab === 'registrations' && (
            <>
              <div className="grid gap-6 lg:grid-cols-[1.3fr_0.9fr]">
                <section className="portal-card">
                  <div className="portal-card-title">
                    <span>Antrean Persetujuan Pendaftaran</span>
                    <ClipboardCheck size={18} aria-hidden="true" />
                  </div>
                  <div className="mt-4 divide-y divide-slate-200 border-t border-slate-200">
                    {registrations
                      .filter((r) => r.status === 'PENDING')
                      .map((r) => (
                        <div key={r.id} className="py-4">
                          <div className="flex flex-wrap items-center justify-between gap-4">
                            <div>
                              <span className="mono-num text-xs font-semibold text-[#e53b27]">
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
                                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[#1f5c43] px-3 text-xs font-semibold text-white hover:opacity-90"
                              >
                                <CheckCircle2 size={13} aria-hidden="true" /> Setujui
                              </button>
                              <button
                                type="button"
                                disabled={busyKey === r.id}
                                onClick={() => {
                                  setRejectDraftId(rejectDraftId === r.id ? null : r.id);
                                  setRejectReason('');
                                }}
                                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700 hover:bg-red-100"
                              >
                                <XCircle size={13} aria-hidden="true" /> Tolak
                              </button>
                            </div>
                          </div>

                          {rejectDraftId === r.id && (
                            <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row">
                              <input
                                value={rejectReason}
                                onChange={(e) => setRejectReason(e.target.value)}
                                placeholder="Tulis alasan penolakan (opsional)…"
                                className="h-9 flex-1 rounded-md border border-slate-300 px-3 text-xs text-[#08243a]"
                              />
                              <button
                                type="button"
                                disabled={busyKey === r.id}
                                onClick={() =>
                                  void handleRegistrationDecision(r.id, 'reject', rejectReason)
                                }
                                className="h-9 rounded-md bg-[#b02a37] px-3 text-xs font-semibold text-white"
                              >
                                Konfirmasi Tolak
                              </button>
                            </div>
                          )}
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
                      Program Studi
                      <input
                        required
                        value={newPrk.department}
                        onChange={(e) => setNewPrk({ ...newPrk, department: e.target.value })}
                        placeholder="Teknik Informatika"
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
                      className="button button-primary w-full"
                    >
                      <span>{busyKey === 'new-prk' ? 'Menyimpan…' : 'Buka Praktikum'}</span>
                    </button>
                  </form>
                </section>
              </div>

              <section className="portal-card">
                <div className="portal-card-title">
                  <span>Transaksi Midtrans & Pengembalian Dana ({payments.length})</span>
                  <CreditCard size={18} aria-hidden="true" />
                </div>
                <div className="mt-4 divide-y divide-slate-200 border-t border-slate-200">
                  {payments.length === 0 ? (
                    <p className="py-6 text-xs text-slate-500">Belum ada transaksi Midtrans.</p>
                  ) : (
                    payments.slice(0, 15).map((pay) => (
                      <div
                        key={pay.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                      >
                        <div>
                          <span className="mono-num font-bold text-[#08243a]">
                            {pay.midtransOrderId}
                          </span>{' '}
                          <span className="mono-num text-slate-500">
                            · {pay.method} · Rp {pay.amount.toLocaleString('id-ID')}
                          </span>
                          <p className="mt-0.5 text-slate-500">
                            Status:{' '}
                            <strong
                              className={
                                pay.status === 'SUCCESS'
                                  ? 'text-[#1f5c43]'
                                  : pay.status === 'REFUNDED'
                                    ? 'text-amber-700'
                                    : 'text-[#08243a]'
                              }
                            >
                              {pay.status}
                            </strong>
                            {pay.refundReason ? ` · ${pay.refundReason}` : ''}
                          </p>
                        </div>

                        {pay.status === 'SUCCESS' &&
                          (confirmRefundId === pay.id ? (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={busyKey === `ref-${pay.id}`}
                                onClick={() => void handleRefundPayment(pay.id)}
                                className="min-h-[34px] rounded-lg bg-[#b02a37] px-3 text-xs font-semibold text-white"
                              >
                                Ya, Proses Refund
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmRefundId(null)}
                                className="min-h-[34px] rounded-lg border border-slate-300 px-2.5 text-xs font-semibold text-slate-600"
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmRefundId(pay.id)}
                              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                            >
                              <RotateCcw size={13} aria-hidden="true" />
                              <span>Refund Midtrans</span>
                            </button>
                          ))}
                      </div>
                    ))
                  )}
                </div>
              </section>
            </>
          )}

          {/* TAB 5: PENILAIAN SIMAK & SERTIFIKAT PQC+SBT */}
          {activeTab === 'grading' && (
            <section className="portal-card">
              <div className="portal-card-title">
                <span>Penilaian SIMAK, Verifikasi Berjenjang & Sertifikat PQC + SBT</span>
                <a
                  href="/api/v1/grades/export"
                  download
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 text-xs font-semibold text-[#08243a] hover:border-[#08243a]"
                >
                  <FileSpreadsheet size={14} aria-hidden="true" />
                  <span>Ekspor Rekap SIMAK (CSV)</span>
                </a>
              </div>

              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <Search
                    size={14}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="search"
                    value={gradeSearch}
                    onChange={(e) => setGradeSearch(e.target.value)}
                    placeholder="Cari nama mahasiswa, NIM, atau kode praktikum…"
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-xs text-[#08243a]"
                  />
                </div>
                <select
                  value={gradeFilterPrk}
                  onChange={(e) => setGradeFilterPrk(e.target.value)}
                  aria-label="Filter praktikum penilaian"
                  className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs text-[#08243a]"
                >
                  <option value="ALL">Semua Mata Praktikum</option>
                  {practicums.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} — {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-4 divide-y divide-slate-200 border-t border-slate-200">
                {filteredGradingRows.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-500">
                    Tidak ada peserta aktif yang sesuai filter.
                  </p>
                ) : (
                  filteredGradingRows.map((r) => {
                    const draft = gradeDrafts[r.id] || { pretest: '85', report: '85', exam: '85' };
                    const isDosenOrKalab = user.role === 'DOSEN' || user.role === 'KEPALA_LAB';
                    const isKalab = user.role === 'KEPALA_LAB';
                    const isDekanat = user.role === 'DEKANAT' || user.role === 'KEPALA_LAB';

                    return (
                      <div key={r.id} className="py-5">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div>
                            <span className="mono-num text-xs font-semibold text-[#e53b27]">
                              {r.practicum?.code} · {r.cardNumber || r.status} · Hadir{' '}
                              {r.attendanceCount}x
                            </span>
                            <h3 className="mt-0.5 font-display text-base font-bold text-[#08243a]">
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
                                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[#08243a] px-3 text-xs font-semibold text-white hover:bg-[#e53b27]"
                              >
                                <Award size={13} aria-hidden="true" />
                                <span className="mono-num">
                                  {r.certificate.id} ({r.certificate.status})
                                </span>
                              </Link>
                              {isDekanat &&
                                r.certificate.status === 'VALID' &&
                                (confirmRevokeId === r.certificate.id ? (
                                  <>
                                    <button
                                      type="button"
                                      disabled={busyKey === `rev-${r.certificate.id}`}
                                      onClick={() => void handleRevokeCertificate(r.certificate!.id)}
                                      className="min-h-[34px] rounded-lg bg-[#b02a37] px-2.5 text-xs font-semibold text-white"
                                    >
                                      Ya, Cabut
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmRevokeId(null)}
                                      className="min-h-[34px] rounded-lg border border-slate-300 px-2.5 text-xs text-slate-600"
                                    >
                                      Batal
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmRevokeId(r.certificate!.id)}
                                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                                  >
                                    <ShieldAlert size={13} aria-hidden="true" /> Cabut
                                  </button>
                                ))}
                            </div>
                          )}
                        </div>

                        <div className="mt-3 flex flex-wrap items-end gap-3 border-t border-slate-200 bg-[#F8FAFC] p-3">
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
                                  className="mono-num mt-1 block h-9 w-20 rounded-md border border-slate-300 bg-white px-2 text-xs"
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
                                  className="mono-num mt-1 block h-9 w-20 rounded-md border border-slate-300 bg-white px-2 text-xs"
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
                                  className="mono-num mt-1 block h-9 w-20 rounded-md border border-slate-300 bg-white px-2 text-xs"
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
                            (r.grade.status === 'KALAB_VERIFIED' ||
                              r.grade.status === 'PUBLISHED') && (
                              <button
                                type="button"
                                disabled={busyKey === `ver-${r.grade.id}`}
                                onClick={() => void handleVerifyGrade(r.grade!.id, 'dekanat')}
                                className="h-9 rounded-lg bg-[#e53b27] px-3.5 text-xs font-semibold text-white hover:bg-[#c82e1c]"
                              >
                                Sahkan Dekanat & Terbitkan Sertifikat
                              </button>
                            )}

                          {isDekanat && r.grade?.isPassed && (
                            <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-2 sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0">
                              <input
                                type="file"
                                accept=".pdf,.png,.jpg,.jpeg"
                                onChange={(e) =>
                                  setSignFileMap({
                                    ...signFileMap,
                                    [r.id]: e.target.files?.[0] || null,
                                  })
                                }
                                className="max-w-[185px] text-xs text-slate-600"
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
                  })
                )}
              </div>
            </section>
          )}

          {/* TAB 6: AKUN, KEAMANAN & JEJAK AUDIT */}
          {activeTab === 'security' && (
            <>
              <section className="portal-card">
                <div className="portal-card-title">
                  <span>Ubah Kata Sandi Akun Saya</span>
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

              {['KEPALA_LAB', 'DEKANAT'].includes(user.role) && managedUsers.length > 0 && (
                <section className="portal-card">
                  <div className="portal-card-title">
                    <span>Kelola Akun Pengguna & Peran ({filteredUsers.length})</span>
                    <Users size={18} aria-hidden="true" />
                  </div>
                  {pendingResets.length > 0 && (
                    <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                      <strong>Permintaan Reset Sandi Menunggu ({pendingResets.length}):</strong>{' '}
                      {pendingResets.map((r) => r.email).join(', ')}
                    </div>
                  )}
                  <div className="relative mt-4">
                    <Search
                      size={14}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="search"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Cari nama, email, NIM, atau peran…"
                      className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-xs text-[#08243a]"
                    />
                  </div>
                  <div className="mt-4 divide-y divide-slate-200 border-t border-slate-200">
                    {filteredUsers.map((u) => (
                      <div
                        key={u.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                      >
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
                              void handleUpdateUser(u.id, {
                                role: e.target.value as ManagedUser['role'],
                              })
                            }
                            aria-label={`Ubah peran ${u.name}`}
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
                            onChange={(e) =>
                              setResetPassMap({ ...resetPassMap, [u.id]: e.target.value })
                            }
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

              {auditLogs.length > 0 && (
                <section className="portal-card">
                  <div className="portal-card-title">
                    <span>Jejak Audit Sistem & Kriptografi ({filteredAuditLogs.length})</span>
                    <History size={18} aria-hidden="true" />
                  </div>
                  <div className="relative mt-4">
                    <Search
                      size={14}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="search"
                      value={auditSearch}
                      onChange={(e) => setAuditSearch(e.target.value)}
                      placeholder="Filter aksi, aktor, atau detail audit…"
                      className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-xs text-[#08243a]"
                    />
                  </div>
                  <div className="mt-4 divide-y divide-slate-100 border-t border-slate-200">
                    {filteredAuditLogs.slice(0, 30).map((log) => (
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
            </>
          )}
        </main>
      </div>
    </div>
  );
}
