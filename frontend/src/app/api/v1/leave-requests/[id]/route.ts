import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  assertCsrfSafe,
  getAuthUser,
  getDb,
  notifyUser,
  recordAudit,
  saveDb,
} from '@/lib/mockDb';

const decisionSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  reviewNote: z.string().trim().max(400).optional(),
});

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
    return NextResponse.json({ message: 'Hanya staf laboratorium yang dapat memproses izin' }, { status: 403 });
  }

  const raw = await request.json().catch(() => null);
  const parsed = decisionSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ message: 'Status keputusan izin tidak valid' }, { status: 400 });
  }

  const db = getDb();
  const leave = db.leaveRequests.find((l) => l.id === params.id);
  if (!leave) {
    return NextResponse.json({ message: 'Pengajuan izin tidak ditemukan' }, { status: 404 });
  }

  leave.status = parsed.data.status;
  leave.reviewNote = parsed.data.reviewNote || undefined;
  leave.reviewedBy = user.id;
  leave.reviewedAt = new Date().toISOString();

  notifyUser(
    leave.userId,
    parsed.data.status === 'APPROVED' ? 'Izin / Susulan Disetujui' : 'Izin / Susulan Ditolak',
    `Pengajuan ${leave.leaveType} Anda telah ${parsed.data.status === 'APPROVED' ? 'disetujui' : 'ditolak'}.${leave.reviewNote ? ` Catatan: ${leave.reviewNote}` : ''}`,
    'REGISTRATION',
    '/jadwal',
  );
  recordAudit(
    user,
    'REVIEW_LEAVE_REQUEST',
    'LeaveRequest',
    leave.id,
    `Keputusan izin ${leave.leaveType}: ${leave.status}`,
  );
  saveDb(db);

  return NextResponse.json(leave);
}
