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
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const db = getDb();
  if (user.role === 'MAHASISWA') {
    const mine = db.registrations.filter((r) => r.userId === user.id);
    return NextResponse.json(mine);
  }

  const rows = db.registrations
    .slice()
    .sort((a, b) => new Date(b.registeredAt).getTime() - new Date(a.registeredAt).getTime())
    .map((r) => {
      const student = db.users.find((u) => u.id === r.userId);
      const practicum = db.practicums.find((p) => p.id === r.practicumId);
      const payment = db.payments
        .filter((p) => p.registrationId === r.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
      const grade = db.grades.find((g) => g.registrationId === r.id) || null;
      const certificate =
        db.certificates.find((c) => c.practicumId === r.practicumId && c.userId === r.userId) || null;
      const attendanceCount = db.attendanceRecords.filter((a) => a.registrationId === r.id).length;

      return {
        ...r,
        student: student
          ? { id: student.id, name: student.name, nim: student.nim, email: student.email }
          : null,
        practicum: practicum
          ? {
              id: practicum.id,
              code: practicum.code,
              name: practicum.name,
              fee: practicum.fee,
              department: practicum.department,
            }
          : null,
        payment: payment || null,
        grade,
        certificate,
        attendanceCount,
      };
    });

  return NextResponse.json(rows);
}

export async function POST(request: Request) {
  if (!assertCsrfSafe(request)) {
    return NextResponse.json({ message: 'Permintaan lintas origin ditolak' }, { status: 403 });
  }
  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'MAHASISWA') {
    return NextResponse.json({ message: 'Hanya mahasiswa yang dapat mendaftar praktikum' }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as { practicumId?: string } | null;
  const practicumId = body?.practicumId?.trim();
  if (!practicumId) {
    return NextResponse.json({ message: 'practicumId wajib diisi' }, { status: 400 });
  }

  const db = getDb();
  const practicum = db.practicums.find((p) => p.id === practicumId);
  if (!practicum) {
    return NextResponse.json({ message: 'Praktikum tidak ditemukan' }, { status: 404 });
  }
  if (practicum.status !== 'ACTIVE') {
    return NextResponse.json({ message: 'Praktikum tidak sedang buka pendaftaran' }, { status: 400 });
  }

  const existing = db.registrations.find(
    (r) => r.practicumId === practicumId && r.userId === user.id && r.status !== 'CANCELLED',
  );
  if (existing) {
    return NextResponse.json({ message: 'Anda sudah terdaftar di praktikum ini' }, { status: 409 });
  }

  const currentCount = db.registrations.filter(
    (r) => r.practicumId === practicumId && r.status !== 'CANCELLED' && r.status !== 'REFUNDED',
  ).length;
  if (currentCount >= practicum.quota) {
    return NextResponse.json({ message: 'Kuota praktikum sudah penuh' }, { status: 400 });
  }

  const registration = {
    id: `reg-${crypto.randomUUID()}`,
    practicumId,
    userId: user.id,
    status: 'PENDING' as const,
    registeredAt: new Date().toISOString(),
  };
  db.registrations.unshift(registration);
  recordAudit(
    user,
    'SUBMIT_REGISTRATION',
    'Registration',
    registration.id,
    `Mendaftar ${practicum.code} (${practicum.name})`,
  );
  saveDb(db);

  return NextResponse.json(registration, { status: 201 });
}
