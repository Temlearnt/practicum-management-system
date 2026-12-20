import { NextResponse } from 'next/server';
import {
  assertCsrfSafe,
  getAuthUser,
  getDb,
  notifyUser,
  recordAudit,
  saveDb,
} from '@/lib/mockDb';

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

  const body = (await request.json().catch(() => null)) as {
    action?: 'approve' | 'reject' | 'cancel';
    reason?: string;
    rejectionReason?: string;
  } | null;

  const db = getDb();
  const registration = db.registrations.find((r) => r.id === params.id);
  if (!registration) {
    return NextResponse.json({ message: 'Pendaftaran tidak ditemukan' }, { status: 404 });
  }

  const practicum = db.practicums.find((p) => p.id === registration.practicumId);
  const student = db.users.find((u) => u.id === registration.userId);

  if (body?.action === 'approve') {
    if (user.role !== 'KEPALA_LAB' && user.role !== 'DOSEN' && user.role !== 'DEKANAT') {
      return NextResponse.json({ message: 'Tidak memiliki izin menyetujui pendaftaran' }, { status: 403 });
    }
    if (registration.status !== 'PENDING') {
      return NextResponse.json({ message: 'Pendaftaran tidak berstatus menunggu' }, { status: 400 });
    }
    registration.status = 'APPROVED';
    registration.approvedAt = new Date().toISOString();
    registration.approvedBy = user.id;
    notifyUser(
      registration.userId,
      `Pendaftaran ${practicum?.code || ''} Disetujui`,
      `Pendaftaran praktikum ${practicum?.name || ''} disetujui. Silakan selesaikan pembayaran melalui Midtrans di menu Cek Status.`,
      'REGISTRATION',
      '/cek-status',
    );
    recordAudit(
      user,
      'APPROVE_REGISTRATION',
      'Registration',
      registration.id,
      `Menyetujui pendaftaran ${student?.name || registration.userId} (${practicum?.code || ''})`,
    );
    saveDb(db);
    return NextResponse.json(registration);
  }

  if (body?.action === 'reject') {
    if (user.role !== 'KEPALA_LAB' && user.role !== 'DEKANAT') {
      return NextResponse.json({ message: 'Hanya Kepala Lab atau Dekanat yang dapat menolak' }, { status: 403 });
    }
    registration.status = 'REJECTED';
    const rawReason = body.reason ?? body.rejectionReason;
    registration.rejectedReason = rawReason?.trim() || 'Prasyarat akademik belum terpenuhi';
    notifyUser(
      registration.userId,
      `Pendaftaran ${practicum?.code || ''} Ditolak`,
      `Alasan penolakan: ${registration.rejectedReason}`,
      'REGISTRATION',
      '/cek-status',
    );
    recordAudit(
      user,
      'REJECT_REGISTRATION',
      'Registration',
      registration.id,
      `Menolak pendaftaran: ${registration.rejectedReason}`,
    );
    saveDb(db);
    return NextResponse.json(registration);
  }

  if (body?.action === 'cancel') {
    if (registration.userId !== user.id && user.role !== 'KEPALA_LAB') {
      return NextResponse.json({ message: 'Anda tidak berhak membatalkan pendaftaran ini' }, { status: 403 });
    }
    if (registration.status === 'COMPLETED') {
      return NextResponse.json({ message: 'Praktikum yang sudah selesai tidak dapat dibatalkan' }, { status: 400 });
    }
    registration.status = 'CANCELLED';
    registration.cancelledAt = new Date().toISOString();
    recordAudit(user, 'CANCEL_REGISTRATION', 'Registration', registration.id, 'Pendaftaran dibatalkan');
    saveDb(db);
    return NextResponse.json(registration);
  }

  return NextResponse.json({ message: 'Aksi tidak dikenali' }, { status: 400 });
}
