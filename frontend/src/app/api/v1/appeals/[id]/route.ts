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

const replySchema = z.object({
  status: z.enum(['IN_REVIEW', 'RESOLVED']),
  response: z.string().trim().min(3, 'Tanggapan minimal 3 karakter').max(1000),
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
  if (!['DOSEN', 'KEPALA_LAB', 'DEKANAT'].includes(user.role)) {
    return NextResponse.json(
      { message: 'Hanya Dosen, Kepala Lab, atau Dekanat yang dapat menanggapi tiket' },
      { status: 403 },
    );
  }

  const raw = await request.json().catch(() => null);
  const parsed = replySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { message: parsed.error.issues[0]?.message || 'Tanggapan tiket tidak valid' },
      { status: 400 },
    );
  }

  const db = getDb();
  const ticket = db.appeals.find((a) => a.id === params.id);
  if (!ticket) {
    return NextResponse.json({ message: 'Tiket tidak ditemukan' }, { status: 404 });
  }

  ticket.status = parsed.data.status;
  ticket.response = parsed.data.response;
  ticket.respondedBy = user.id;
  ticket.updatedAt = new Date().toISOString();

  notifyUser(
    ticket.userId,
    `Tiket "${ticket.subject}" Diperbarui`,
    `Status: ${ticket.status}. Tanggapan: ${ticket.response}`,
    'ACCOUNT',
    '/cek-status',
  );
  recordAudit(
    user,
    'RESPOND_APPEAL_TICKET',
    'AppealTicket',
    ticket.id,
    `Tanggapan tiket (${ticket.status}): ${ticket.subject}`,
  );
  saveDb(db);

  return NextResponse.json(ticket);
}
