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

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } },
) {
  if (!assertCsrfSafe(request)) {
    return NextResponse.json({ message: 'Permintaan lintas origin ditolak' }, { status: 403 });
  }

  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  if (!['ASISTEN_LAB', 'DOSEN', 'KEPALA_LAB', 'DEKANAT'].includes(user.role)) {
    return NextResponse.json({ message: 'Akses ditolak' }, { status: 403 });
  }

  const db = getDb();
  const session = db.sessions.find((s) => s.id === params.id);
  if (!session) {
    return NextResponse.json({ message: 'Sesi tidak ditemukan' }, { status: 404 });
  }

  const body = (await request.json().catch(() => null)) as {
    title?: string;
    description?: string;
    scheduledAt?: string;
    duration?: number;
    location?: string;
    isOnline?: boolean;
    meetingUrl?: string;
  } | null;

  if (body?.meetingUrl !== undefined && !isValidMeetingUrl(body.meetingUrl.trim())) {
    return NextResponse.json({ message: 'Tautan pertemuan daring harus HTTPS' }, { status: 400 });
  }

  if (body?.title?.trim()) session.title = body.title.trim();
  if (body?.description !== undefined) session.description = body.description.trim();
  if (body?.scheduledAt && !Number.isNaN(Date.parse(body.scheduledAt))) {
    session.scheduledAt = new Date(body.scheduledAt).toISOString();
  }
  if (body?.duration !== undefined && !Number.isNaN(Number(body.duration))) {
    session.duration = Math.max(30, Math.min(480, Number(body.duration)));
  }
  if (body?.location?.trim()) session.location = body.location.trim();
  if (body?.isOnline !== undefined) session.isOnline = Boolean(body.isOnline);
  if (body?.meetingUrl !== undefined) session.meetingUrl = body.meetingUrl.trim() || undefined;

  recordAudit(
    user,
    'UPDATE_SESSION',
    'Session',
    session.id,
    `Memperbarui Sesi ${session.sessionNumber}: ${session.title} (${session.location})`,
  );
  saveDb(db);

  return NextResponse.json(session);
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } },
) {
  if (!assertCsrfSafe(request)) {
    return NextResponse.json({ message: 'Permintaan lintas origin ditolak' }, { status: 403 });
  }

  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  if (!['DOSEN', 'KEPALA_LAB', 'DEKANAT'].includes(user.role)) {
    return NextResponse.json(
      { message: 'Hanya Dosen, Kepala Lab, atau Dekanat yang dapat menghapus sesi' },
      { status: 403 },
    );
  }

  const db = getDb();
  const idx = db.sessions.findIndex((s) => s.id === params.id);
  if (idx === -1) {
    return NextResponse.json({ message: 'Sesi tidak ditemukan' }, { status: 404 });
  }

  const [removed] = db.sessions.splice(idx, 1);
  db.attendanceQRs = db.attendanceQRs.filter((q) => q.sessionId !== removed.id);

  recordAudit(
    user,
    'DELETE_SESSION',
    'Session',
    removed.id,
    `Menghapus Sesi ${removed.sessionNumber}: ${removed.title}`,
  );
  saveDb(db);

  return NextResponse.json({ deleted: true, id: removed.id });
}
