import crypto from 'crypto';
import { NextResponse } from 'next/server';
import QRCode from 'qrcode';
import {
  assertCsrfSafe,
  getAuthUser,
  getDb,
  recordAudit,
  saveDb,
} from '@/lib/mockDb';
import {
  ROTATION_WINDOW_SECONDS,
  deriveRotatingToken,
  getCurrentWindowInfo,
  verifyRotatingToken,
} from '@/lib/attendanceQr';

export async function GET(request: Request) {
  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const sessionId = searchParams.get('sessionId');
  const db = getDb();

  if (user.role === 'MAHASISWA') {
    const mine = db.attendanceRecords.filter(
      (r) => r.userId === user.id && (!sessionId || r.sessionId === sessionId),
    );
    return NextResponse.json({ records: mine, activeQRs: [] });
  }

  const records = db.attendanceRecords
    .filter((r) => !sessionId || r.sessionId === sessionId)
    .map((r) => {
      const student = db.users.find((u) => u.id === r.userId);
      const session = db.sessions.find((s) => s.id === r.sessionId);
      const practicum = db.practicums.find((p) => p.id === r.practicumId);
      return {
        ...r,
        student: student ? { id: student.id, name: student.name, nim: student.nim } : null,
        session: session ? { id: session.id, title: session.title, sessionNumber: session.sessionNumber } : null,
        practicum: practicum ? { id: practicum.id, code: practicum.code, name: practicum.name } : null,
      };
    });

  const activeQRs = await Promise.all(
    db.attendanceQRs
      .filter((q) => !sessionId || q.sessionId === sessionId)
      .map(async (q) => {
        const session = db.sessions.find((s) => s.id === q.sessionId);
        const practicum = db.practicums.find((p) => p.id === q.practicumId);
        const { windowIndex, secondsRemaining } = getCurrentWindowInfo();
        const currentToken =
          q.rotatingSecret && session && practicum
            ? deriveRotatingToken(practicum.code, session.sessionNumber, q.rotatingSecret, windowIndex)
            : q.token;
        const qrDataUrl = await QRCode.toDataURL(currentToken, {
          width: 240,
          margin: 2,
          color: { dark: '#08243a', light: '#ffffff' },
        });
        return {
          ...q,
          token: currentToken,
          rotating: Boolean(q.rotatingSecret),
          rotationSeconds: q.rotatingSecret ? ROTATION_WINDOW_SECONDS : undefined,
          secondsRemaining: q.rotatingSecret ? secondsRemaining : undefined,
          qrDataUrl,
          session: session ? { id: session.id, title: session.title, sessionNumber: session.sessionNumber } : null,
          practicum: practicum ? { id: practicum.id, code: practicum.code, name: practicum.name } : null,
        };
      }),
  );

  let roster: Array<{
    registrationId: string;
    userId: string;
    studentName: string;
    nim: string;
    status: 'PRESENT' | 'LATE' | 'ABSENT' | 'UNMARKED';
    scannedAt: string | null;
  }> = [];

  if (sessionId) {
    const targetSession = db.sessions.find((s) => s.id === sessionId);
    if (targetSession) {
      const enrolled = db.registrations.filter(
        (r) =>
          r.practicumId === targetSession.practicumId &&
          ['ACTIVE', 'PAID', 'COMPLETED'].includes(r.status),
      );
      roster = enrolled.map((reg) => {
        const student = db.users.find((u) => u.id === reg.userId);
        const att = db.attendanceRecords.find(
          (a) => a.sessionId === sessionId && a.userId === reg.userId,
        );
        return {
          registrationId: reg.id,
          userId: reg.userId,
          studentName: student?.name || reg.userId,
          nim: student?.nim || '-',
          status: att ? att.status : 'UNMARKED',
          scannedAt: att ? att.scannedAt : null,
        };
      });
    }
  }

  return NextResponse.json({ records, activeQRs, roster });
}

export async function POST(request: Request) {
  if (!assertCsrfSafe(request)) {
    return NextResponse.json({ message: 'Permintaan lintas origin ditolak' }, { status: 403 });
  }

  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    action?: 'generate-qr' | 'scan' | 'mark';
    sessionId?: string;
    validMinutes?: number;
    token?: string;
    registrationId?: string;
    status?: 'PRESENT' | 'LATE' | 'ABSENT';
  } | null;

  const db = getDb();

  if (body?.action === 'generate-qr') {
    if (!['ASISTEN_LAB', 'DOSEN', 'KEPALA_LAB', 'DEKANAT'].includes(user.role)) {
      return NextResponse.json(
        { message: 'Hanya Asisten Lab, Dosen, atau Kepala Lab yang dapat membuat QR presensi' },
        { status: 403 },
      );
    }

    const session = db.sessions.find((s) => s.id === body.sessionId);
    if (!session) {
      return NextResponse.json({ message: 'Sesi praktikum tidak ditemukan' }, { status: 404 });
    }

    const practicum = db.practicums.find((p) => p.id === session.practicumId);
    const validMinutes = Math.min(180, Math.max(5, Number(body.validMinutes) || 45));
    const rotatingSecret = crypto.randomBytes(16).toString('hex');
    const { windowIndex, secondsRemaining } = getCurrentWindowInfo();
    const token = deriveRotatingToken(
      practicum?.code || 'LAB',
      session.sessionNumber,
      rotatingSecret,
      windowIndex,
    );

    const qrRecord = {
      id: `aqr-${crypto.randomUUID().slice(0, 8)}`,
      practicumId: session.practicumId,
      sessionId: session.id,
      token,
      rotatingSecret,
      expiresAt: new Date(Date.now() + validMinutes * 60 * 1000).toISOString(),
      createdBy: user.id,
      createdAt: new Date().toISOString(),
    };

    db.attendanceQRs = db.attendanceQRs.filter((q) => q.sessionId !== session.id);
    db.attendanceQRs.unshift(qrRecord);

    const qrDataUrl = await QRCode.toDataURL(token, {
      width: 260,
      margin: 2,
      color: { dark: '#08243a', light: '#ffffff' },
    });

    recordAudit(
      user,
      'GENERATE_ATTENDANCE_QR',
      'AttendanceQR',
      qrRecord.id,
      `Membuat token QR rotasi ${ROTATION_WINDOW_SECONDS}s ${practicum?.code || ''} Sesi ${session.sessionNumber}`,
    );
    saveDb(db);

    return NextResponse.json(
      {
        ...qrRecord,
        rotating: true,
        rotationSeconds: ROTATION_WINDOW_SECONDS,
        secondsRemaining,
        qrDataUrl,
      },
      { status: 201 },
    );
  }

  if (body?.action === 'scan') {
    if (user.role !== 'MAHASISWA') {
      return NextResponse.json({ message: 'Presensi QR hanya untuk akun mahasiswa' }, { status: 403 });
    }
    const token = body.token?.trim();
    if (!token) {
      return NextResponse.json({ message: 'Token presensi wajib diisi' }, { status: 400 });
    }

    const nowMs = Date.now();
    const qr = db.attendanceQRs.find((q) => {
      if (q.token.toUpperCase() === token.toUpperCase()) return true;
      if (!q.rotatingSecret) return false;
      const ses = db.sessions.find((s) => s.id === q.sessionId);
      const prk = db.practicums.find((p) => p.id === q.practicumId);
      if (!ses || !prk) return false;
      return verifyRotatingToken(token, prk.code, ses.sessionNumber, q.rotatingSecret, nowMs);
    });
    if (!qr) {
      return NextResponse.json(
        { message: 'Token QR tidak valid atau sudah kedaluwarsa (rotasi 30 detik). Pindai ulang QR di layar proyektor.' },
        { status: 404 },
      );
    }
    if (new Date(qr.expiresAt).getTime() < nowMs) {
      return NextResponse.json({ message: 'Sesi presensi QR sudah berakhir' }, { status: 400 });
    }

    const registration = db.registrations.find(
      (r) =>
        r.practicumId === qr.practicumId &&
        r.userId === user.id &&
        (r.status === 'ACTIVE' || r.status === 'PAID' || r.status === 'COMPLETED'),
    );
    if (!registration) {
      return NextResponse.json(
        { message: 'Anda belum berstatus aktif/lunas pada praktikum ini' },
        { status: 403 },
      );
    }

    const duplicate = db.attendanceRecords.find(
      (a) => a.sessionId === qr.sessionId && a.userId === user.id,
    );
    if (duplicate) {
      return NextResponse.json({ message: 'Presensi Anda pada sesi ini sudah tercatat', record: duplicate });
    }

    const record = {
      id: `att-${crypto.randomUUID().slice(0, 8)}`,
      sessionId: qr.sessionId,
      practicumId: qr.practicumId,
      registrationId: registration.id,
      userId: user.id,
      status: 'PRESENT' as const,
      scannedAt: new Date().toISOString(),
    };
    db.attendanceRecords.unshift(record);
    recordAudit(user, 'SCAN_ATTENDANCE', 'AttendanceRecord', record.id, `Presensi hadir pada sesi ${qr.sessionId}`);
    saveDb(db);

    return NextResponse.json({ message: 'Presensi berhasil dicatat', record }, { status: 201 });
  }

  if (body?.action === 'mark') {
    if (!['ASISTEN_LAB', 'DOSEN', 'KEPALA_LAB', 'DEKANAT'].includes(user.role)) {
      return NextResponse.json(
        { message: 'Hanya staf laboratorium yang dapat mencatat presensi manual' },
        { status: 403 },
      );
    }
    const session = db.sessions.find((s) => s.id === body.sessionId);
    const registration = db.registrations.find((r) => r.id === body.registrationId);
    const status = body.status;
    if (!session || !registration || !status || !['PRESENT', 'LATE', 'ABSENT'].includes(status)) {
      return NextResponse.json(
        { message: 'sessionId, registrationId, dan status (PRESENT/LATE/ABSENT) wajib valid' },
        { status: 400 },
      );
    }
    if (registration.practicumId !== session.practicumId) {
      return NextResponse.json(
        { message: 'Peserta tidak terdaftar pada praktikum sesi ini' },
        { status: 400 },
      );
    }

    let existing = db.attendanceRecords.find(
      (a) => a.sessionId === session.id && a.userId === registration.userId,
    );
    if (existing) {
      existing.status = status;
      existing.scannedAt = new Date().toISOString();
    } else {
      existing = {
        id: `att-${crypto.randomUUID().slice(0, 8)}`,
        sessionId: session.id,
        practicumId: session.practicumId,
        registrationId: registration.id,
        userId: registration.userId,
        status,
        scannedAt: new Date().toISOString(),
      };
      db.attendanceRecords.unshift(existing);
    }
    const student = db.users.find((u) => u.id === registration.userId);
    recordAudit(
      user,
      'MANUAL_ATTENDANCE',
      'AttendanceRecord',
      existing.id,
      `Presensi manual ${student?.name || registration.userId} Sesi ${session.sessionNumber}: ${status}`,
    );
    saveDb(db);
    return NextResponse.json({ message: 'Status presensi diperbarui', record: existing });
  }

  return NextResponse.json({ message: 'Aksi presensi tidak valid' }, { status: 400 });
}
