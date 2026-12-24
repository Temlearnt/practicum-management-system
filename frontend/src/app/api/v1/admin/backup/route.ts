import { NextResponse } from 'next/server';
import {
  assertCsrfSafe,
  getAuthUser,
  getDb,
  recordAudit,
  sanitizeUser,
  saveDb,
} from '@/lib/mockDb';
import { computeBackupChecksum, verifyBackupChecksum } from '@/lib/backupChecksum';

export const dynamic = 'force-dynamic';

const MAX_RESTORE_BYTES = 10 * 1024 * 1024; // 10 MB

export async function GET(request: Request) {
  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  if (!['KEPALA_LAB', 'DEKANAT'].includes(user.role)) {
    return NextResponse.json(
      { message: 'Hanya Kepala Lab atau Dekanat yang dapat mengunduh backup sistem' },
      { status: 403 },
    );
  }

  const db = getDb();
  const payloadData = {
    users: db.users.map((u) => sanitizeUser(u)),
    practicums: db.practicums,
    sessions: db.sessions,
    modules: db.modules,
    registrations: db.registrations,
    payments: db.payments,
    attendanceRecords: db.attendanceRecords,
    grades: db.grades,
    certificates: db.certificates,
    submissions: db.submissions,
    leaveRequests: db.leaveRequests,
    appeals: db.appeals,
    notifications: db.notifications,
    auditLogs: db.auditLogs,
  };

  const checksum = computeBackupChecksum(payloadData);
  const snapshot = {
    schema: 'SIPRAM-BACKUP-1.1',
    checksumAlgorithm: 'SHA-256',
    checksum,
    exportedAt: new Date().toISOString(),
    exportedBy: user.email,
    counts: {
      users: db.users.length,
      practicums: db.practicums.length,
      sessions: db.sessions.length,
      registrations: db.registrations.length,
      payments: db.payments.length,
      attendanceRecords: db.attendanceRecords.length,
      grades: db.grades.length,
      certificates: db.certificates.length,
      submissions: db.submissions.length,
      leaveRequests: db.leaveRequests.length,
      appeals: db.appeals.length,
      auditLogs: db.auditLogs.length,
    },
    data: payloadData,
  };

  recordAudit(
    user,
    'EXPORT_DB_BACKUP',
    'System',
    'backup',
    `Mengunduh snapshot backup tersanitasi (${db.users.length} pengguna, ${db.certificates.length} sertifikat, SHA-256 ${checksum.slice(0, 12)}…)`,
  );
  saveDb(db);

  const dateStamp = new Date().toISOString().slice(0, 10);
  return new NextResponse(JSON.stringify(snapshot, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="sipram-backup-${dateStamp}.json"`,
      'Cache-Control': 'no-store',
      'X-Backup-Checksum': checksum,
    },
  });
}

export async function POST(request: Request) {
  if (!assertCsrfSafe(request)) {
    return NextResponse.json({ message: 'Permintaan lintas situs ditolak (CSRF).' }, { status: 403 });
  }

  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  if (!['KEPALA_LAB', 'DEKANAT'].includes(user.role)) {
    return NextResponse.json(
      { message: 'Hanya Kepala Lab atau Dekanat yang dapat memulihkan backup sistem.' },
      { status: 403 },
    );
  }

  const contentLength = Number(request.headers.get('content-length') || 0);
  if (contentLength > MAX_RESTORE_BYTES) {
    return NextResponse.json({ message: 'Ukuran file backup melebihi batas 10 MB.' }, { status: 413 });
  }

  let body: {
    schema?: string;
    checksum?: string;
    data?: Record<string, unknown>;
  };

  try {
    const raw = await request.text();
    if (raw.length > MAX_RESTORE_BYTES) {
      return NextResponse.json({ message: 'Ukuran file backup melebihi batas 10 MB.' }, { status: 413 });
    }
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ message: 'Format JSON backup tidak valid.' }, { status: 400 });
  }

  if (
    !body ||
    !['SIPRAM-BACKUP-1.0', 'SIPRAM-BACKUP-1.1'].includes(String(body.schema || '')) ||
    !body.data ||
    typeof body.data !== 'object'
  ) {
    return NextResponse.json(
      { message: 'Skema file backup tidak dikenali (wajib SIPRAM-BACKUP-1.0 / 1.1).' },
      { status: 400 },
    );
  }

  if (body.schema === 'SIPRAM-BACKUP-1.1') {
    if (!body.checksum || !verifyBackupChecksum(body.data, body.checksum)) {
      return NextResponse.json(
        {
          message:
            'Checksum SHA-256 backup tidak cocok! File mungkin telah berubah atau rusak sehingga pemulihan dibatalkan.',
        },
        { status: 422 },
      );
    }
  }

  const incoming = body.data;
  const requiredArrays = [
    'practicums',
    'sessions',
    'registrations',
    'payments',
    'attendanceRecords',
    'grades',
    'certificates',
  ];
  for (const key of requiredArrays) {
    if (!Array.isArray(incoming[key])) {
      return NextResponse.json(
        { message: `Koleksi '${key}' tidak ditemukan atau bukan array di dalam backup.` },
        { status: 400 },
      );
    }
  }

  const db = getDb();

  // Preserve credentials (passwordSalt/passwordHash/totpSecret) for existing users
  // so sanitized backups never lock anyone out or strip MFA secrets.
  if (Array.isArray(incoming.users)) {
    const existingById = new Map(db.users.map((u) => [u.id, u]));
    for (const rawUser of incoming.users) {
      if (!rawUser || typeof rawUser !== 'object') continue;
      const u = rawUser as Record<string, unknown>;
      const id = typeof u.id === 'string' ? u.id : '';
      const existing = id ? existingById.get(id) : undefined;
      if (existing) {
        if (typeof u.name === 'string' && u.name.trim()) existing.name = u.name.trim();
        if (typeof u.phoneNumber === 'string') existing.phoneNumber = u.phoneNumber;
        if (typeof u.walletAddress === 'string') existing.walletAddress = u.walletAddress;
        if (typeof u.nim === 'string') existing.nim = u.nim;
        if (typeof u.nip === 'string') existing.nip = u.nip;
      }
    }
  }

  // Restore operational collections atomically
  db.practicums = incoming.practicums as typeof db.practicums;
  db.sessions = incoming.sessions as typeof db.sessions;
  if (Array.isArray(incoming.modules)) db.modules = incoming.modules as typeof db.modules;
  db.registrations = incoming.registrations as typeof db.registrations;
  db.payments = incoming.payments as typeof db.payments;
  db.attendanceRecords = incoming.attendanceRecords as typeof db.attendanceRecords;
  db.grades = incoming.grades as typeof db.grades;
  db.certificates = incoming.certificates as typeof db.certificates;
  if (Array.isArray(incoming.submissions)) db.submissions = incoming.submissions as typeof db.submissions;
  if (Array.isArray(incoming.leaveRequests)) db.leaveRequests = incoming.leaveRequests as typeof db.leaveRequests;
  if (Array.isArray(incoming.appeals)) db.appeals = incoming.appeals as typeof db.appeals;
  if (Array.isArray(incoming.notifications)) db.notifications = incoming.notifications as typeof db.notifications;

  recordAudit(
    user,
    'RESTORE_DB_BACKUP',
    'System',
    'backup',
    `Memulihkan data dari backup ${body.schema} (${db.practicums.length} praktikum, ${db.registrations.length} pendaftaran, ${db.certificates.length} sertifikat)`,
  );
  saveDb(db);

  return NextResponse.json({
    ok: true,
    message: 'Backup berhasil dipulihkan. Kredensial login dan 2FA pengguna tetap aman.',
    restored: {
      practicums: db.practicums.length,
      sessions: db.sessions.length,
      registrations: db.registrations.length,
      payments: db.payments.length,
      attendanceRecords: db.attendanceRecords.length,
      grades: db.grades.length,
      certificates: db.certificates.length,
      submissions: db.submissions.length,
    },
  });
}
