import crypto from 'crypto';
import { NextResponse } from 'next/server';
import {
  assertCsrfSafe,
  getAuthUser,
  getDb,
  recordAudit,
  saveDb,
} from '@/lib/mockDb';

function isValidMeetingUrl(raw?: string): boolean {
  if (!raw) return true;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export async function GET(request: Request) {
  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const practicumId = searchParams.get('practicumId');
  const db = getDb();
  const list = db.sessions
    .filter((s) => !practicumId || s.practicumId === practicumId)
    .sort((a, b) => a.sessionNumber - b.sessionNumber);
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
  if (!['ASISTEN_LAB', 'DOSEN', 'KEPALA_LAB', 'DEKANAT'].includes(user.role)) {
    return NextResponse.json(
      { message: 'Hanya staf laboratorium atau dosen yang dapat menambah sesi praktikum' },
      { status: 403 },
    );
  }

  const body = (await request.json().catch(() => null)) as {
    practicumId?: string;
    sessionNumber?: number;
    title?: string;
    description?: string;
    scheduledAt?: string;
    duration?: number;
    location?: string;
    isOnline?: boolean;
    meetingUrl?: string;
  } | null;

  const practicumId = body?.practicumId?.trim() || '';
  const title = body?.title?.trim() || '';
  if (!practicumId || !title) {
    return NextResponse.json({ message: 'Praktikum dan judul sesi wajib diisi' }, { status: 400 });
  }

  const meetingUrl = body?.meetingUrl?.trim() || undefined;
  if (!isValidMeetingUrl(meetingUrl)) {
    return NextResponse.json({ message: 'Tautan pertemuan daring harus menggunakan HTTPS' }, { status: 400 });
  }

  const db = getDb();
  const practicum = db.practicums.find((p) => p.id === practicumId);
  if (!practicum) {
    return NextResponse.json({ message: 'Praktikum tidak ditemukan' }, { status: 404 });
  }

  const existingNums = db.sessions
    .filter((s) => s.practicumId === practicumId)
    .map((s) => s.sessionNumber);
  const nextNumber =
    body?.sessionNumber && Number(body.sessionNumber) >= 1
      ? Number(body.sessionNumber)
      : (existingNums.length ? Math.max(...existingNums) : 0) + 1;

  const scheduledAt =
    body?.scheduledAt && !Number.isNaN(Date.parse(body.scheduledAt))
      ? new Date(body.scheduledAt).toISOString()
      : new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();

  const session = {
    id: `ses-${crypto.randomUUID().slice(0, 8)}`,
    practicumId,
    sessionNumber: nextNumber,
    title,
    description: body?.description?.trim() || `Sesi pertemuan ke-${nextNumber} ${practicum.name}`,
    scheduledAt,
    duration: Math.max(30, Math.min(480, Number(body?.duration) || 150)),
    location: body?.location?.trim() || `Lab ${practicum.rumpun} · FT UNKRIS`,
    isOnline: Boolean(body?.isOnline),
    meetingUrl,
  };

  db.sessions.push(session);
  recordAudit(
    user,
    'CREATE_SESSION',
    'Session',
    session.id,
    `Menambah Sesi ${session.sessionNumber} (${practicum.code}): ${session.title}`,
  );
  saveDb(db);

  return NextResponse.json(session, { status: 201 });
}
