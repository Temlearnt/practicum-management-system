import { NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { z } from 'zod';
import {
  assertCsrfSafe,
  getAuthUser,
  getDb,
  recordAudit,
  saveDb,
} from '@/lib/mockDb';
import { buildOtpAuthUri, generateTotpSecret, verifyTotpCode } from '@/lib/totp';

const toggleSchema = z.object({
  action: z.enum(['enable', 'disable']),
  code: z.string().trim().min(6, 'Masukkan kode OTP 6 digit').max(8),
});

export async function GET(request: Request) {
  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  return NextResponse.json({
    enabled: Boolean(user.totpEnabled),
    hasPendingSetup: Boolean(user.totpSecret && !user.totpEnabled),
  });
}

export async function POST(request: Request) {
  if (!assertCsrfSafe(request)) {
    return NextResponse.json({ message: 'Permintaan lintas origin ditolak' }, { status: 403 });
  }
  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const db = getDb();
  const dbUser = db.users.find((u) => u.id === user.id);
  if (!dbUser) {
    return NextResponse.json({ message: 'Akun tidak ditemukan' }, { status: 404 });
  }

  const secret = generateTotpSecret(20);
  dbUser.totpSecret = secret;
  dbUser.totpEnabled = false;
  saveDb(db);

  const otpauthUri = buildOtpAuthUri(dbUser.email, secret, 'SIPRAM FT UNKRIS');
  const qrDataUrl = await QRCode.toDataURL(otpauthUri, {
    width: 220,
    margin: 2,
    color: { dark: '#08243a', light: '#ffffff' },
  });

  return NextResponse.json({
    secret,
    otpauthUri,
    qrDataUrl,
  });
}

export async function PATCH(request: Request) {
  if (!assertCsrfSafe(request)) {
    return NextResponse.json({ message: 'Permintaan lintas origin ditolak' }, { status: 403 });
  }
  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const raw = await request.json().catch(() => null);
  const parsed = toggleSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { message: parsed.error.issues[0]?.message || 'Kode OTP wajib diisi' },
      { status: 400 },
    );
  }

  const db = getDb();
  const dbUser = db.users.find((u) => u.id === user.id);
  if (!dbUser || !dbUser.totpSecret) {
    return NextResponse.json({ message: 'Setup 2FA belum dimulai' }, { status: 400 });
  }

  if (!verifyTotpCode(dbUser.totpSecret, parsed.data.code)) {
    return NextResponse.json({ message: 'Kode OTP tidak valid. Periksa waktu perangkat Anda.' }, { status: 400 });
  }

  if (parsed.data.action === 'enable') {
    dbUser.totpEnabled = true;
    recordAudit(dbUser, 'MFA_ENABLED', 'User', dbUser.id, 'Mengaktifkan verifikasi dua langkah (TOTP 2FA)');
    saveDb(db);
    return NextResponse.json({ enabled: true, message: 'Verifikasi dua langkah (TOTP 2FA) berhasil diaktifkan.' });
  }

  dbUser.totpEnabled = false;
  dbUser.totpSecret = undefined;
  recordAudit(dbUser, 'MFA_DISABLED', 'User', dbUser.id, 'Menonaktifkan verifikasi dua langkah (TOTP 2FA)');
  saveDb(db);
  return NextResponse.json({ enabled: false, message: 'Verifikasi dua langkah (TOTP 2FA) dinonaktifkan.' });
}
