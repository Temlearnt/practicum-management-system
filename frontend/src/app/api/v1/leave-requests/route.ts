import crypto from 'crypto';
import path from 'path';
import { NextResponse } from 'next/server';
import {
  assertCsrfSafe,
  getAuthUser,
  getDb,
  notifyUser,
  recordAudit,
  saveDb,
  saveUploadedFileSafe,
} from '@/lib/mockDb';

const ALLOWED_EXT = new Set(['pdf', 'png', 'jpg', 'jpeg', 'docx']);

export async function GET(request: Request) {
  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  const db = getDb();
  const list = db.leaveRequests
    .filter((l) => user.role !== 'MAHASISWA' || l.userId === user.id)
    .map((l) => {
      const student = db.users.find((u) => u.id === l.userId);
      const practicum = db.practicums.find((p) => p.id === l.practicumId);
      const session = db.sessions.find((ses) => ses.id === l.sessionId);
      return {
        ...l,
        student: student ? { id: student.id, name: student.name, nim: student.nim } : null,
        practicum: practicum ? { id: practicum.id, code: practicum.code, name: practicum.name } : null,
        session: session ? { id: session.id, sessionNumber: session.sessionNumber, title: session.title } : null,
      };
    });
  return NextResponse.json(list);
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
    return NextResponse.json({ message: 'Pengajuan izin hanya untuk akun mahasiswa' }, { status: 403 });
  }

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ message: 'Format formulir tidak valid' }, { status: 400 });
  }

  const sessionId = String(formData.get('sessionId') || '').trim();
  const leaveTypeRaw = String(formData.get('leaveType') || 'PERMISSION').toUpperCase();
  const leaveType =
    leaveTypeRaw === 'SICK' || leaveTypeRaw === 'MAKEUP' ? leaveTypeRaw : 'PERMISSION';
  const reason = String(formData.get('reason') || '').trim();
  const file = formData.get('file');

  if (!sessionId || reason.length < 5) {
    return NextResponse.json({ message: 'Pilih sesi dan tuliskan alasan minimal 5 karakter' }, { status: 400 });
  }

  const db = getDb();
  const session = db.sessions.find((s) => s.id === sessionId);
  if (!session) {
    return NextResponse.json({ message: 'Sesi praktikum tidak ditemukan' }, { status: 404 });
  }
  const registration = db.registrations.find(
    (r) =>
      r.practicumId === session.practicumId &&
      r.userId === user.id &&
      (r.status === 'ACTIVE' || r.status === 'PAID' || r.status === 'COMPLETED'),
  );
  if (!registration) {
    return NextResponse.json({ message: 'Anda belum aktif di praktikum sesi ini' }, { status: 403 });
  }

  let attachmentFileName: string | undefined;
  let attachmentMimeType: string | undefined;
  let attachmentStorageKey: string | undefined;
  if (file instanceof File && file.size > 0) {
    if (file.size > 4 * 1024 * 1024) {
      return NextResponse.json({ message: 'Ukuran lampiran maksimal 4 MB' }, { status: 400 });
    }
    const ext = path.extname(file.name).replace('.', '').toLowerCase() || 'pdf';
    if (!ALLOWED_EXT.has(ext)) {
      return NextResponse.json({ message: 'Lampiran harus PDF, PNG, JPG, atau DOCX' }, { status: 400 });
    }
    const buf = Buffer.from(await file.arrayBuffer());
    attachmentStorageKey = saveUploadedFileSafe(buf, ext);
    attachmentFileName = file.name.slice(0, 120);
    attachmentMimeType = file.type || 'application/octet-stream';
  }

  const leave = {
    id: `lv-${crypto.randomUUID().slice(0, 8)}`,
    registrationId: registration.id,
    practicumId: session.practicumId,
    sessionId: session.id,
    userId: user.id,
    leaveType: leaveType as 'SICK' | 'PERMISSION' | 'MAKEUP',
    reason,
    attachmentFileName,
    attachmentMimeType,
    attachmentStorageKey,
    status: 'PENDING' as const,
    createdAt: new Date().toISOString(),
  };

  db.leaveRequests.unshift(leave);
  const staff = db.users.filter((u) => ['ASISTEN_LAB', 'DOSEN', 'KEPALA_LAB'].includes(u.role));
  for (const s of staff) {
    notifyUser(
      s.id,
      'Pengajuan Izin / Susulan Praktikum',
      `${user.name} mengajukan ${leaveType} untuk Sesi ${session.sessionNumber}.`,
      'REGISTRATION',
      '/portal?tab=services',
    );
  }
  recordAudit(
    user,
    'REQUEST_LEAVE_OR_MAKEUP',
    'LeaveRequest',
    leave.id,
    `Pengajuan ${leaveType} untuk Sesi ${session.sessionNumber}: ${reason}`,
  );
  saveDb(db);

  return NextResponse.json(leave, { status: 201 });
}
