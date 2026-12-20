import crypto from 'crypto';
import { NextResponse } from 'next/server';
import {
  attachSessionCookie,
  getDb,
  hashPassword,
  recordAudit,
  sanitizeUser,
  saveDb,
  signToken,
} from '@/lib/mockDb';

import { checkRateLimit, getClientIp } from '@/lib/rateLimit';

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request.headers);
    const rate = checkRateLimit(`register:${ip}`, 8, 10 * 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          message: `Terlalu banyak percobaan pendaftaran. Coba lagi dalam ${rate.retryAfterSeconds} detik.`,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(rate.retryAfterSeconds) },
        },
      );
    }

    const body = (await request.json().catch(() => null)) as {
      name?: string;
      email?: string;
      nim?: string;
      password?: string;
    } | null;

    const name = body?.name?.trim();
    const email = body?.email?.trim().toLowerCase();
    const nim = body?.nim?.trim();
    const password = body?.password;

    if (!name || !email || !password) {
      return NextResponse.json({ message: 'Nama, email, dan kata sandi wajib diisi' }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json({ message: 'Kata sandi minimal 8 karakter' }, { status: 400 });
    }

    const db = getDb();
    const existing = db.users.find(
      (u) => u.email.toLowerCase() === email || (nim && u.nim === nim),
    );
    if (existing) {
      return NextResponse.json({ message: 'Akun dengan email atau NIM tersebut sudah terdaftar' }, { status: 409 });
    }

    const { salt, hash } = hashPassword(password);
    const newUser = {
      id: `usr-${crypto.randomUUID()}`,
      name,
      email,
      nim: nim || undefined,
      role: 'MAHASISWA' as const,
      passwordSalt: salt,
      passwordHash: hash,
      isActive: true,
    };
    db.users.push(newUser);
    recordAudit(newUser, 'REGISTER_STUDENT', 'User', newUser.id, `Registrasi akun mahasiswa baru (${email})`);
    saveDb(db);

    const accessToken = signToken({ sub: newUser.id, role: newUser.role, type: 'access' });
    const refreshToken = signToken({ sub: newUser.id, role: newUser.role, type: 'refresh' }, 30 * 24 * 3600);

    const response = NextResponse.json(
      {
        accessToken,
        refreshToken,
        user: sanitizeUser(newUser),
      },
      { status: 201 },
    );
    return attachSessionCookie(response, accessToken);
  } catch {
    return NextResponse.json({ message: 'Gagal mendaftarkan akun' }, { status: 500 });
  }
}
