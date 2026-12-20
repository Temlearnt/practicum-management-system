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

const bulkSchema = z.object({
  registrationIds: z.array(z.string().min(1)).min(1, 'Pilih minimal satu pendaftaran'),
  action: z.enum(['approve']),
});

export async function POST(request: Request) {
  if (!assertCsrfSafe(request)) {
    return NextResponse.json({ message: 'Permintaan lintas origin ditolak' }, { status: 403 });
  }
  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'KEPALA_LAB' && user.role !== 'DEKANAT') {
    return NextResponse.json({ message: 'Hanya Kepala Lab atau Dekanat yang dapat menyetujui massal' }, { status: 403 });
  }

  const raw = await request.json().catch(() => null);
  const parsed = bulkSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { message: parsed.error.issues[0]?.message || 'Daftar pendaftaran tidak valid' },
      { status: 400 },
    );
  }

  const db = getDb();
  let updated = 0;
  const now = new Date().toISOString();
  for (const id of parsed.data.registrationIds) {
    const reg = db.registrations.find((r) => r.id === id && r.status === 'PENDING');
    if (!reg) continue;
    const prk = db.practicums.find((p) => p.id === reg.practicumId);
    reg.status = 'APPROVED';
    reg.approvedAt = now;
    reg.approvedBy = user.id;
    notifyUser(
      reg.userId,
      'Pendaftaran Disetujui',
      `Pendaftaran praktikum ${prk?.name || ''} telah disetujui. Silakan selesaikan pembayaran melalui Midtrans.`,
      'REGISTRATION',
      '/cek-status',
    );
    updated += 1;
  }

  if (updated > 0) {
    recordAudit(
      user,
      'BULK_APPROVE_REGISTRATIONS',
      'Registration',
      'batch',
      `Menyetujui massal ${updated} pendaftaran praktikum`,
    );
    saveDb(db);
  }

  return NextResponse.json({ updated });
}
