'use client';

import {
  FormEvent,
  Fragment,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Bell,
  BookOpenCheck,
  CalendarDays,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardCheck,
  Copy,
  CreditCard,
  Download,
  Edit3,
  FileDown,
  FileSpreadsheet,
  FileUp,
  History,
  Inbox,
  KeyRound,
  LayoutDashboard,
  PlusCircle,
  QrCode,
  RefreshCw,
  RotateCcw,
  Search,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { apiFetch, readApiError } from '@/lib/api';
import { useAuth } from '@/components/AuthProvider';
import { useToast } from '@/components/ToastProvider';
import { TableSkeleton } from '@/components/Skeleton';
import { FileDropzone } from '@/components/FileDropzone';
import { ConfirmModal } from '@/components/ConfirmModal';
import { PortalAnalyticsPanel, type AnalyticsData } from '@/components/PortalAnalyticsPanel';
import { PortalServicesTab } from '@/components/PortalServicesTab';
import { PortalMfaCard } from '@/components/PortalMfaCard';
import { PortalLiveAttendanceBar } from '@/components/PortalLiveAttendanceBar';
import { PortalBackupCard } from '@/components/PortalBackupCard';

const PAGE_SIZE = 10;

type RumpunCode = 'ELITS' | 'ARSIP' | 'MENTRI' | 'FISKAL';
type PracticumStatus = 'DRAFT' | 'ACTIVE' | 'CLOSED' | 'CANCELLED';

type PracticumOption = {
  id: string;
  code: string;
  name: string;
  description?: string;
  department: string;
  rumpun: RumpunCode;
  credits?: number;
  fee: number;
  quota: number;
  status?: PracticumStatus;
  passingGrade?: number;
  pretestWeight?: number;
  reportWeight?: number;
  examWeight?: number;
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
    description?: string;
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
    feedbackNote?: string;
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

type RosterEntry = {
  registrationId: string;
  userId: string;
  studentName: string;
  nim: string;
  status: 'PRESENT' | 'LATE' | 'ABSENT' | 'UNMARKED';
  scannedAt: string | null;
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
  auth?: { jwtSecretSource: 'env' | 'ephemeral' };
  pqc: {
    ready: boolean;
    signatureAlgorithm: string;
    kemAlgorithm: string;
    keySource?: 'env' | 'ephemeral-runtime';
  };
  midtrans: { configured: boolean; isProduction: boolean };
  web3: { ipfsConfigured: boolean; polygonConfigured: boolean; polygonChainId: number };
};

type WorkspaceTab =
  | 'overview'
  | 'attendance'
  | 'modules'
  | 'registrations'
  | 'grading'
  | 'services'
  | 'security';

const VALID_TABS: WorkspaceTab[] = [
  'overview',
  'attendance',
  'modules',
  'registrations',
  'grading',
  'services',
  'security',
];

type ConfirmDialogState =
  | { kind: 'reject-reg'; id: string; label: string }
  | { kind: 'refund'; id: string; label: string }
  | { kind: 'revoke-cert'; id: string; label: string }
  | { kind: 'delete-practicum'; id: string; label: string }
  | { kind: 'delete-session'; id: string; label: string }
  | { kind: 'delete-module'; id: string; label: string };

function PaginationBar({
  page,
  totalItems,
  pageSize = PAGE_SIZE,
  onChange,
}: {
  page: number;
  totalItems: number;
  pageSize?: number;
  onChange: (next: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= pageSize) return null;
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(totalItems, page * pageSize);

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 text-xs text-slate-600">
      <span className="mono-num">
        Menampilkan {start}–{end} dari {totalItems}
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 font-semibold text-[#08243a] hover:border-[#08243a] disabled:opacity-45"
        >
          <ChevronLeft size={14} aria-hidden="true" /> Sebelumnya
        </button>
        <span className="mono-num px-2 font-semibold text-[#08243a]">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 font-semibold text-[#08243a] hover:border-[#08243a] disabled:opacity-45"
        >
          Berikutnya <ChevronRight size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if ((ch === ',' || ch === ';') && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function PortalWorkspaceInner() {
  const { user, loading: authLoading, refreshUser } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [practicums, setPracticums] = useState<PracticumOption[]>([]);
  const [registrations, setRegistrations] = useState<StaffRegistration[]>([]);
  const [activeQRs, setActiveQRs] = useState<ActiveQR[]>([]);
  const [roster, setRoster] = useState<RosterEntry[]>([]);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [auditIntegrity, setAuditIntegrity] = useState<{
    valid: boolean;
    checkedCount: number;
    chainedCount: number;
    brokenAtId: string | null;
  } | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [selectedRegIds, setSelectedRegIds] = useState<string[]>([]);
  const [selectedGradeIds, setSelectedGradeIds] = useState<string[]>([]);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [managedUsers, setManagedUsers] = useState<ManagedUser[]>([]);
  const [pendingResets, setPendingResets] = useState<PendingReset[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [systemStatus, setSystemStatus] = useState<SystemStatus | null>(null);
  const [loadError, setLoadError] = useState('');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);

  // Filters & Pagination (10 rows per page)
  const [sesPage, setSesPage] = useState(1);
  const [modSearch, setModSearch] = useState('');
  const [modFilterPrk, setModFilterPrk] = useState('ALL');
  const [modPage, setModPage] = useState(1);
  const [prkPage, setPrkPage] = useState(1);
  const [payPage, setPayPage] = useState(1);
  const [gradeSearch, setGradeSearch] = useState('');
  const [gradeFilterPrk, setGradeFilterPrk] = useState('ALL');
  const [gradePage, setGradePage] = useState(1);
  const [expandedGradeId, setExpandedGradeId] = useState<string | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [userPage, setUserPage] = useState(1);
  const [auditSearch, setAuditSearch] = useState('');
  const [auditPage, setAuditPage] = useState(1);

  // Inline edits
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editSes, setEditSes] = useState({ title: '', location: '', duration: '150' });

  const [editingModuleId, setEditingModuleId] = useState<string | null>(null);
  const [editMod, setEditMod] = useState({ title: '', sessionNumber: '1', description: '' });

  const [editingPracticumId, setEditingPracticumId] = useState<string | null>(null);
  const [editPrk, setEditPrk] = useState({
    name: '',
    department: '',
    rumpun: 'ELITS' as RumpunCode,
    credits: '2',
    quota: '30',
    fee: '150000',
    status: 'ACTIVE' as PracticumStatus,
    passingGrade: '60',
    pretestWeight: '0.2',
    reportWeight: '0.4',
    examWeight: '0.4',
  });

  // CSV Grade Import
  const [csvOpen, setCsvOpen] = useState(false);
  const [csvPracticumId, setCsvPracticumId] = useState('');
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvText, setCsvText] = useState('');
  const [csvResult, setCsvResult] = useState<{ updated: number; errors: string[] } | null>(null);

  // Forms state
  const [qrSessionId, setQrSessionId] = useState('');
  const [modPracticumId, setModPracticumId] = useState('');
  const [modTitle, setModTitle] = useState('');
  const [modSessionNum, setModSessionNum] = useState('1');
  const [modDesc, setModDesc] = useState('');
  const [modFile, setModFile] = useState<File | null>(null);

  const [newPrk, setNewPrk] = useState({
    code: '',
    name: '',
    department: 'Teknik Informatika',
    rumpun: 'ELITS' as RumpunCode,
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
    Record<string, { pretest: string; report: string; exam: string; feedbackNote: string }>
  >({});

  const [signFileMap, setSignFileMap] = useState<Record<string, File | null>>({});
  const [resetPassMap, setResetPassMap] = useState<Record<string, string>>({});
  const [pwForm, setPwForm] = useState({ oldPassword: '', newPassword: '' });
  const [profileForm, setProfileForm] = useState({
    name: '',
    phoneNumber: '',
    walletAddress: '',
  });

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || '',
        phoneNumber: user.phoneNumber || '',
        walletAddress: user.walletAddress || '',
      });
    }
  }, [user]);

  // Sync tab from URL query param
  const queryTab = searchParams.get('tab');
  useEffect(() => {
    if (queryTab && VALID_TABS.includes(queryTab as WorkspaceTab)) {
      setActiveTab(queryTab as WorkspaceTab);
    }
  }, [queryTab]);

  const selectTab = useCallback(
    (tab: WorkspaceTab) => {
      setActiveTab(tab);
      router.replace(`/portal?tab=${tab}`, { scroll: false });
    },
    [router],
  );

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
        // Ignore transient notification error on hub
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    setLoadError('');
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
          setCsvPracticumId((prev) => prev || prkData[0].id);
          setNewSes((prev) => (prev.practicumId ? prev : { ...prev, practicumId: prkData[0].id }));
          const firstSession = prkData.flatMap((p) => p.sessions || [])[0];
          if (firstSession) setQrSessionId((prev) => prev || firstSession.id);
        }
      }

      if (regRes.ok) {
        const regData = (await regRes.json()) as StaffRegistration[];
        setRegistrations(regData);
        const drafts: Record<
          string,
          { pretest: string; report: string; exam: string; feedbackNote: string }
        > = {};
        for (const r of regData) {
          drafts[r.id] = {
            pretest: String(r.grade?.pretestScore ?? 85),
            report: String(r.grade?.reportScore ?? 88),
            exam: String(r.grade?.examScore ?? 86),
            feedbackNote: r.grade?.feedbackNote || '',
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
        const [audRes, anlRes] = await Promise.all([apiFetch('/audit'), apiFetch('/analytics')]);
        if (audRes.ok) {
          const audData = (await audRes.json()) as
            | AuditLog[]
            | {
                logs?: AuditLog[];
                integrity?: {
                  valid: boolean;
                  checkedCount: number;
                  chainedCount: number;
                  brokenAtId: string | null;
                };
              };
          if (Array.isArray(audData)) {
            setAuditLogs(audData);
            setAuditIntegrity(null);
          } else {
            setAuditLogs(audData.logs || []);
            setAuditIntegrity(audData.integrity || null);
          }
        }
        if (anlRes.ok) {
          setAnalytics((await anlRes.json()) as AnalyticsData);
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
      const msg = err instanceof Error ? err.message : 'Gagal memuat data portal kerja.';
      setLoadError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [user, showToast]);

  useEffect(() => {
    if (!authLoading) {
      void loadWorkspace();
    }
  }, [authLoading, loadWorkspace]);

  const loadRoster = useCallback(
    async (sessionId: string) => {
      if (!user || user.role === 'MAHASISWA' || !sessionId) {
        setRoster([]);
        return;
      }
      setRosterLoading(true);
      try {
        const res = await apiFetch(`/attendance?sessionId=${encodeURIComponent(sessionId)}`);
        if (res.ok) {
          const data = (await res.json()) as { roster?: RosterEntry[] };
          setRoster(data.roster || []);
        }
      } catch {
        setRoster([]);
      } finally {
        setRosterLoading(false);
      }
    },
    [user],
  );

  useEffect(() => {
    if (user && user.role !== 'MAHASISWA' && qrSessionId && activeTab === 'attendance') {
      void loadRoster(qrSessionId);
    }
  }, [user, qrSessionId, activeTab, loadRoster]);

  const roleTabs = useMemo(() => {
    if (!user) return [];
    const tabs: Array<{
      id: WorkspaceTab;
      label: string;
      icon: typeof LayoutDashboard;
      badge?: number;
    }> = [
      { id: 'overview', label: 'Ringkasan', icon: LayoutDashboard, badge: unreadCount || undefined },
      { id: 'attendance', label: 'Presensi & Sesi', icon: QrCode },
    ];

    if (['ASISTEN_LAB', 'DOSEN', 'KEPALA_LAB', 'DEKANAT'].includes(user.role)) {
      tabs.push({ id: 'modules', label: 'Modul Praktikum', icon: FileUp });
    }

    if (['KEPALA_LAB', 'DEKANAT'].includes(user.role)) {
      const pendingRegCount = registrations.filter((r) => r.status === 'PENDING').length;
      tabs.push({
        id: 'registrations',
        label: 'Pendaftaran & Praktikum',
        icon: ClipboardCheck,
        badge: pendingRegCount || undefined,
      });
    }

    if (['DOSEN', 'KEPALA_LAB', 'DEKANAT'].includes(user.role)) {
      tabs.push({ id: 'grading', label: 'Penilaian & Sertifikat', icon: Award });
    }

    const serviceQueueCount = analytics
      ? analytics.queues.pendingSubmissions +
        analytics.queues.pendingLeaves +
        analytics.queues.openAppeals
      : 0;
    tabs.push({
      id: 'services',
      label: 'Laporan, Izin & Tiket',
      icon: Inbox,
      badge: serviceQueueCount || undefined,
    });

    tabs.push({ id: 'security', label: 'Akun & Keamanan', icon: KeyRound });
    return tabs;
  }, [user, unreadCount, registrations, analytics]);

  useEffect(() => {
    if (roleTabs.length > 0 && !roleTabs.some((t) => t.id === activeTab)) {
      setActiveTab('overview');
    }
  }, [roleTabs, activeTab]);

  async function copyText(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      showToast('Token berhasil disalin ke papan klip.', 'info');
      window.setTimeout(() => setCopiedKey((c) => (c === key ? null : c)), 2000);
    } catch {
      showToast('Gagal menyalin otomatis. Salin token secara manual.', 'error');
    }
  }

  async function handleGenerateQR(e: FormEvent) {
    e.preventDefault();
    if (!qrSessionId) return;
    setBusyKey('qr');
    try {
      const res = await apiFetch('/attendance', {
        method: 'POST',
        body: JSON.stringify({ action: 'generate-qr', sessionId: qrSessionId, validMinutes: 45 }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      showToast('QR Presensi sesi berhasil dibuat dan siap dipindai mahasiswa.', 'success');
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal membuat QR presensi.', 'error');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleMarkAttendance(
    registrationId: string,
    status: 'PRESENT' | 'LATE' | 'ABSENT',
  ) {
    if (!qrSessionId) return;
    setBusyKey(`att-${registrationId}`);
    try {
      const res = await apiFetch('/attendance', {
        method: 'POST',
        body: JSON.stringify({
          action: 'mark',
          sessionId: qrSessionId,
          registrationId,
          status,
        }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      const label =
        status === 'PRESENT' ? 'Hadir' : status === 'LATE' ? 'Terlambat' : 'Absen';
      showToast(`Presensi manual diperbarui: ${label}.`, 'success');
      await loadRoster(qrSessionId);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui presensi.', 'error');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleUploadModule(e: FormEvent) {
    e.preventDefault();
    if (!modPracticumId || !modTitle.trim()) return;
    setBusyKey('module');
    try {
      const formData = new FormData();
      formData.append('practicumId', modPracticumId);
      formData.append('sessionNumber', modSessionNum);
      formData.append('title', modTitle.trim());
      if (modDesc.trim()) formData.append('description', modDesc.trim());
      if (modFile) formData.append('file', modFile);

      const res = await apiFetch('/modules', { method: 'POST', body: formData });
      if (!res.ok) throw new Error(await readApiError(res));
      setModTitle('');
      setModDesc('');
      setModFile(null);
      showToast('Modul praktikum berhasil diunggah dengan hash SHA3-256.', 'success');
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengunggah modul.', 'error');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleUpdateModule(moduleId: string) {
    if (!editMod.title.trim()) return;
    setBusyKey(`upd-mod-${moduleId}`);
    try {
      const res = await apiFetch(`/modules/${moduleId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: editMod.title.trim(),
          sessionNumber: Number(editMod.sessionNumber) || 1,
          description: editMod.description.trim(),
        }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      setEditingModuleId(null);
      showToast('Informasi modul berhasil diperbarui.', 'success');
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui modul.', 'error');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleDeleteModule(moduleId: string) {
    setBusyKey(`del-mod-${moduleId}`);
    try {
      const res = await apiFetch(`/modules/${moduleId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(await readApiError(res));
      setConfirmDialog(null);
      showToast('Modul praktikum berhasil dihapus.', 'success');
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus modul.', 'error');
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
    try {
      const res = await apiFetch(`/registrations/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ action, rejectionReason: reason?.trim() || undefined }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      setConfirmDialog(null);
      showToast(
        action === 'approve'
          ? 'Pendaftaran disetujui. Mahasiswa kini dapat membayar melalui Midtrans.'
          : 'Pendaftaran ditolak dan alasan dikirim ke mahasiswa.',
        action === 'approve' ? 'success' : 'info',
      );
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui pendaftaran.', 'error');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleBulkApproveRegistrations() {
    if (selectedRegIds.length === 0) return;
    setBusyKey('bulk-reg-approve');
    try {
      const res = await apiFetch('/registrations/bulk', {
        method: 'POST',
        body: JSON.stringify({ registrationIds: selectedRegIds, action: 'approve' }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      const data = (await res.json()) as { updated?: number };
      setSelectedRegIds([]);
      showToast(
        `${data.updated ?? selectedRegIds.length} pendaftaran berhasil disetujui massal.`,
        'success',
      );
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyetujui massal.', 'error');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleCreatePracticum(e: FormEvent) {
    e.preventDefault();
    setBusyKey('new-prk');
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
      showToast('Praktikum baru dan Sesi 1 berhasil dibuka.', 'success');
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal membuat praktikum.', 'error');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleUpdatePracticum(practicumId: string) {
    if (!editPrk.name.trim()) return;
    setBusyKey(`upd-prk-${practicumId}`);
    try {
      const res = await apiFetch(`/practicums/${practicumId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: editPrk.name.trim(),
          department: editPrk.department.trim(),
          rumpun: editPrk.rumpun,
          credits: Number(editPrk.credits) || 2,
          quota: Number(editPrk.quota),
          fee: Number(editPrk.fee),
          status: editPrk.status,
          passingGrade: Number(editPrk.passingGrade),
          pretestWeight: Number(editPrk.pretestWeight),
          reportWeight: Number(editPrk.reportWeight),
          examWeight: Number(editPrk.examWeight),
        }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      setEditingPracticumId(null);
      showToast('Data praktikum berhasil diperbarui.', 'success');
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui praktikum.', 'error');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleDeletePracticum(practicumId: string) {
    setBusyKey(`del-prk-${practicumId}`);
    try {
      const res = await apiFetch(`/practicums/${practicumId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(await readApiError(res));
      const data = (await res.json()) as { archived?: boolean; message?: string };
      setConfirmDialog(null);
      showToast(
        data.archived
          ? data.message || 'Praktikum diarsipkan ke status CLOSED.'
          : 'Praktikum berhasil dihapus.',
        data.archived ? 'info' : 'success',
      );
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus praktikum.', 'error');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleSubmitGrade(regId: string) {
    const draft = gradeDrafts[regId];
    if (!draft) return;
    setBusyKey(`grd-${regId}`);
    try {
      const res = await apiFetch('/grades', {
        method: 'POST',
        body: JSON.stringify({
          registrationId: regId,
          pretestScore: Number(draft.pretest),
          reportScore: Number(draft.report),
          examScore: Number(draft.exam),
          feedbackNote: draft.feedbackNote.trim() || undefined,
        }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      showToast('Nilai & catatan dosen disimpan, menunggu verifikasi Kepala Lab.', 'success');
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan nilai.', 'error');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleImportCsvGrades(e: FormEvent) {
    e.preventDefault();
    if (!csvPracticumId) {
      showToast('Pilih mata praktikum tujuan terlebih dahulu.', 'error');
      return;
    }
    let raw = csvText.trim();
    if (!raw && csvFile) {
      raw = (await csvFile.text()).trim();
    }
    if (!raw) {
      showToast('Unggah berkas CSV atau tempel baris nilai terlebih dahulu.', 'error');
      return;
    }

    const lines = raw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const startIdx = lines[0]?.toLowerCase().includes('nim') ? 1 : 0;
    const entries = lines.slice(startIdx).map((line) => {
      const cols = parseCsvLine(line);
      return {
        nim: cols[0] || '',
        practicumId: csvPracticumId,
        pretestScore: Number(cols[1]),
        reportScore: Number(cols[2]),
        examScore: Number(cols[3]),
        feedbackNote: cols[4] || undefined,
      };
    });

    if (entries.length === 0) {
      showToast('Tidak ada baris data nilai yang valid di dalam CSV.', 'error');
      return;
    }

    setBusyKey('csv-import');
    setCsvResult(null);
    try {
      const res = await apiFetch('/grades', {
        method: 'POST',
        body: JSON.stringify({ entries }),
      });
      const data = (await res.json()) as { updated?: number; errors?: string[]; message?: string };
      if (!res.ok) {
        if (Array.isArray(data.errors)) {
          setCsvResult({ updated: data.updated || 0, errors: data.errors });
        }
        throw new Error(data.message || 'Impor CSV gagal.');
      }
      setCsvResult({ updated: data.updated || 0, errors: data.errors || [] });
      setCsvFile(null);
      setCsvText('');
      showToast(
        `Impor selesai: ${data.updated || 0} nilai diperbarui${
          data.errors?.length ? `, ${data.errors.length} baris dilewati.` : '.'
        }`,
        data.errors?.length ? 'info' : 'success',
      );
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengimpor CSV nilai.', 'error');
    } finally {
      setBusyKey(null);
    }
  }

  function handleDownloadCsvTemplate() {
    const sample = 'NIM,Pretest,Laporan,Ujian,Catatan\n210101001,85,90,88,Sangat baik dan rapi\n';
    const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'template-nilai-sipram.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function handleVerifyGrade(gradeId: string, stage: 'kalab' | 'dekanat') {
    setBusyKey(`ver-${gradeId}`);
    try {
      const res = await apiFetch('/grades', {
        method: 'PATCH',
        body: JSON.stringify({ gradeId, stage }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      showToast(
        stage === 'kalab'
          ? 'Nilai terverifikasi Kepala Lab dan diteruskan ke Dekanat.'
          : 'Disahkan Dekanat. Sertifikat ML-DSA-87 + Polygon SBT diterbitkan.',
        'success',
      );
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memverifikasi nilai.', 'error');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleBulkVerifyGrades(stage: 'kalab' | 'dekanat') {
    if (selectedGradeIds.length === 0) return;
    setBusyKey('bulk-grade-verify');
    try {
      const res = await apiFetch('/grades/bulk-verify', {
        method: 'POST',
        body: JSON.stringify({ gradeIds: selectedGradeIds, stage }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      const data = (await res.json()) as { updated?: number; issued?: number };
      setSelectedGradeIds([]);
      showToast(
        stage === 'kalab'
          ? `${data.updated ?? 0} nilai terverifikasi Kepala Lab secara massal.`
          : `${data.updated ?? 0} nilai disahkan Dekanat (${data.issued ?? 0} sertifikat baru diterbitkan).`,
        'success',
      );
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal verifikasi nilai massal.', 'error');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleSignCertificateFile(reg: StaffRegistration) {
    setBusyKey(`sign-${reg.id}`);
    try {
      const formData = new FormData();
      formData.append('practicumId', reg.practicumId);
      formData.append('userId', reg.userId);
      const uploaded = signFileMap[reg.id];
      if (uploaded) formData.append('file', uploaded);

      const res = await apiFetch('/certificates/issue', {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) throw new Error(await readApiError(res));
      setSignFileMap((prev) => ({ ...prev, [reg.id]: null }));
      showToast(
        uploaded
          ? `Berkas "${uploaded.name}" di-hash SHA3-256 dan ditandatangani ML-DSA-87.`
          : 'Sertifikat berhasil diterbitkan / ditandatangani ulang dengan ML-DSA-87.',
        'success',
      );
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menandatangani sertifikat.', 'error');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleRevokeCertificate(certId: string, reason: string) {
    setBusyKey(`rev-${certId}`);
    try {
      const res = await apiFetch('/certificates/revoke', {
        method: 'PATCH',
        body: JSON.stringify({
          certificateId: certId,
          reason: reason || 'Dicabut oleh Dekanat melalui Portal Kerja',
        }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      setConfirmDialog(null);
      showToast('Status sertifikat diperbarui menjadi REVOKED dan ditandatangani ulang.', 'info');
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mencabut sertifikat.', 'error');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleCreateSession(e: FormEvent) {
    e.preventDefault();
    if (!newSes.practicumId || !newSes.title.trim()) return;
    setBusyKey('new-ses');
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
      showToast('Sesi praktikum baru berhasil ditambahkan ke jadwal.', 'success');
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menambah sesi praktikum.', 'error');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleUpdateSession(sessionId: string) {
    if (!editSes.title.trim()) return;
    setBusyKey(`upd-ses-${sessionId}`);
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
      showToast('Jadwal sesi praktikum berhasil diperbarui.', 'success');
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui sesi.', 'error');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleDeleteSession(sessionId: string) {
    setBusyKey(`del-ses-${sessionId}`);
    try {
      const res = await apiFetch(`/sessions/${sessionId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(await readApiError(res));
      setConfirmDialog(null);
      showToast('Sesi praktikum berhasil dihapus dari jadwal.', 'success');
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus sesi.', 'error');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleRefundPayment(paymentId: string, reason: string) {
    setBusyKey(`ref-${paymentId}`);
    try {
      const res = await apiFetch('/payments', {
        method: 'POST',
        body: JSON.stringify({
          refundPaymentId: paymentId,
          refundReason: reason || 'Pengembalian dana biaya praktikum oleh Kepala Lab/Dekanat',
        }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      setConfirmDialog(null);
      showToast('Refund pembayaran berhasil diproses dan mahasiswa dinotifikasi.', 'success');
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memproses refund.', 'error');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleUpdateUser(
    targetUserId: string,
    patch: { role?: ManagedUser['role']; isActive?: boolean; resetPassword?: string },
  ) {
    setBusyKey(`usr-${targetUserId}`);
    try {
      const res = await apiFetch('/users', {
        method: 'PATCH',
        body: JSON.stringify({ userId: targetUserId, ...patch }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      if (patch.resetPassword) {
        setResetPassMap((prev) => ({ ...prev, [targetUserId]: '' }));
      }
      showToast('Perubahan akun pengguna berhasil disimpan.', 'success');
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui akun pengguna.', 'error');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setBusyKey('own-profile');
    try {
      const res = await apiFetch('/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          name: profileForm.name.trim(),
          phoneNumber: profileForm.phoneNumber.trim(),
          walletAddress: profileForm.walletAddress.trim(),
        }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      await refreshUser();
      showToast('Profil & wallet Web3 berhasil diperbarui.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui profil.', 'error');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleChangeOwnPassword(e: FormEvent) {
    e.preventDefault();
    setBusyKey('own-pw');
    try {
      const res = await apiFetch('/auth/password', {
        method: 'POST',
        body: JSON.stringify(pwForm),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      setPwForm({ oldPassword: '', newPassword: '' });
      showToast('Kata sandi akun Anda berhasil diperbarui.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengubah kata sandi.', 'error');
    } finally {
      setBusyKey(null);
    }
  }

  async function markAllNotificationsRead() {
    try {
      const res = await apiFetch('/notifications', {
        method: 'PATCH',
        body: JSON.stringify({ markAllRead: true }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      showToast('Semua notifikasi ditandai telah dibaca.', 'info');
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui notifikasi.', 'error');
    }
  }

  function handleConfirmDialogSubmit(reason: string) {
    if (!confirmDialog) return;
    switch (confirmDialog.kind) {
      case 'reject-reg':
        void handleRegistrationDecision(confirmDialog.id, 'reject', reason);
        break;
      case 'refund':
        void handleRefundPayment(confirmDialog.id, reason);
        break;
      case 'revoke-cert':
        void handleRevokeCertificate(confirmDialog.id, reason);
        break;
      case 'delete-practicum':
        void handleDeletePracticum(confirmDialog.id);
        break;
      case 'delete-session':
        void handleDeleteSession(confirmDialog.id);
        break;
      case 'delete-module':
        void handleDeleteModule(confirmDialog.id);
        break;
    }
  }

  const confirmModalMeta = useMemo(() => {
    if (!confirmDialog) return null;
    switch (confirmDialog.kind) {
      case 'reject-reg':
        return {
          title: 'Tolak Pendaftaran Praktikum',
          description: `Pendaftaran atas nama ${confirmDialog.label} akan ditolak dan mahasiswa menerima notifikasi beserta alasan Anda.`,
          confirmLabel: 'Ya, Tolak',
          danger: true,
          requireReason: true,
          reasonLabel: 'Alasan penolakan',
          reasonPlaceholder: 'Mis. prasyarat mata kuliah belum terpenuhi atau dokumen belum lengkap',
          busy: busyKey === confirmDialog.id,
        };
      case 'refund':
        return {
          title: 'Proses Refund Midtrans',
          description: `Transaksi ${confirmDialog.label} akan dikembalikan dan status pendaftaran terkait disesuaikan.`,
          confirmLabel: 'Proses Refund',
          danger: true,
          requireReason: true,
          reasonLabel: 'Alasan pengembalian dana',
          reasonPlaceholder: 'Mis. jadwal bentrok / pembatalan resmi kelas',
          busy: busyKey === `ref-${confirmDialog.id}`,
        };
      case 'revoke-cert':
        return {
          title: 'Cabut Sertifikat PQC',
          description: `Sertifikat ${confirmDialog.label} akan ditandai REVOKED dan ditandatangani ulang dengan ML-DSA-87.`,
          confirmLabel: 'Ya, Cabut Sertifikat',
          danger: true,
          requireReason: true,
          reasonLabel: 'Alasan pencabutan',
          reasonPlaceholder: 'Mis. koreksi administrasi nilai akhir atau revisi data identitas',
          busy: busyKey === `rev-${confirmDialog.id}`,
        };
      case 'delete-practicum':
        return {
          title: 'Hapus / Tutup Praktikum',
          description: `Praktikum ${confirmDialog.label} akan dihapus jika belum memiliki peserta aktif/selesai, atau ditutup (CLOSED) agar arsip sertifikat tetap aman.`,
          confirmLabel: 'Lanjutkan',
          danger: true,
          requireReason: false,
          busy: busyKey === `del-prk-${confirmDialog.id}`,
        };
      case 'delete-session':
        return {
          title: 'Hapus Sesi Praktikum',
          description: `Sesi "${confirmDialog.label}" akan dihapus dari jadwal praktikum.`,
          confirmLabel: 'Ya, Hapus Sesi',
          danger: true,
          requireReason: false,
          busy: busyKey === `del-ses-${confirmDialog.id}`,
        };
      case 'delete-module':
        return {
          title: 'Hapus Modul Praktikum',
          description: `Modul "${confirmDialog.label}" beserta berkas terunggahnya akan dihapus permanen dari pustaka.`,
          confirmLabel: 'Ya, Hapus Modul',
          danger: true,
          requireReason: false,
          busy: busyKey === `del-mod-${confirmDialog.id}`,
        };
    }
  }, [confirmDialog, busyKey]);

  if (authLoading || loading) {
    return (
      <div className="portal-subpage !max-w-[1280px]">
        <div className="mb-6">
          <div className="h-4 w-40 animate-pulse rounded bg-slate-200" />
          <div className="mt-3 h-9 w-72 animate-pulse rounded bg-slate-200" />
        </div>
        <TableSkeleton rows={6} />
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
              presensi QR, pengaturan profil Web3, serta verifikasi sertifikat PQC.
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

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className="portal-card">
            <div className="portal-card-title">
              <span className="inline-flex items-center gap-2">
                <UserCheck size={16} className="text-[#08243a]" aria-hidden="true" />
                Profil, Telepon & Wallet Web3
              </span>
            </div>
            <form onSubmit={handleSaveProfile} className="portal-form">
              <label>
                Nama lengkap
                <input
                  required
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  placeholder="Nama lengkap mahasiswa"
                />
              </label>
              <label>
                Nomor telepon / WhatsApp
                <input
                  value={profileForm.phoneNumber}
                  onChange={(e) => setProfileForm({ ...profileForm, phoneNumber: e.target.value })}
                  placeholder="0812xxxxxxxx"
                />
              </label>
              <label>
                Alamat Wallet Polygon / EVM (untuk Soulbound Token)
                <input
                  value={profileForm.walletAddress}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, walletAddress: e.target.value })
                  }
                  placeholder="0x..."
                  className="mono-num"
                />
              </label>
              <button
                type="submit"
                disabled={busyKey === 'own-profile'}
                className="button button-primary w-full justify-center"
              >
                <span>{busyKey === 'own-profile' ? 'Menyimpan…' : 'Simpan Profil'}</span>
              </button>
            </form>
          </section>

          <section className="portal-card">
            <div className="portal-card-title">
              <span className="inline-flex items-center gap-2">
                <KeyRound size={16} className="text-[#08243a]" aria-hidden="true" />
                Ubah Kata Sandi
              </span>
            </div>
            <form onSubmit={handleChangeOwnPassword} className="portal-form">
              <label>
                Kata sandi saat ini
                <input
                  required
                  type="password"
                  value={pwForm.oldPassword}
                  onChange={(e) => setPwForm({ ...pwForm, oldPassword: e.target.value })}
                  placeholder="Kata sandi lama"
                />
              </label>
              <label>
                Kata sandi baru (minimal 8 karakter)
                <input
                  required
                  type="password"
                  minLength={8}
                  value={pwForm.newPassword}
                  onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                  placeholder="Kata sandi baru"
                />
              </label>
              <button
                type="submit"
                disabled={busyKey === 'own-pw'}
                className="button button-primary w-full justify-center"
              >
                <span>{busyKey === 'own-pw' ? 'Menyimpan…' : 'Perbarui Kata Sandi'}</span>
              </button>
            </form>
          </section>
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
              {notifications.slice(0, 6).map((n) => (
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

  // Computed KPI metrics & filtered/paginated lists for staff workspace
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
  const pagedSessions = allSessions.slice((sesPage - 1) * PAGE_SIZE, sesPage * PAGE_SIZE);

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
  const pagedModules = filteredModules.slice((modPage - 1) * PAGE_SIZE, modPage * PAGE_SIZE);

  const pagedPracticums = practicums.slice((prkPage - 1) * PAGE_SIZE, prkPage * PAGE_SIZE);
  const pagedPayments = payments.slice((payPage - 1) * PAGE_SIZE, payPage * PAGE_SIZE);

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
  const pagedGradingRows = filteredGradingRows.slice(
    (gradePage - 1) * PAGE_SIZE,
    gradePage * PAGE_SIZE,
  );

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
  const pagedUsers = filteredUsers.slice((userPage - 1) * PAGE_SIZE, userPage * PAGE_SIZE);

  const filteredAuditLogs = auditLogs.filter((l) => {
    const q = auditSearch.trim().toLowerCase();
    return (
      !q ||
      l.action.toLowerCase().includes(q) ||
      l.actorName.toLowerCase().includes(q) ||
      l.details.toLowerCase().includes(q)
    );
  });
  const pagedAuditLogs = filteredAuditLogs.slice(
    (auditPage - 1) * PAGE_SIZE,
    auditPage * PAGE_SIZE,
  );

  const rosterCounts = roster.reduce(
    (acc, r) => {
      acc[r.status] = (acc[r.status] || 0) + 1;
      return acc;
    },
    { PRESENT: 0, LATE: 0, ABSENT: 0, UNMARKED: 0 } as Record<RosterEntry['status'], number>,
  );

  const hasEphemeralKeys =
    systemStatus?.auth?.jwtSecretSource === 'ephemeral' ||
    Boolean(systemStatus?.pqc?.keySource && systemStatus.pqc.keySource !== 'env');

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
            Kelola jadwal & presensi QR, modul praktikum, katalog & pendaftaran, penilaian SIMAK,
            serta pengesahan sertifikat ML-DSA-87 + Blockchain dari satu ruang kerja terstruktur.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadWorkspace()}
            disabled={loading}
            className="inline-flex min-h-[42px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-[#08243a] hover:border-[#08243a]"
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

      {loadError && (
        <div className="form-alert mb-5" role="alert">
          {loadError}
        </div>
      )}

      {/* Responsive Workspace Shell */}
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
                onClick={() => selectTab(tab.id)}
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
                  onClick={() => selectTab(tab.id)}
                  className={`flex min-h-[46px] w-full items-center justify-between gap-2 px-4 py-3 text-left text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#08243a] text-white'
                      : 'text-slate-700 hover:bg-[#F8FAFC] hover:text-[#08243a]'
                  }`}
                >
                  <span className="inline-flex min-w-0 items-center gap-2.5">
                    <Icon size={15} className="shrink-0" aria-hidden="true" />
                    <span className="truncate">{tab.label}</span>
                  </span>
                  {tab.badge ? (
                    <span
                      className={`mono-num shrink-0 rounded px-1.5 py-0.5 text-[11px] font-bold ${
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
              {hasEphemeralKeys && (
                <div
                  role="status"
                  className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950"
                >
                  <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-700" aria-hidden="true" />
                  <p className="leading-relaxed">
                    <strong>Mode Kunci Sementara (Preview/Dev):</strong>{' '}
                    {systemStatus?.auth?.jwtSecretSource === 'ephemeral' && (
                      <span><code>JWT_SECRET</code> belum disetel permanen. </span>
                    )}
                    {systemStatus?.pqc?.keySource && systemStatus.pqc.keySource !== 'env' && (
                      <span><code>PQC_SIGNING_SEED</code> belum disetel permanen. </span>
                    )}
                    Tetapkan variabel lingkungan tersebut sebelum rilis produksi agar sesi dan tanda
                    tangan ML-DSA-87 tetap konsisten setelah server restart.
                  </p>
                </div>
              )}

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

              {['KEPALA_LAB', 'DEKANAT', 'DOSEN'].includes(user.role) && (
                <PortalAnalyticsPanel data={analytics} />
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
                      onClick={() => selectTab('security')}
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

          {/* TAB 2: PRESENSI QR, PRESENSI MANUAL & KELOLA SESI */}
          {activeTab === 'attendance' && (
            <>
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
                    className="button button-primary shrink-0 whitespace-nowrap"
                  >
                    <span>{busyKey === 'qr' ? 'Membuat QR…' : 'Buat QR Presensi'}</span>
                    <QrCode size={16} aria-hidden="true" />
                  </button>
                </form>

                {qrSessionId && (
                  <PortalLiveAttendanceBar
                    sessionId={qrSessionId}
                    onNewAttendance={() => void loadRoster(qrSessionId)}
                  />
                )}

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
                            className="mt-2 inline-flex min-h-[32px] items-center gap-1 rounded border border-slate-300 bg-white px-2.5 text-xs font-semibold text-[#08243a] hover:border-[#08243a]"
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

              {/* Presensi Manual & Rekap Kehadiran Sesi */}
              <section className="portal-card">
                <div className="portal-card-title">
                  <span>Presensi Manual & Rekap Kehadiran Sesi</span>
                  <div className="flex flex-wrap gap-3 text-xs font-semibold">
                    <span className="mono-num text-[#1f5c43]">Hadir: {rosterCounts.PRESENT}</span>
                    <span className="mono-num text-amber-700">Terlambat: {rosterCounts.LATE}</span>
                    <span className="mono-num text-red-700">Absen: {rosterCounts.ABSENT}</span>
                    <span className="mono-num text-slate-500">Belum: {rosterCounts.UNMARKED}</span>
                  </div>
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  Menampilkan peserta terdaftar pada sesi terpilih di atas. Klik status untuk
                  mencatat atau mengoreksi presensi mahasiswa secara manual.
                </p>

                {rosterLoading ? (
                  <div className="mt-4">
                    <TableSkeleton rows={4} />
                  </div>
                ) : roster.length === 0 ? (
                  <p className="mt-4 rounded-lg border border-slate-200 bg-[#F8FAFC] px-4 py-6 text-center text-xs text-slate-500">
                    Belum ada peserta aktif/lunas terdaftar pada sesi ini.
                  </p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2.5 pr-3 font-semibold">Mahasiswa</th>
                          <th className="px-3 py-2.5 font-semibold">NIM</th>
                          <th className="px-3 py-2.5 font-semibold">Status</th>
                          <th className="px-3 py-2.5 font-semibold">Waktu Catat</th>
                          <th className="py-2.5 pl-3 text-right font-semibold">Ubah Kehadiran</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {roster.map((item) => (
                          <tr key={item.registrationId}>
                            <td className="py-3 pr-3 font-semibold text-[#08243a]">
                              {item.studentName}
                            </td>
                            <td className="mono-num px-3 py-3 text-slate-600">{item.nim}</td>
                            <td className="px-3 py-3">
                              <span
                                className={`font-semibold ${
                                  item.status === 'PRESENT'
                                    ? 'text-[#1f5c43]'
                                    : item.status === 'LATE'
                                      ? 'text-amber-700'
                                      : item.status === 'ABSENT'
                                        ? 'text-red-700'
                                        : 'text-slate-400'
                                }`}
                              >
                                {item.status === 'PRESENT'
                                  ? 'Hadir'
                                  : item.status === 'LATE'
                                    ? 'Terlambat'
                                    : item.status === 'ABSENT'
                                      ? 'Absen'
                                      : 'Belum Tercatat'}
                              </span>
                            </td>
                            <td className="mono-num px-3 py-3 text-slate-500">
                              {item.scannedAt
                                ? new Date(item.scannedAt).toLocaleTimeString('id-ID', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })
                                : '—'}
                            </td>
                            <td className="py-3 pl-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                {(['PRESENT', 'LATE', 'ABSENT'] as const).map((st) => {
                                  const active = item.status === st;
                                  const label =
                                    st === 'PRESENT'
                                      ? 'Hadir'
                                      : st === 'LATE'
                                        ? 'Terlambat'
                                        : 'Absen';
                                  const cls = active
                                    ? st === 'PRESENT'
                                      ? 'bg-[#1f5c43] text-white border-[#1f5c43]'
                                      : st === 'LATE'
                                        ? 'bg-amber-600 text-white border-amber-600'
                                        : 'bg-[#b02a37] text-white border-[#b02a37]'
                                    : 'bg-white text-slate-700 border-slate-300 hover:border-[#08243a]';
                                  return (
                                    <button
                                      key={st}
                                      type="button"
                                      disabled={busyKey === `att-${item.registrationId}`}
                                      onClick={() =>
                                        void handleMarkAttendance(item.registrationId, st)
                                      }
                                      className={`min-h-[32px] whitespace-nowrap rounded-md border px-2.5 text-xs font-semibold transition-colors disabled:opacity-50 ${cls}`}
                                    >
                                      {label}
                                    </button>
                                  );
                                })}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* Kelola Sesi Table */}
              <section className="portal-card">
                <div className="portal-card-title">
                  <span>Kelola Sesi & Jadwal Praktikum ({allSessions.length})</span>
                  <CalendarPlus size={18} aria-hidden="true" />
                </div>
                <form
                  onSubmit={handleCreateSession}
                  className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
                >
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
                    className="button button-primary h-10 justify-center whitespace-nowrap text-xs"
                  >
                    <span>{busyKey === 'new-ses' ? 'Menyimpan…' : 'Tambah Sesi'}</span>
                    <PlusCircle size={14} aria-hidden="true" />
                  </button>
                </form>

                {allSessions.length === 0 ? (
                  <p className="mt-5 py-6 text-center text-xs text-slate-500">
                    Belum ada sesi praktikum terjadwal.
                  </p>
                ) : (
                  <div className="mt-5 overflow-x-auto">
                    <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2.5 pr-3 font-semibold">Kode / Sesi</th>
                          <th className="px-3 py-2.5 font-semibold">Judul</th>
                          <th className="px-3 py-2.5 font-semibold">Tanggal</th>
                          <th className="px-3 py-2.5 font-semibold">Lokasi & Durasi</th>
                          <th className="py-2.5 pl-3 text-right font-semibold">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {pagedSessions.map((s) => {
                          const isEditing = editingSessionId === s.id;
                          return isEditing ? (
                            <tr key={s.id} className="bg-[#F8FAFC]">
                              <td className="mono-num py-3 pr-3 font-bold text-[#e53b27]">
                                {s.practicumCode} · S{s.sessionNumber}
                              </td>
                              <td className="px-3 py-3">
                                <input
                                  value={editSes.title}
                                  onChange={(e) => setEditSes({ ...editSes, title: e.target.value })}
                                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs text-[#08243a]"
                                />
                              </td>
                              <td className="mono-num px-3 py-3 text-slate-500">
                                {new Date(s.scheduledAt).toLocaleDateString('id-ID', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                })}
                              </td>
                              <td className="px-3 py-3">
                                <div className="flex gap-1.5">
                                  <input
                                    value={editSes.location}
                                    onChange={(e) =>
                                      setEditSes({ ...editSes, location: e.target.value })
                                    }
                                    className="h-9 flex-1 rounded-md border border-slate-300 bg-white px-2 text-xs text-[#08243a]"
                                  />
                                  <input
                                    type="number"
                                    min={30}
                                    max={480}
                                    value={editSes.duration}
                                    onChange={(e) =>
                                      setEditSes({ ...editSes, duration: e.target.value })
                                    }
                                    className="mono-num h-9 w-20 rounded-md border border-slate-300 bg-white px-2 text-xs text-[#08243a]"
                                  />
                                </div>
                              </td>
                              <td className="py-3 pl-3 text-right">
                                <div className="inline-flex gap-1.5">
                                  <button
                                    type="button"
                                    disabled={busyKey === `upd-ses-${s.id}`}
                                    onClick={() => void handleUpdateSession(s.id)}
                                    className="min-h-[34px] rounded-md bg-[#1f5c43] px-3 text-xs font-semibold text-white"
                                  >
                                    Simpan
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingSessionId(null)}
                                    className="min-h-[34px] rounded-md border border-slate-300 bg-white px-2 text-slate-600"
                                    aria-label="Batal ubah sesi"
                                  >
                                    <X size={14} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ) : (
                            <tr key={s.id}>
                              <td className="mono-num whitespace-nowrap py-3 pr-3 font-bold text-[#e53b27]">
                                {s.practicumCode} · S{s.sessionNumber}
                              </td>
                              <td className="px-3 py-3 font-semibold text-[#08243a]">{s.title}</td>
                              <td className="mono-num whitespace-nowrap px-3 py-3 text-slate-600">
                                <CalendarDays size={12} className="mr-1 inline" aria-hidden="true" />
                                {new Date(s.scheduledAt).toLocaleDateString('id-ID', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                })}
                              </td>
                              <td className="px-3 py-3 text-slate-600">
                                {s.location} · <span className="mono-num">{s.duration} mnt</span>
                              </td>
                              <td className="py-3 pl-3 text-right">
                                <div className="inline-flex items-center gap-1.5">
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
                                    className="inline-flex min-h-[32px] items-center gap-1 rounded border border-slate-300 bg-white px-2.5 text-xs font-semibold text-[#08243a] hover:border-[#08243a]"
                                  >
                                    <Edit3 size={12} aria-hidden="true" /> Ubah
                                  </button>
                                  {['DOSEN', 'KEPALA_LAB', 'DEKANAT'].includes(user.role) && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setConfirmDialog({
                                          kind: 'delete-session',
                                          id: s.id,
                                          label: `${s.practicumCode} S${s.sessionNumber} - ${s.title}`,
                                        })
                                      }
                                      className="inline-flex min-h-[32px] items-center gap-1 rounded border border-red-200 bg-red-50 px-2.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                                    >
                                      <Trash2 size={12} aria-hidden="true" /> Hapus
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    <PaginationBar
                      page={sesPage}
                      totalItems={allSessions.length}
                      onChange={setSesPage}
                    />
                  </div>
                )}
              </section>
            </>
          )}

          {/* TAB 3: MODUL PRAKTIKUM */}
          {activeTab === 'modules' && (
            <div className="grid gap-6 xl:grid-cols-[0.88fr_1.22fr]">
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
                    Deskripsi singkat (opsional)
                    <input
                      value={modDesc}
                      onChange={(e) => setModDesc(e.target.value)}
                      placeholder="Tujuan & capaian pembelajaran sesi ini"
                    />
                  </label>
                  <div>
                    <span className="mb-1.5 block text-xs font-semibold text-[#08243a]">
                      Berkas modul
                    </span>
                    <FileDropzone
                      id="module-upload-dropzone"
                      accept=".pdf,.docx,.txt,.png,.jpg,.jpeg"
                      file={modFile}
                      onFileChange={setModFile}
                      label="Pilih atau seret berkas modul"
                      hint="PDF, DOCX, TXT, PNG, atau JPG · maks 5 MB"
                      maxSizeMb={5}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busyKey === 'module'}
                    className="button button-primary w-full justify-center"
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
                      onChange={(e) => {
                        setModSearch(e.target.value);
                        setModPage(1);
                      }}
                      placeholder="Cari judul atau file modul…"
                      className="h-9 w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3 text-xs text-[#08243a]"
                    />
                  </div>
                  <select
                    value={modFilterPrk}
                    onChange={(e) => {
                      setModFilterPrk(e.target.value);
                      setModPage(1);
                    }}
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

                {filteredModules.length === 0 ? (
                  <p className="mt-4 py-8 text-center text-xs text-slate-500">
                    Belum ada modul yang sesuai filter.
                  </p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2.5 pr-3 font-semibold">Modul</th>
                          <th className="px-3 py-2.5 font-semibold">Integritas</th>
                          <th className="py-2.5 pl-3 text-right font-semibold">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {pagedModules.map((m) =>
                          editingModuleId === m.id ? (
                            <tr key={m.id} className="bg-[#F8FAFC]">
                              <td colSpan={2} className="py-3 pr-3">
                                <div className="grid gap-2 sm:grid-cols-[80px_1fr]">
                                  <input
                                    type="number"
                                    min={1}
                                    value={editMod.sessionNumber}
                                    onChange={(e) =>
                                      setEditMod({ ...editMod, sessionNumber: e.target.value })
                                    }
                                    className="mono-num h-9 rounded-md border border-slate-300 bg-white px-2 text-xs"
                                    aria-label="Nomor sesi"
                                  />
                                  <input
                                    value={editMod.title}
                                    onChange={(e) =>
                                      setEditMod({ ...editMod, title: e.target.value })
                                    }
                                    className="h-9 rounded-md border border-slate-300 bg-white px-2.5 text-xs text-[#08243a]"
                                    aria-label="Judul modul"
                                  />
                                  <input
                                    value={editMod.description}
                                    onChange={(e) =>
                                      setEditMod({ ...editMod, description: e.target.value })
                                    }
                                    placeholder="Deskripsi singkat (opsional)"
                                    className="h-9 rounded-md border border-slate-300 bg-white px-2.5 text-xs text-[#08243a] sm:col-span-2"
                                  />
                                </div>
                              </td>
                              <td className="py-3 pl-3 text-right align-top">
                                <div className="inline-flex gap-1.5">
                                  <button
                                    type="button"
                                    disabled={busyKey === `upd-mod-${m.id}`}
                                    onClick={() => void handleUpdateModule(m.id)}
                                    className="min-h-[34px] rounded-md bg-[#1f5c43] px-3 text-xs font-semibold text-white"
                                  >
                                    Simpan
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingModuleId(null)}
                                    className="min-h-[34px] rounded-md border border-slate-300 bg-white px-2 text-slate-600"
                                    aria-label="Batal ubah modul"
                                  >
                                    <X size={14} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ) : (
                            <tr key={m.id}>
                              <td className="py-3 pr-3">
                                <span className="mono-num text-[11px] font-semibold text-[#e53b27]">
                                  {m.code} · Sesi {m.sessionNumber}
                                </span>
                                <strong className="block text-[#08243a]">{m.title}</strong>
                                {m.description && (
                                  <p className="mt-0.5 line-clamp-1 text-slate-500">
                                    {m.description}
                                  </p>
                                )}
                              </td>
                              <td className="mono-num px-3 py-3 text-[11px] text-slate-500">
                                <span className="block truncate max-w-[170px]">{m.fileName}</span>
                                <span>SHA3 {m.sha3Hash.slice(0, 12)}…</span>
                              </td>
                              <td className="py-3 pl-3 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingModuleId(m.id);
                                      setEditMod({
                                        title: m.title,
                                        sessionNumber: String(m.sessionNumber),
                                        description: m.description || '',
                                      });
                                    }}
                                    className="inline-flex min-h-[32px] items-center gap-1 rounded border border-slate-300 bg-white px-2 font-semibold text-[#08243a] hover:border-[#08243a]"
                                    aria-label={`Ubah ${m.title}`}
                                  >
                                    <Edit3 size={12} aria-hidden="true" />
                                  </button>
                                  <a
                                    href={`/api/v1/modules/${encodeURIComponent(m.id)}/download`}
                                    download
                                    className="inline-flex min-h-[32px] items-center gap-1 rounded border border-slate-300 bg-[#F8FAFC] px-2.5 font-semibold text-[#08243a] hover:border-[#08243a]"
                                  >
                                    <Download size={12} aria-hidden="true" /> Unduh
                                  </a>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setConfirmDialog({
                                        kind: 'delete-module',
                                        id: m.id,
                                        label: m.title,
                                      })
                                    }
                                    className="inline-flex min-h-[32px] items-center rounded border border-red-200 bg-red-50 px-2 text-red-700 hover:bg-red-100"
                                    aria-label={`Hapus ${m.title}`}
                                  >
                                    <Trash2 size={12} aria-hidden="true" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ),
                        )}
                      </tbody>
                    </table>
                    <PaginationBar
                      page={modPage}
                      totalItems={filteredModules.length}
                      onChange={setModPage}
                    />
                  </div>
                )}
              </section>
            </div>
          )}

          {/* TAB 4: PENDAFTARAN, KELOLA PRAKTIKUM & MIDTRANS */}
          {activeTab === 'registrations' && (
            <>
              <div className="grid gap-6 lg:grid-cols-[1.25fr_0.95fr]">
                <section className="portal-card">
                  <div className="portal-card-title flex-wrap gap-2">
                    <span>Antrean Persetujuan Pendaftaran</span>
                    <ClipboardCheck size={18} aria-hidden="true" />
                  </div>
                  {(() => {
                    const pendingRegs = registrations.filter((r) => r.status === 'PENDING');
                    const allSelected =
                      pendingRegs.length > 0 &&
                      pendingRegs.every((r) => selectedRegIds.includes(r.id));
                    return (
                      <>
                        {pendingRegs.length > 0 && (
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs">
                            <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-[#08243a]">
                              <input
                                type="checkbox"
                                checked={allSelected}
                                onChange={(e) =>
                                  setSelectedRegIds(
                                    e.target.checked ? pendingRegs.map((r) => r.id) : [],
                                  )
                                }
                                className="h-4 w-4 rounded border-slate-300 text-[#08243a]"
                              />
                              Pilih Semua ({pendingRegs.length})
                            </label>
                            {selectedRegIds.length > 0 && (
                              <button
                                type="button"
                                disabled={busyKey === 'bulk-reg-approve'}
                                onClick={() => void handleBulkApproveRegistrations()}
                                className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1f5c43] px-3 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                              >
                                <CheckCircle2 size={13} aria-hidden="true" />
                                {busyKey === 'bulk-reg-approve'
                                  ? 'Memproses…'
                                  : `Setujui Terpilih (${selectedRegIds.length})`}
                              </button>
                            )}
                          </div>
                        )}
                        <div className="mt-4 divide-y divide-slate-200 border-t border-slate-200">
                          {pendingRegs.map((r) => {
                            const checked = selectedRegIds.includes(r.id);
                            return (
                              <div key={r.id} className="py-4">
                                <div className="flex flex-wrap items-center justify-between gap-4">
                                  <div className="flex items-start gap-3">
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      aria-label={`Pilih pendaftaran ${r.student?.name || r.id}`}
                                      onChange={(e) =>
                                        setSelectedRegIds((prev) =>
                                          e.target.checked
                                            ? Array.from(new Set([...prev, r.id]))
                                            : prev.filter((id) => id !== r.id),
                                        )
                                      }
                                      className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-[#08243a]"
                                    />
                                    <div>
                                      <span className="mono-num text-xs font-semibold text-[#e53b27]">
                                        {r.practicum?.code} · NIM {r.student?.nim || '—'}
                                      </span>
                                      <h3 className="font-display text-base font-bold text-[#08243a]">
                                        {r.student?.name}
                                      </h3>
                                      <p className="text-xs text-slate-500">{r.practicum?.name}</p>
                                    </div>
                                  </div>
                                  <div className="flex gap-2">
                                    <button
                                      type="button"
                                      disabled={busyKey === r.id}
                                      onClick={() => void handleRegistrationDecision(r.id, 'approve')}
                                      className="inline-flex min-h-[36px] shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-[#1f5c43] px-3 text-xs font-semibold text-white hover:opacity-90"
                                    >
                                      <CheckCircle2 size={13} aria-hidden="true" /> Setujui
                                    </button>
                                    <button
                                      type="button"
                                      disabled={busyKey === r.id}
                                      onClick={() =>
                                        setConfirmDialog({
                                          kind: 'reject-reg',
                                          id: r.id,
                                          label: `${r.student?.name || 'Mahasiswa'} (${r.practicum?.code || ''})`,
                                        })
                                      }
                                      className="inline-flex min-h-[36px] shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700 hover:bg-red-100"
                                    >
                                      <XCircle size={13} aria-hidden="true" /> Tolak
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                          {pendingRegs.length === 0 && (
                            <p className="py-6 text-sm text-slate-500">
                              Tidak ada pendaftaran berstatus menunggu persetujuan saat ini.
                            </p>
                          )}
                        </div>
                      </>
                    );
                  })()}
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
                          setNewPrk({ ...newPrk, rumpun: e.target.value as RumpunCode })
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
                      className="button button-primary w-full justify-center"
                    >
                      <span>{busyKey === 'new-prk' ? 'Menyimpan…' : 'Buka Praktikum'}</span>
                    </button>
                  </form>
                </section>
              </div>

              {/* Kelola Praktikum CRUD Table */}
              <section className="portal-card">
                <div className="portal-card-title">
                  <span>Kelola Katalog Praktikum ({practicums.length})</span>
                  <Settings2 size={18} aria-hidden="true" />
                </div>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2.5 pr-3 font-semibold">Kode / Rumpun</th>
                        <th className="px-3 py-2.5 font-semibold">Mata Praktikum</th>
                        <th className="px-3 py-2.5 font-semibold">Kuota</th>
                        <th className="px-3 py-2.5 font-semibold">Biaya</th>
                        <th className="px-3 py-2.5 font-semibold">Status</th>
                        <th className="py-2.5 pl-3 text-right font-semibold">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {pagedPracticums.map((p) => {
                        const isEditing = editingPracticumId === p.id;
                        return isEditing ? (
                          <tr key={p.id} className="bg-[#F8FAFC]">
                            <td colSpan={6} className="p-3">
                              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                                <label className="text-xs font-semibold text-[#08243a]">
                                  Nama
                                  <input
                                    value={editPrk.name}
                                    onChange={(e) =>
                                      setEditPrk({ ...editPrk, name: e.target.value })
                                    }
                                    className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-normal"
                                  />
                                </label>
                                <label className="text-xs font-semibold text-[#08243a]">
                                  Program Studi
                                  <input
                                    value={editPrk.department}
                                    onChange={(e) =>
                                      setEditPrk({ ...editPrk, department: e.target.value })
                                    }
                                    className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-normal"
                                  />
                                </label>
                                <label className="text-xs font-semibold text-[#08243a]">
                                  Rumpun
                                  <select
                                    value={editPrk.rumpun}
                                    onChange={(e) =>
                                      setEditPrk({
                                        ...editPrk,
                                        rumpun: e.target.value as RumpunCode,
                                      })
                                    }
                                    className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-xs font-normal"
                                  >
                                    <option value="ELITS">ELITS</option>
                                    <option value="ARSIP">ARSIP</option>
                                    <option value="MENTRI">MENTRI</option>
                                    <option value="FISKAL">FISKAL</option>
                                  </select>
                                </label>
                                <label className="text-xs font-semibold text-[#08243a]">
                                  Status
                                  <select
                                    value={editPrk.status}
                                    onChange={(e) =>
                                      setEditPrk({
                                        ...editPrk,
                                        status: e.target.value as PracticumStatus,
                                      })
                                    }
                                    className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-xs font-normal"
                                  >
                                    <option value="ACTIVE">ACTIVE</option>
                                    <option value="CLOSED">CLOSED</option>
                                    <option value="DRAFT">DRAFT</option>
                                  </select>
                                </label>
                                <label className="text-xs font-semibold text-[#08243a]">
                                  Kuota
                                  <input
                                    type="number"
                                    min={1}
                                    value={editPrk.quota}
                                    onChange={(e) =>
                                      setEditPrk({ ...editPrk, quota: e.target.value })
                                    }
                                    className="mono-num mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-xs font-normal"
                                  />
                                </label>
                                <label className="text-xs font-semibold text-[#08243a]">
                                  Biaya (Rp)
                                  <input
                                    type="number"
                                    min={0}
                                    value={editPrk.fee}
                                    onChange={(e) =>
                                      setEditPrk({ ...editPrk, fee: e.target.value })
                                    }
                                    className="mono-num mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-xs font-normal"
                                  />
                                </label>
                                <label className="text-xs font-semibold text-[#08243a]">
                                  Passing Grade
                                  <input
                                    type="number"
                                    min={0}
                                    max={100}
                                    value={editPrk.passingGrade}
                                    onChange={(e) =>
                                      setEditPrk({ ...editPrk, passingGrade: e.target.value })
                                    }
                                    className="mono-num mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-xs font-normal"
                                  />
                                </label>
                                <label className="text-xs font-semibold text-[#08243a]">
                                  Bobot (Pre / Lap / Ujian)
                                  <div className="mt-1 grid grid-cols-3 gap-1">
                                    <input
                                      type="number"
                                      step="0.05"
                                      min={0}
                                      max={1}
                                      value={editPrk.pretestWeight}
                                      onChange={(e) =>
                                        setEditPrk({ ...editPrk, pretestWeight: e.target.value })
                                      }
                                      className="mono-num h-9 rounded-md border border-slate-300 bg-white px-1.5 text-xs font-normal"
                                      aria-label="Bobot pretest"
                                    />
                                    <input
                                      type="number"
                                      step="0.05"
                                      min={0}
                                      max={1}
                                      value={editPrk.reportWeight}
                                      onChange={(e) =>
                                        setEditPrk({ ...editPrk, reportWeight: e.target.value })
                                      }
                                      className="mono-num h-9 rounded-md border border-slate-300 bg-white px-1.5 text-xs font-normal"
                                      aria-label="Bobot laporan"
                                    />
                                    <input
                                      type="number"
                                      step="0.05"
                                      min={0}
                                      max={1}
                                      value={editPrk.examWeight}
                                      onChange={(e) =>
                                        setEditPrk({ ...editPrk, examWeight: e.target.value })
                                      }
                                      className="mono-num h-9 rounded-md border border-slate-300 bg-white px-1.5 text-xs font-normal"
                                      aria-label="Bobot ujian"
                                    />
                                  </div>
                                </label>
                              </div>
                              <div className="mt-3 flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setEditingPracticumId(null)}
                                  className="min-h-[34px] rounded-md border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700"
                                >
                                  Batal
                                </button>
                                <button
                                  type="button"
                                  disabled={busyKey === `upd-prk-${p.id}`}
                                  onClick={() => void handleUpdatePracticum(p.id)}
                                  className="min-h-[34px] rounded-md bg-[#1f5c43] px-3.5 text-xs font-semibold text-white"
                                >
                                  {busyKey === `upd-prk-${p.id}`
                                    ? 'Menyimpan…'
                                    : 'Simpan Perubahan'}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ) : (
                          <tr key={p.id}>
                            <td className="mono-num whitespace-nowrap py-3 pr-3 font-bold text-[#e53b27]">
                              {p.code}
                              <span className="block font-sans text-[11px] font-normal text-slate-500">
                                {p.rumpun}
                              </span>
                            </td>
                            <td className="px-3 py-3">
                              <strong className="text-[#08243a]">{p.name}</strong>
                              <span className="block text-[11px] text-slate-500">
                                {p.department}
                              </span>
                            </td>
                            <td className="mono-num px-3 py-3 text-slate-700">
                              {p._count?.registrations ?? 0} / {p.quota}
                            </td>
                            <td className="mono-num whitespace-nowrap px-3 py-3 text-slate-700">
                              Rp {p.fee.toLocaleString('id-ID')}
                            </td>
                            <td className="px-3 py-3">
                              <span
                                className={`font-semibold ${
                                  (p.status || 'ACTIVE') === 'ACTIVE'
                                    ? 'text-[#1f5c43]'
                                    : p.status === 'CLOSED'
                                      ? 'text-slate-600'
                                      : 'text-amber-700'
                                }`}
                              >
                                {p.status || 'ACTIVE'}
                              </span>
                            </td>
                            <td className="py-3 pl-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingPracticumId(p.id);
                                    setEditPrk({
                                      name: p.name,
                                      department: p.department,
                                      rumpun: p.rumpun,
                                      credits: String(p.credits ?? 2),
                                      quota: String(p.quota),
                                      fee: String(p.fee),
                                      status: p.status || 'ACTIVE',
                                      passingGrade: String(p.passingGrade ?? 60),
                                      pretestWeight: String(p.pretestWeight ?? 0.2),
                                      reportWeight: String(p.reportWeight ?? 0.4),
                                      examWeight: String(p.examWeight ?? 0.4),
                                    });
                                  }}
                                  className="inline-flex min-h-[32px] items-center gap-1 rounded border border-slate-300 bg-white px-2.5 font-semibold text-[#08243a] hover:border-[#08243a]"
                                >
                                  <Edit3 size={12} aria-hidden="true" /> Ubah
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmDialog({
                                      kind: 'delete-practicum',
                                      id: p.id,
                                      label: `${p.code} — ${p.name}`,
                                    })
                                  }
                                  className="inline-flex min-h-[32px] items-center gap-1 rounded border border-red-200 bg-red-50 px-2.5 font-semibold text-red-700 hover:bg-red-100"
                                >
                                  <Trash2 size={12} aria-hidden="true" /> Tutup
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  page={prkPage}
                  totalItems={practicums.length}
                  onChange={setPrkPage}
                />
              </section>

              {/* Transaksi Midtrans Table */}
              <section className="portal-card">
                <div className="portal-card-title">
                  <span>Transaksi Midtrans & Pengembalian Dana ({payments.length})</span>
                  <CreditCard size={18} aria-hidden="true" />
                </div>
                {payments.length === 0 ? (
                  <p className="mt-4 py-6 text-xs text-slate-500">Belum ada transaksi Midtrans.</p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2.5 pr-3 font-semibold">Order ID</th>
                          <th className="px-3 py-2.5 font-semibold">Metode</th>
                          <th className="px-3 py-2.5 font-semibold">Nominal</th>
                          <th className="px-3 py-2.5 font-semibold">Status</th>
                          <th className="py-2.5 pl-3 text-right font-semibold">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {pagedPayments.map((pay) => (
                          <tr key={pay.id}>
                            <td className="mono-num py-3 pr-3 font-semibold text-[#08243a]">
                              {pay.midtransOrderId}
                              {pay.refundReason && (
                                <span className="block font-sans text-[11px] font-normal text-slate-500">
                                  {pay.refundReason}
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-3 text-slate-600">{pay.method}</td>
                            <td className="mono-num whitespace-nowrap px-3 py-3 text-slate-700">
                              Rp {pay.amount.toLocaleString('id-ID')}
                            </td>
                            <td className="px-3 py-3">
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
                            </td>
                            <td className="py-3 pl-3 text-right">
                              {pay.status === 'SUCCESS' ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmDialog({
                                      kind: 'refund',
                                      id: pay.id,
                                      label: `${pay.midtransOrderId} (Rp ${pay.amount.toLocaleString('id-ID')})`,
                                    })
                                  }
                                  className="inline-flex min-h-[32px] items-center gap-1 rounded border border-amber-300 bg-amber-50 px-2.5 font-semibold text-amber-900 hover:bg-amber-100"
                                >
                                  <RotateCcw size={12} aria-hidden="true" /> Refund
                                </button>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <PaginationBar
                      page={payPage}
                      totalItems={payments.length}
                      onChange={setPayPage}
                    />
                  </div>
                )}
              </section>
            </>
          )}

          {/* TAB 5: PENILAIAN SIMAK, CSV IMPORT & SERTIFIKAT PQC+SBT */}
          {activeTab === 'grading' && (
            <section className="portal-card">
              <div className="portal-card-title flex-wrap gap-2">
                <span>Penilaian SIMAK, Verifikasi Berjenjang & Sertifikat PQC + SBT</span>
                <div className="flex flex-wrap items-center gap-2">
                  {(user.role === 'DOSEN' || user.role === 'KEPALA_LAB') && (
                    <button
                      type="button"
                      onClick={() => setCsvOpen((prev) => !prev)}
                      className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-[#08243a] hover:border-[#08243a]"
                    >
                      <Upload size={14} aria-hidden="true" />
                      <span>{csvOpen ? 'Tutup Impor CSV' : 'Impor Nilai CSV'}</span>
                    </button>
                  )}
                  <a
                    href="/api/v1/grades/export"
                    download
                    className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 text-xs font-semibold text-[#08243a] hover:border-[#08243a]"
                  >
                    <FileSpreadsheet size={14} aria-hidden="true" />
                    <span>Ekspor Rekap SIMAK (CSV)</span>
                  </a>
                </div>
              </div>

              {csvOpen && (
                <form
                  onSubmit={handleImportCsvGrades}
                  className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-sm font-bold text-[#08243a]">
                        Impor Nilai Massal (CSV)
                      </h3>
                      <p className="text-xs text-slate-600">
                        Format kolom: <code>NIM,Pretest,Laporan,Ujian,Catatan</code> (rentang skor
                        0–100).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadCsvTemplate}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-[#08243a] hover:border-[#08243a]"
                    >
                      <Download size={13} aria-hidden="true" /> Unduh Template CSV
                    </button>
                  </div>
                  <div className="grid gap-3 md:grid-cols-[240px_1fr]">
                    <select
                      value={csvPracticumId}
                      onChange={(e) => setCsvPracticumId(e.target.value)}
                      aria-label="Pilih praktikum untuk impor nilai CSV"
                      className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs text-[#08243a]"
                    >
                      {practicums.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.code} — {p.name}
                        </option>
                      ))}
                    </select>
                    <FileDropzone
                      id="csv-grades-dropzone"
                      accept=".csv,text/csv"
                      file={csvFile}
                      onFileChange={setCsvFile}
                      label="Pilih atau seret file .csv"
                      hint="Kolom: NIM,Pretest,Laporan,Ujian,Catatan · maks 2 MB"
                      maxSizeMb={2}
                    />
                  </div>
                  <textarea
                    rows={3}
                    value={csvText}
                    onChange={(e) => setCsvText(e.target.value)}
                    placeholder={'Atau tempel baris CSV di sini:\n210101001,85,90,88,Bagus'}
                    className="mono-num w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#08243a]"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={busyKey === 'csv-import'}
                      className="button button-primary h-10 text-xs"
                    >
                      {busyKey === 'csv-import' ? 'Mengimpor…' : 'Proses Impor Nilai'}
                    </button>
                  </div>
                  {csvResult && (
                    <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs">
                      <p className="font-semibold text-[#08243a]">
                        Berhasil diperbarui: <span className="mono-num">{csvResult.updated}</span>{' '}
                        · Gagal: <span className="mono-num">{csvResult.errors.length}</span>
                      </p>
                      {csvResult.errors.length > 0 && (
                        <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-red-700">
                          {csvResult.errors.slice(0, 8).map((errLine, idx) => (
                            <li key={idx}>{errLine}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </form>
              )}

              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <Search
                    size={14}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="search"
                    value={gradeSearch}
                    onChange={(e) => {
                      setGradeSearch(e.target.value);
                      setGradePage(1);
                    }}
                    placeholder="Cari nama mahasiswa, NIM, atau kode praktikum…"
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-xs text-[#08243a]"
                  />
                </div>
                <select
                  value={gradeFilterPrk}
                  onChange={(e) => {
                    setGradeFilterPrk(e.target.value);
                    setGradePage(1);
                  }}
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

              {filteredGradingRows.length === 0 ? (
                <p className="mt-4 py-8 text-center text-xs text-slate-500">
                  Tidak ada peserta aktif yang sesuai filter.
                </p>
              ) : (() => {
                const bulkStage: 'kalab' | 'dekanat' | null =
                  user.role === 'KEPALA_LAB'
                    ? 'kalab'
                    : user.role === 'DEKANAT'
                      ? 'dekanat'
                      : null;
                const eligibleGradeIds = bulkStage
                  ? pagedGradingRows
                      .filter((r) =>
                        bulkStage === 'kalab'
                          ? r.grade?.status === 'PUBLISHED'
                          : r.grade?.status === 'KALAB_VERIFIED',
                      )
                      .map((r) => r.grade!.id)
                  : [];
                const allEligibleChecked =
                  eligibleGradeIds.length > 0 &&
                  eligibleGradeIds.every((id) => selectedGradeIds.includes(id));

                return (
                  <div className="mt-4">
                    {bulkStage && (eligibleGradeIds.length > 0 || selectedGradeIds.length > 0) && (
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs">
                        <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-[#08243a]">
                          <input
                            type="checkbox"
                            checked={allEligibleChecked}
                            disabled={eligibleGradeIds.length === 0}
                            onChange={(e) =>
                              setSelectedGradeIds(e.target.checked ? eligibleGradeIds : [])
                            }
                            className="h-4 w-4 rounded border-slate-300 text-[#08243a]"
                          />
                          Pilih Semua Siap Verifikasi di Halaman Ini ({eligibleGradeIds.length})
                        </label>
                        {selectedGradeIds.length > 0 && (
                          <button
                            type="button"
                            disabled={busyKey === 'bulk-grade-verify'}
                            onClick={() => void handleBulkVerifyGrades(bulkStage)}
                            className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50 ${
                              bulkStage === 'kalab' ? 'bg-[#1f5c43]' : 'bg-[#e53b27]'
                            }`}
                          >
                            <CheckCircle2 size={13} aria-hidden="true" />
                            {busyKey === 'bulk-grade-verify'
                              ? 'Memproses…'
                              : bulkStage === 'kalab'
                                ? `Verifikasi Kalab Massal (${selectedGradeIds.length})`
                                : `Sahkan Dekanat Massal (${selectedGradeIds.length})`}
                          </button>
                        )}
                      </div>
                    )}
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            {bulkStage && <th className="w-8 py-2.5 pr-2 font-semibold" />}
                            <th className="py-2.5 pr-3 font-semibold">Mahasiswa</th>
                            <th className="px-3 py-2.5 font-semibold">Praktikum / Hadir</th>
                            <th className="px-3 py-2.5 font-semibold">Nilai SIMAK</th>
                            <th className="px-3 py-2.5 font-semibold">Tahap / Sertifikat</th>
                            <th className="py-2.5 pl-3 text-right font-semibold">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {pagedGradingRows.map((r) => {
                            const draft = gradeDrafts[r.id] || {
                              pretest: '85',
                              report: '85',
                              exam: '85',
                              feedbackNote: '',
                            };
                            const isDosenOrKalab =
                              user.role === 'DOSEN' || user.role === 'KEPALA_LAB';
                            const isKalab = user.role === 'KEPALA_LAB';
                            // Strict segregation of duties: Dekanat verification is DEKANAT-only
                            const isDekanat = user.role === 'DEKANAT';
                            const expanded = expandedGradeId === r.id;
                            const rowEligible =
                              Boolean(r.grade) &&
                              ((isKalab && r.grade?.status === 'PUBLISHED') ||
                                (isDekanat && r.grade?.status === 'KALAB_VERIFIED'));

                            return (
                              <Fragment key={r.id}>
                                <tr>
                                  {bulkStage && (
                                    <td className="py-3 pr-2">
                                      {rowEligible && r.grade && (
                                        <input
                                          type="checkbox"
                                          checked={selectedGradeIds.includes(r.grade.id)}
                                          aria-label={`Pilih nilai ${r.student?.name || r.id}`}
                                          onChange={(e) =>
                                            setSelectedGradeIds((prev) =>
                                              e.target.checked
                                                ? Array.from(new Set([...prev, r.grade!.id]))
                                                : prev.filter((id) => id !== r.grade!.id),
                                            )
                                          }
                                          className="h-4 w-4 rounded border-slate-300 text-[#08243a]"
                                        />
                                      )}
                                    </td>
                                  )}
                                  <td className="py-3 pr-3">
                                    <strong className="text-[#08243a]">{r.student?.name}</strong>
                                    <span className="mono-num block text-[11px] text-slate-500">
                                      {r.student?.nim || r.student?.email}
                                    </span>
                                  </td>
                                  <td className="px-3 py-3">
                                    <span className="mono-num font-bold text-[#e53b27]">
                                      {r.practicum?.code}
                                    </span>
                                    <span className="mono-num block text-[11px] text-slate-500">
                                      Hadir {r.attendanceCount}x
                                    </span>
                                  </td>
                                  <td className="px-3 py-3">
                                    {r.grade ? (
                                      <>
                                        <span className="mono-num font-bold text-[#08243a]">
                                          {r.grade.finalScore} ({r.grade.letterGrade})
                                        </span>
                                        {r.grade.feedbackNote && (
                                          <span className="block max-w-[180px] truncate text-[11px] text-slate-500">
                                            {r.grade.feedbackNote}
                                          </span>
                                        )}
                                      </>
                                    ) : (
                                      <span className="text-slate-400">Belum dinilai</span>
                                    )}
                                  </td>
                                  <td className="px-3 py-3">
                                    <span className="block font-semibold text-[#08243a]">
                                      {r.grade?.status || 'BELUM'}
                                    </span>
                                    {r.certificate && (
                                      <div className="mt-0.5 flex flex-wrap items-center gap-2">
                                        <Link
                                          href={`/verify/${encodeURIComponent(r.certificate.id)}`}
                                          className="mono-num inline-flex items-center gap-1 text-[11px] font-semibold text-[#1f5c43] hover:underline"
                                        >
                                          <Award size={12} aria-hidden="true" />
                                          {r.certificate.id} ({r.certificate.status})
                                        </Link>
                                        <a
                                          href={`/api/v1/certificates/verify/${encodeURIComponent(r.certificate.id)}?format=pdf`}
                                          download
                                          className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#08243a] underline-offset-2 hover:text-[#e53b27] hover:underline"
                                        >
                                          <FileDown size={11} aria-hidden="true" /> PDF
                                        </a>
                                      </div>
                                    )}
                                  </td>
                                  <td className="py-3 pl-3 text-right">
                                <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                  {isKalab && r.grade && r.grade.status === 'PUBLISHED' && (
                                    <button
                                      type="button"
                                      disabled={busyKey === `ver-${r.grade.id}`}
                                      onClick={() => void handleVerifyGrade(r.grade!.id, 'kalab')}
                                      className="min-h-[32px] whitespace-nowrap rounded-md bg-[#1f5c43] px-2.5 text-xs font-semibold text-white hover:opacity-90"
                                    >
                                      Verifikasi Kalab
                                    </button>
                                  )}
                                  {isDekanat && r.grade && r.grade.status === 'KALAB_VERIFIED' && (
                                    <button
                                      type="button"
                                      disabled={busyKey === `ver-${r.grade.id}`}
                                      onClick={() => void handleVerifyGrade(r.grade!.id, 'dekanat')}
                                      className="min-h-[32px] whitespace-nowrap rounded-md bg-[#e53b27] px-2.5 text-xs font-semibold text-white hover:bg-[#c82e1c]"
                                    >
                                      Sahkan Dekanat
                                    </button>
                                  )}
                                  {isDekanat &&
                                    r.certificate &&
                                    r.certificate.status === 'VALID' && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setConfirmDialog({
                                            kind: 'revoke-cert',
                                            id: r.certificate!.id,
                                            label: r.certificate!.id,
                                          })
                                        }
                                        className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 font-semibold text-red-700 hover:bg-red-100"
                                      >
                                        <ShieldAlert size={12} aria-hidden="true" /> Cabut
                                      </button>
                                    )}
                                  {(isDosenOrKalab || (isDekanat && r.grade?.isPassed)) && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedGradeId(expanded ? null : r.id)
                                      }
                                      className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 font-semibold text-[#08243a] hover:border-[#08243a]"
                                    >
                                      <span>{expanded ? 'Tutup' : 'Kelola'}</span>
                                      {expanded ? (
                                        <ChevronUp size={13} aria-hidden="true" />
                                      ) : (
                                        <ChevronDown size={13} aria-hidden="true" />
                                      )}
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>

                            {expanded && (
                              <tr key={`${r.id}-editor`} className="bg-[#F8FAFC]">
                                <td colSpan={bulkStage ? 6 : 5} className="p-4">
                                  <div className="grid gap-4 lg:grid-cols-2">
                                    {isDosenOrKalab && (
                                      <div className="space-y-3">
                                        <p className="text-xs font-bold text-[#08243a]">
                                          Input / Revisi Nilai SIMAK
                                        </p>
                                        <div className="grid grid-cols-3 gap-2">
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
                                              className="mono-num mt-1 block h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-xs font-normal"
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
                                              className="mono-num mt-1 block h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-xs font-normal"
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
                                              className="mono-num mt-1 block h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-xs font-normal"
                                            />
                                          </label>
                                        </div>
                                        <label className="block text-xs font-semibold text-[#08243a]">
                                          Catatan / Umpan Balik Dosen (opsional)
                                          <textarea
                                            rows={2}
                                            value={draft.feedbackNote}
                                            onChange={(e) =>
                                              setGradeDrafts({
                                                ...gradeDrafts,
                                                [r.id]: {
                                                  ...draft,
                                                  feedbackNote: e.target.value,
                                                },
                                              })
                                            }
                                            placeholder="Catatan evaluasi laporan atau penguasaan praktikum..."
                                            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs font-normal text-[#08243a]"
                                          />
                                        </label>
                                        <button
                                          type="button"
                                          disabled={busyKey === `grd-${r.id}`}
                                          onClick={() => void handleSubmitGrade(r.id)}
                                          className="min-h-[38px] rounded-lg bg-[#08243a] px-4 text-xs font-semibold text-white hover:bg-[#e53b27]"
                                        >
                                          {busyKey === `grd-${r.id}`
                                            ? 'Menyimpan…'
                                            : 'Simpan Nilai & Catatan'}
                                        </button>
                                      </div>
                                    )}

                                    {isDekanat && r.grade?.isPassed && (
                                      <div className="space-y-3">
                                        <p className="text-xs font-bold text-[#08243a]">
                                          Ikat Berkas Sertifikat PDF + Tanda Tangan ML-DSA-87
                                        </p>
                                        <FileDropzone
                                          id={`sign-file-${r.id}`}
                                          accept=".pdf,.png,.jpg,.jpeg"
                                          file={signFileMap[r.id] || null}
                                          onFileChange={(f) =>
                                            setSignFileMap((prev) => ({ ...prev, [r.id]: f }))
                                          }
                                          label="Pilih atau seret file sertifikat (opsional)"
                                          hint="PDF, PNG, atau JPG · di-hash SHA3-256 · maks 5 MB"
                                          maxSizeMb={5}
                                        />
                                        <button
                                          type="button"
                                          disabled={busyKey === `sign-${r.id}`}
                                          onClick={() => void handleSignCertificateFile(r)}
                                          className="min-h-[38px] rounded-lg border border-[#08243a] bg-white px-4 text-xs font-semibold text-[#08243a] hover:bg-[#08243a] hover:text-white"
                                        >
                                          {busyKey === `sign-${r.id}`
                                            ? 'Menandatangani…'
                                            : 'Ikat File PDF + ML-DSA-87'}
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                  </div>
                  <PaginationBar
                    page={gradePage}
                    totalItems={filteredGradingRows.length}
                    onChange={setGradePage}
                  />
                </div>
                );
              })()}
            </section>
          )}

          {/* TAB: LAPORAN, IZIN & TIKET BANDING */}
          {activeTab === 'services' && (
            <PortalServicesTab userRole={user.role} onChanged={() => void loadWorkspace()} />
          )}

          {/* TAB 6: AKUN, KEAMANAN & JEJAK AUDIT */}
          {activeTab === 'security' && (
            <>
              <PortalMfaCard />

              {['KEPALA_LAB', 'DEKANAT'].includes(user.role) && (
                <PortalBackupCard onRestored={() => void loadWorkspace()} />
              )}

              <div className="grid gap-6 lg:grid-cols-2">
                <section className="portal-card">
                  <div className="portal-card-title">
                    <span>Profil & Wallet Web3 Saya</span>
                    <UserCheck size={18} aria-hidden="true" />
                  </div>
                  <form onSubmit={handleSaveProfile} className="portal-form">
                    <label>
                      Nama lengkap
                      <input
                        required
                        value={profileForm.name}
                        onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                      />
                    </label>
                    <label>
                      Nomor telepon
                      <input
                        value={profileForm.phoneNumber}
                        onChange={(e) =>
                          setProfileForm({ ...profileForm, phoneNumber: e.target.value })
                        }
                        placeholder="0812xxxxxxxx"
                      />
                    </label>
                    <label>
                      Alamat Wallet EVM (opsional)
                      <input
                        value={profileForm.walletAddress}
                        onChange={(e) =>
                          setProfileForm({ ...profileForm, walletAddress: e.target.value })
                        }
                        placeholder="0x..."
                        className="mono-num"
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={busyKey === 'own-profile'}
                      className="button button-primary w-full justify-center"
                    >
                      <span>{busyKey === 'own-profile' ? 'Menyimpan…' : 'Simpan Profil'}</span>
                    </button>
                  </form>
                </section>

                <section className="portal-card">
                  <div className="portal-card-title">
                    <span>Ubah Kata Sandi Akun Saya</span>
                    <KeyRound size={18} aria-hidden="true" />
                  </div>
                  <form onSubmit={handleChangeOwnPassword} className="portal-form">
                    <label>
                      Kata sandi lama
                      <input
                        required
                        type="password"
                        value={pwForm.oldPassword}
                        onChange={(e) => setPwForm({ ...pwForm, oldPassword: e.target.value })}
                        placeholder="Kata sandi lama"
                      />
                    </label>
                    <label>
                      Kata sandi baru (min. 8 karakter)
                      <input
                        required
                        type="password"
                        minLength={8}
                        value={pwForm.newPassword}
                        onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                        placeholder="Kata sandi baru"
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={busyKey === 'own-pw'}
                      className="button button-primary w-full justify-center"
                    >
                      <span>{busyKey === 'own-pw' ? 'Menyimpan…' : 'Simpan Kata Sandi Baru'}</span>
                    </button>
                  </form>
                </section>
              </div>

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
                      onChange={(e) => {
                        setUserSearch(e.target.value);
                        setUserPage(1);
                      }}
                      placeholder="Cari nama, email, NIM, atau peran…"
                      className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-xs text-[#08243a]"
                    />
                  </div>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2.5 pr-3 font-semibold">Pengguna</th>
                          <th className="px-3 py-2.5 font-semibold">Status</th>
                          <th className="px-3 py-2.5 font-semibold">Peran</th>
                          <th className="py-2.5 pl-3 text-right font-semibold">Reset Sandi & Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {pagedUsers.map((u) => (
                          <tr key={u.id}>
                            <td className="py-3 pr-3">
                              <strong className="text-[#08243a]">{u.name}</strong>
                              <span className="mono-num block text-[11px] text-slate-500">
                                {u.email}
                                {u.nim ? ` · NIM ${u.nim}` : ''}
                              </span>
                            </td>
                            <td className="px-3 py-3">
                              <strong className={u.isActive ? 'text-[#1f5c43]' : 'text-red-600'}>
                                {u.isActive ? 'Aktif' : 'Nonaktif'}
                              </strong>
                            </td>
                            <td className="px-3 py-3">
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
                            </td>
                            <td className="py-3 pl-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={u.id === user.id || busyKey === `usr-${u.id}`}
                                  onClick={() =>
                                    void handleUpdateUser(u.id, { isActive: !u.isActive })
                                  }
                                  className="h-8 whitespace-nowrap rounded border border-slate-300 bg-white px-2.5 text-xs font-semibold text-[#08243a] hover:border-[#08243a] disabled:opacity-50"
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
                                  aria-label={`Sandi baru untuk ${u.name}`}
                                  className="h-8 w-36 rounded border border-slate-300 bg-white px-2 text-xs"
                                />
                                <button
                                  type="button"
                                  disabled={
                                    (resetPassMap[u.id] || '').length < 8 ||
                                    busyKey === `usr-${u.id}`
                                  }
                                  onClick={() =>
                                    void handleUpdateUser(u.id, {
                                      resetPassword: resetPassMap[u.id],
                                    })
                                  }
                                  className="h-8 whitespace-nowrap rounded bg-[#08243a] px-2.5 text-xs font-semibold text-white hover:bg-[#e53b27] disabled:opacity-50"
                                >
                                  Set Sandi
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <PaginationBar
                      page={userPage}
                      totalItems={filteredUsers.length}
                      onChange={setUserPage}
                    />
                  </div>
                </section>
              )}

              {auditLogs.length > 0 && (
                <section className="portal-card">
                  <div className="portal-card-title flex-wrap gap-2">
                    <span>Jejak Audit Sistem & Kriptografi ({filteredAuditLogs.length})</span>
                    <div className="flex flex-wrap items-center gap-3">
                      {auditIntegrity && (
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                            auditIntegrity.valid ? 'text-[#1f5c43]' : 'text-red-700'
                          }`}
                        >
                          {auditIntegrity.valid ? (
                            <ShieldCheck size={14} aria-hidden="true" />
                          ) : (
                            <ShieldAlert size={14} aria-hidden="true" />
                          )}
                          <span className="mono-num">
                            {auditIntegrity.valid
                              ? `Chain Valid (${auditIntegrity.chainedCount} terenkapsulasi)`
                              : `Chain Rusak di ${auditIntegrity.brokenAtId || '—'}`}
                          </span>
                        </span>
                      )}
                      <History size={18} aria-hidden="true" />
                    </div>
                  </div>
                  <div className="relative mt-4">
                    <Search
                      size={14}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="search"
                      value={auditSearch}
                      onChange={(e) => {
                        setAuditSearch(e.target.value);
                        setAuditPage(1);
                      }}
                      placeholder="Filter aksi, aktor, atau detail audit…"
                      className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-xs text-[#08243a]"
                    />
                  </div>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2.5 pr-3 font-semibold">Waktu</th>
                          <th className="px-3 py-2.5 font-semibold">Aksi</th>
                          <th className="px-3 py-2.5 font-semibold">Aktor</th>
                          <th className="py-2.5 pl-3 font-semibold">Detail</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {pagedAuditLogs.map((log) => (
                          <tr key={log.id}>
                            <td className="mono-num whitespace-nowrap py-2.5 pr-3 text-[11px] text-slate-500">
                              {new Date(log.createdAt).toLocaleString('id-ID')}
                            </td>
                            <td className="mono-num whitespace-nowrap px-3 py-2.5 font-bold text-[#e53b27]">
                              {log.action}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2.5 font-semibold text-[#08243a]">
                              {log.actorName}
                              <span className="block text-[11px] font-normal text-slate-500">
                                {log.actorRole}
                              </span>
                            </td>
                            <td className="py-2.5 pl-3 text-slate-600">{log.details}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <PaginationBar
                      page={auditPage}
                      totalItems={filteredAuditLogs.length}
                      onChange={setAuditPage}
                    />
                  </div>
                </section>
              )}
            </>
          )}
        </main>
      </div>

      {confirmModalMeta && (
        <ConfirmModal
          open={Boolean(confirmDialog)}
          title={confirmModalMeta.title}
          description={confirmModalMeta.description}
          confirmLabel={confirmModalMeta.confirmLabel}
          danger={confirmModalMeta.danger}
          requireReason={confirmModalMeta.requireReason}
          reasonLabel={confirmModalMeta.reasonLabel}
          reasonPlaceholder={confirmModalMeta.reasonPlaceholder}
          busy={confirmModalMeta.busy}
          onConfirm={handleConfirmDialogSubmit}
          onClose={() => setConfirmDialog(null)}
        />
      )}
    </div>
  );
}

export default function PortalPage() {
  return (
    <Suspense
      fallback={
        <div className="portal-subpage !max-w-[1280px]">
          <TableSkeleton rows={6} />
        </div>
      }
    >
      <PortalWorkspaceInner />
    </Suspense>
  );
}
