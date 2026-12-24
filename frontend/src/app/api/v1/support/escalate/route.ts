import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  assertCsrfSafe,
  getAuthUser,
  getDb,
  recordAudit,
  saveDb,
} from '@/lib/mockDb';
import { buildCsMailtoUrl, CS_CONTACT } from '@/lib/supportRag';

export const dynamic = 'force-dynamic';

const escalateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(120),
  nim: z.string().trim().max(30).optional(),
  subject: z.string().trim().min(4).max(140),
  message: z.string().trim().min(10).max(1500),
});

export async function POST(request: Request) {
  if (!assertCsrfSafe(request)) {
    return NextResponse.json({ message: 'Permintaan lintas situs ditolak.' }, { status: 403 });
  }

  let data: z.infer<typeof escalateSchema>;
  try {
    const raw = await request.json();
    const parsed = escalateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { message: 'Mohon lengkapi nama, email valid, subjek (min 4 karakter), dan uraian kendala (min 10 karakter).' },
        { status: 400 },
      );
    }
    data = parsed.data;
  } catch {
    return NextResponse.json({ message: 'Format permintaan tidak valid.' }, { status: 400 });
  }

  const db = getDb();
  const user = getAuthUser(request);
  const ticketId = `cs-${crypto.randomUUID().slice(0, 8)}`;
  const createdAt = new Date().toISOString();

  // Signed-in students create a real tracked ticket visible in staff /portal inbox
  if (user) {
    db.appeals.unshift({
      id: ticketId,
      userId: user.id,
      category: 'OTHER',
      subject: `[CS] ${data.subject}`,
      message: `${data.message}\n\nKontak pelapor: ${data.name} (${data.email}${data.nim ? ` · NIM ${data.nim}` : ''})`,
      status: 'OPEN',
      createdAt,
      updatedAt: createdAt,
    });
    saveDb(db);
    recordAudit(
      user,
      'ESCALATE_CS_TICKET',
      'Appeal',
      ticketId,
      `Eskalasi kendala dari chatbot CS: ${data.subject}`,
    );
  }

  const mailtoUrl = buildCsMailtoUrl({
    subject: `[SIPRAM Tiket ${ticketId.toUpperCase()}] ${data.subject}`,
    body: [
      'Halo CS Laboratorium Fakultas Teknik UNKRIS,',
      '',
      `ID Tiket: ${ticketId.toUpperCase()}`,
      `Nama: ${data.name}`,
      `Email: ${data.email}`,
      data.nim ? `NIM: ${data.nim}` : '',
      '',
      'Uraian kendala:',
      data.message,
    ]
      .filter(Boolean)
      .join('\n'),
  });

  return NextResponse.json({
    ok: true,
    ticketId: ticketId.toUpperCase(),
    trackedInPortal: Boolean(user),
    message: user
      ? `Tiket bantuan ${ticketId.toUpperCase()} berhasil dikirim ke tim staf Laboratorium. Anda dapat memantaunya di menu Cek Status.`
      : `Laporan ${ticketId.toUpperCase()} dicatat. Silakan klik Kirim Email untuk melanjutkan korespondensi langsung dengan ${CS_CONTACT.email}.`,
    csContact: CS_CONTACT,
    mailtoUrl,
  });
}
