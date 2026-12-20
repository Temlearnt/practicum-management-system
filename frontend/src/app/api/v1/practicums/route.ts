import crypto from 'crypto';
import { NextResponse } from 'next/server';
import {
  assertCsrfSafe,
  getAuthUser,
  getDb,
  recordAudit,
  saveDb,
} from '@/lib/mockDb';

export async function GET(request: Request) {
  const user = getAuthUser(request);

  const { searchParams } = new URL(request.url);
  const status = searchParams.get('status');
  const department = searchParams.get('department');
  const rumpun = searchParams.get('rumpun');

  const db = getDb();
  const filtered = db.practicums
    .filter(
      (p) =>
        (!status || p.status === status) &&
        (!department || p.department === department) &&
        (!rumpun || p.rumpun === rumpun) &&
        (user ? true : p.status !== 'DRAFT'),
    )
    .map((p) => ({
      ...p,
      lecturers: db.lecturers
        .filter((l) => l.practicumId === p.id)
        .map((l) => {
          const lecturer = db.users.find((u) => u.id === l.userId);
          return {
            id: l.id,
            practicumId: l.practicumId,
            userId: l.userId,
            isCoordinator: l.isCoordinator,
            user: lecturer ? { id: lecturer.id, name: lecturer.name } : null,
          };
        }),
      sessions: db.sessions
        .filter((s) => s.practicumId === p.id)
        .sort((a, b) => a.sessionNumber - b.sessionNumber)
        .map((s) =>
          user
            ? s
            : {
                id: s.id,
                practicumId: s.practicumId,
                sessionNumber: s.sessionNumber,
                title: s.title,
                description: s.description,
                scheduledAt: s.scheduledAt,
                duration: s.duration,
                location: s.location,
                isOnline: s.isOnline,
              },
        ),
      modules: db.modules
        .filter((m) => m.practicumId === p.id)
        .sort((a, b) => a.sessionNumber - b.sessionNumber)
        .map((m) => ({
          id: m.id,
          practicumId: m.practicumId,
          sessionNumber: m.sessionNumber,
          title: m.title,
          description: m.description,
          fileName: m.fileName,
          mimeType: m.mimeType,
          fileSize: m.fileSize,
          sha3Hash: m.sha3Hash,
          ipfsHash: m.ipfsHash,
          ipfsUrl: m.ipfsUrl,
          uploadedAt: m.uploadedAt,
          hasStoredFile: Boolean(m.storageKey),
        })),
      _count: {
        registrations: db.registrations.filter(
          (r) =>
            r.practicumId === p.id &&
            r.status !== 'CANCELLED' &&
            r.status !== 'REFUNDED' &&
            r.status !== 'REJECTED',
        ).length,
        sessions: db.sessions.filter((s) => s.practicumId === p.id).length,
      },
    }));

  return NextResponse.json(filtered);
}

export async function POST(request: Request) {
  if (!assertCsrfSafe(request)) {
    return NextResponse.json({ message: 'Permintaan lintas origin ditolak' }, { status: 403 });
  }
  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'KEPALA_LAB' && user.role !== 'DEKANAT') {
    return NextResponse.json(
      { message: 'Hanya Kepala Lab atau Dekanat yang dapat membuat praktikum baru' },
      { status: 403 },
    );
  }

  const body = (await request.json().catch(() => null)) as {
    code?: string;
    name?: string;
    description?: string;
    department?: string;
    rumpun?: 'ELITS' | 'ARSIP' | 'MENTRI' | 'FISKAL';
    credits?: number;
    quota?: number;
    fee?: number;
    firstSessionTitle?: string;
    firstSessionDate?: string;
    firstSessionLocation?: string;
  } | null;

  const code = body?.code?.trim().toUpperCase();
  const name = body?.name?.trim();
  const department = body?.department?.trim() || 'Teknik Informatika';
  const rumpun = body?.rumpun || 'ELITS';
  if (!code || !name) {
    return NextResponse.json({ message: 'Kode dan nama praktikum wajib diisi' }, { status: 400 });
  }

  const db = getDb();
  if (db.practicums.some((p) => p.code.toUpperCase() === code)) {
    return NextResponse.json({ message: `Kode praktikum ${code} sudah terdaftar` }, { status: 409 });
  }

  const id = `prk-${crypto.randomUUID().slice(0, 8)}`;
  const practicum = {
    id,
    code,
    name,
    description: body?.description?.trim() || `Praktikum ${name} Fakultas Teknik UNKRIS.`,
    department,
    rumpun,
    credits: Number(body?.credits) || 1,
    quota: Math.max(5, Number(body?.quota) || 25),
    fee: Math.max(0, Number(body?.fee) || 150000),
    status: 'ACTIVE' as const,
    pretestWeight: 0.2,
    reportWeight: 0.4,
    examWeight: 0.4,
    passingGrade: 60,
    createdAt: new Date().toISOString(),
  };

  db.practicums.unshift(practicum);

  const sessionDate =
    body?.firstSessionDate && !Number.isNaN(Date.parse(body.firstSessionDate))
      ? new Date(body.firstSessionDate).toISOString()
      : new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();

  db.sessions.push({
    id: `ses-${crypto.randomUUID().slice(0, 8)}`,
    practicumId: id,
    sessionNumber: 1,
    title: body?.firstSessionTitle?.trim() || `Pengenalan & Kontrak ${name}`,
    description: `Sesi pembuka praktikum ${code}.`,
    scheduledAt: sessionDate,
    duration: 150,
    location: body?.firstSessionLocation?.trim() || `Lab ${rumpun} · FT UNKRIS`,
    isOnline: false,
  });

  recordAudit(user, 'CREATE_PRACTICUM', 'Practicum', id, `Membuka praktikum ${code} — ${name}`);
  saveDb(db);

  return NextResponse.json(practicum, { status: 201 });
}
