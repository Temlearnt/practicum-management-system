import { NextResponse } from 'next/server';
import {
  attachSessionCookie,
  getDb,
  recordAudit,
  sanitizeUser,
  saveDb,
  signToken,
  verifyPassword,
} from '@/lib/mockDb';

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as { email?: string; password?: string } | null;
    const email = body?.email?.trim().toLowerCase();
    const password = body?.password;

    if (!email || !password) {
      return NextResponse.json({ message: 'Email dan kata sandi wajib diisi' }, { status: 400 });
    }

    const db = getDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
      return NextResponse.json({ message: 'Email atau kata sandi salah' }, { status: 401 });
    }

    if (!user.isActive) {
      return NextResponse.json({ message: 'Akun tidak aktif' }, { status: 401 });
    }

    const accessToken = signToken({ sub: user.id, role: user.role, type: 'access' });
    const refreshToken = signToken({ sub: user.id, role: user.role, type: 'refresh' }, 30 * 24 * 3600);

    recordAudit(user, 'LOGIN_EMAIL', 'User', user.id, `Login berhasil (${user.role})`);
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
