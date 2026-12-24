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
import { sha3Hex } from '@/lib/pqc';

const ALLOWED_EXT = new Set(['pdf', 'docx', 'doc', 'zip', 'txt', 'png', 'jpg', 'jpeg']);
const MAX_BYTES = 5 * 1024 * 1024;

export async function GET(request: Request) {
  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  const db = getDb();
  const list = db.submissions
    .filter((s) => user.role !== 'MAHASISWA' || s.userId === user.id)
    .map((s) => {
      const student = db.users.find((u) => u.id === s.userId);
      const practicum = db.practicums.find((p) => p.id === s.practicumId);
      const session = db.sessions.find((ses) => ses.id === s.sessionId);
      return {
        ...s,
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
    return NextResponse.json({ message: 'Hanya mahasiswa yang dapat mengumpulkan laporan' }, { status: 403 });
  }

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ message: 'Format formulir tidak valid' }, { status: 400 });
  }

  const sessionId = String(formData.get('sessionId') || '').trim();
  const title = String(formData.get('title') || '').trim();
  const notes = String(formData.get('notes') || '').trim();
  const file = formData.get('file');

  if (!sessionId || !title) {
    return NextResponse.json({ message: 'Sesi dan judul laporan wajib diisi' }, { status: 400 });
  }
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ message: 'Berkas laporan wajib diunggah' }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ message: 'Ukuran berkas maksimal 5 MB' }, { status: 400 });
  }

  const rawExt = path.extname(file.name).replace('.', '').toLowerCase() || 'pdf';
  if (!ALLOWED_EXT.has(rawExt)) {
    return NextResponse.json(
      { message: 'Format berkas harus PDF, DOCX, ZIP, TXT, PNG, atau JPG' },
      { status: 400 },
    );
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
    return NextResponse.json(
      { message: 'Anda belum berstatus peserta aktif pada praktikum ini' },
      { status: 403 },
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const sha3Hash = sha3Hex(buffer);
  const storageKey = saveUploadedFileSafe(buffer, rawExt);

  const priorVersions = db.submissions.filter(
    (s) => s.sessionId === session.id && s.userId === user.id,
  ).length;
  const sessionStartMs = new Date(session.scheduledAt).getTime();
  const deadlineMs =
    Number.isFinite(sessionStartMs)
      ? sessionStartMs + (Number(session.duration) || 120) * 60 * 1000 + 48 * 60 * 60 * 1000
      : null;
  const submittedAt = new Date().toISOString();
  const isLate = deadlineMs !== null ? Date.now() > deadlineMs : false;

  const submission = {
    id: `sub-${crypto.randomUUID().slice(0, 8)}`,
    registrationId: registration.id,
    practicumId: session.practicumId,
    sessionId: session.id,
    userId: user.id,
    title,
    notes: notes || undefined,
    fileName: file.name.slice(0, 120),
    mimeType: file.type || 'application/octet-stream',
    fileSize: file.size,
    storageKey,
    sha3Hash,
    status: 'SUBMITTED' as const,
    version: priorVersions + 1,
    isLate,
    submittedAt,
  };

  db.submissions.unshift(submission);
  const staff = db.users.filter((u) => ['ASISTEN_LAB', 'DOSEN', 'KEPALA_LAB'].includes(u.role));
  for (const s of staff) {
    notifyUser(
      s.id,
      'Laporan Praktikum Masuk',
      `${user.name} mengumpulkan "${title}" (${file.name}) pada Sesi ${session.sessionNumber}.`,
      'REGISTRATION',
      '/portal?tab=services',
    );
  }
  recordAudit(
    user,
    'SUBMIT_LAB_REPORT',
    'Submission',
    submission.id,
    `Mengumpulkan laporan "${title}" Sesi ${session.sessionNumber} (SHA3 ${sha3Hash.slice(0, 12)}…)`,
  );
  saveDb(db);

  return NextResponse.json(submission, { status: 201 });
}
