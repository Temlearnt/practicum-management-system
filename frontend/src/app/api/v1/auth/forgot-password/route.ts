import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { getDb, notifyUser, saveDb } from '@/lib/mockDb';

import { checkRateLimit, getClientIp } from '@/lib/rateLimit';

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const rate = checkRateLimit(`forgot:${ip}`, 6, 10 * 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        message: `Terlalu banyak permintaan reset sandi. Coba lagi dalam ${rate.retryAfterSeconds} detik.`,
      },
      {
        status: 429,
        headers: { 'Retry-After': String(rate.retryAfterSeconds) },
      },
    );
  }

  const body = (await request.json().catch(() => null)) as { email?: string } | null;
  const email = body?.email?.trim().toLowerCase() || '';

  if (!email || !email.includes('@')) {
    return NextResponse.json({ message: 'Masukkan alamat email UNKRIS yang valid' }, { status: 400 });
  }

  const db = getDb();
  const user = db.users.find((u) => u.email.toLowerCase() === email && u.isActive);

  if (user) {
    if (!Array.isArray(db.passwordResetRequests)) {
      db.passwordResetRequests = [];
    }
    const alreadyPending = db.passwordResetRequests.some(
      (r) => r.userId === user.id && !r.resolvedAt,
    );
    if (!alreadyPending) {
      db.passwordResetRequests.unshift({
        id: `rst-${crypto.randomUUID().slice(0, 8)}`,
        userId: user.id,
        email: user.email,
        requestedAt: new Date().toISOString(),
      });
      const admins = db.users.filter((u) => u.role === 'KEPALA_LAB' || u.role === 'DEKANAT');
      for (const admin of admins) {
        notifyUser(
          admin.id,
          'Permintaan Reset Kata Sandi',
          `${user.name} (${user.email}) meminta reset kata sandi. Proses melalui menu Kelola Akun.`,
          'ACCOUNT',
          '/portal',
        );
      }
      saveDb(db);
    }
  }

  // Selalu kembalikan respons generik agar status keberadaan akun tidak bocor
  return NextResponse.json({
    accepted: true,
    message:
      'Jika email terdaftar dan aktif, permintaan reset sandi telah dikirimkan ke Kepala Lab/Dekanat untuk diverifikasi.',
  });
}
