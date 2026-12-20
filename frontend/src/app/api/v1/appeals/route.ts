import crypto from 'crypto';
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

const appealSchema = z.object({
  category: z.enum(['GRADE_APPEAL', 'PAYMENT', 'TECHNICAL', 'OTHER']),
  subject: z.string().trim().min(4, 'Subjek minimal 4 karakter').max(140),
  message: z.string().trim().min(10, 'Pesan minimal 10 karakter').max(1000),
  practicumId: z.string().trim().optional(),
  gradeId: z.string().trim().optional(),
});

export async function GET(request: Request) {
  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  const db = getDb();
  const list = db.appeals
    .filter((a) => user.role !== 'MAHASISWA' || a.userId === user.id)
    .map((a) => {
      const student = db.users.find((u) => u.id === a.userId);
      const practicum = a.practicumId ? db.practicums.find((p) => p.id === a.practicumId) : null;
      return {
        ...a,
        student: student ? { id: student.id, name: student.name, nim: student.nim, email: student.email } : null,
        practicum: practicum ? { id: practicum.id, code: practicum.code, name: practicum.name } : null,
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

  const raw = await request.json().catch(() => null);
  const parsed = appealSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { message: parsed.error.issues[0]?.message || 'Formulir bantuan/banding tidak valid' },
      { status: 400 },
    );
  }

  const db = getDb();
  const now = new Date().toISOString();
  const ticket = {
    id: `tkt-${crypto.randomUUID().slice(0, 8)}`,
    userId: user.id,
    practicumId: parsed.data.practicumId || undefined,
    gradeId: parsed.data.gradeId || undefined,
    category: parsed.data.category,
    subject: parsed.data.subject,
    message: parsed.data.message,
    status: 'OPEN' as const,
    createdAt: now,
    updatedAt: now,
  };

  db.appeals.unshift(ticket);
  const staff = db.users.filter((u) => ['DOSEN', 'KEPALA_LAB', 'DEKANAT'].includes(u.role));
  for (const s of staff) {
    notifyUser(
      s.id,
      parsed.data.category === 'GRADE_APPEAL' ? 'Banding Nilai Baru' : 'Tiket Bantuan Baru',
      `${user.name}: ${ticket.subject}`,
      'ACCOUNT',
      '/portal?tab=services',
    );
  }
  recordAudit(
    user,
    'CREATE_APPEAL_TICKET',
    'AppealTicket',
    ticket.id,
    `Tiket ${ticket.category}: ${ticket.subject}`,
  );
  saveDb(db);

  return NextResponse.json(ticket, { status: 201 });
}
