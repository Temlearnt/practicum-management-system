import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  attachSessionCookie,
  getDb,
  recordAudit,
  sanitizeUser,
  saveDb,
  signToken,
  verifyPassword,
} from '@/lib/mockDb';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { verifyTotpCode } from '@/lib/totp';

const loginSchema = z.object({
  email: z.string().trim().email('Format email tidak valid').transform((v) => v.toLowerCase()),
  password: z.string().min(1, 'Kata sandi wajib diisi'),
  totpCode: z.string().trim().optional(),
});

export async function POST(request: Request) {
  try {
    const raw = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { message: parsed.error.issues[0]?.message || 'Email dan kata sandi wajib diisi' },
        { status: 400 },
      );
    }

    const { email, password, totpCode } = parsed.data;
    const ip = getClientIp(request.headers);
    const rate = checkRateLimit(`login:${ip}:${email}`, 10, 5 * 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          message: `Terlalu banyak percobaan masuk. Coba lagi dalam ${rate.retryAfterSeconds} detik.`,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(rate.retryAfterSeconds) },
        },
      );
    }

    const db = getDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
      return NextResponse.json({ message: 'Email atau kata sandi salah' }, { status: 401 });
    }

    if (!user.isActive) {
      return NextResponse.json({ message: 'Akun tidak aktif' }, { status: 401 });
    }

    // Enforce RFC 6238 TOTP 2FA if enabled on this account
    if (user.totpEnabled && user.totpSecret) {
      if (!totpCode) {
        return NextResponse.json(
          {
            mfaRequired: true,
            message: 'Masukkan kode OTP 6 digit dari aplikasi authenticator Anda.',
          },
          { status: 401 },
        );
      }
      if (!verifyTotpCode(user.totpSecret, totpCode)) {
        return NextResponse.json(
          {
            mfaRequired: true,
            message: 'Kode OTP tidak valid atau sudah kedaluwarsa.',
          },
          { status: 401 },
        );
      }
    }

    const accessToken = signToken({ sub: user.id, role: user.role, type: 'access' });
    const refreshToken = signToken({ sub: user.id, role: user.role, type: 'refresh' }, 30 * 24 * 3600);

    recordAudit(
      user,
      user.totpEnabled ? 'LOGIN_EMAIL_MFA' : 'LOGIN_EMAIL',
      'User',
      user.id,
      `Login berhasil (${user.role}${user.totpEnabled ? ', TOTP terverifikasi' : ''})`,
    );
    saveDb(db);

    const response = NextResponse.json({
      accessToken,
      refreshToken,
      user: sanitizeUser(user),
    });
    return attachSessionCookie(response, accessToken);
  } catch {
    return NextResponse.json({ message: 'Gagal memproses login' }, { status: 500 });
  }
}
