import { NextResponse } from 'next/server';
import {
  assertCsrfSafe,
  getAuthUser,
  getDb,
  hashPassword,
  notifyUser,
  recordAudit,
  saveDb,
  verifyPassword,
} from '@/lib/mockDb';

export async function POST(request: Request) {
  if (!assertCsrfSafe(request)) {
    return NextResponse.json({ message: 'Permintaan lintas origin ditolak' }, { status: 403 });
  }

  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    oldPassword?: string;
    newPassword?: string;
  } | null;

  const oldPassword = body?.oldPassword || '';
  const newPassword = body?.newPassword || '';

  if (newPassword.length < 8) {
    return NextResponse.json(
      { message: 'Kata sandi baru minimal 8 karakter' },
      { status: 400 },
    );
  }

  if (!verifyPassword(oldPassword, user.passwordSalt, user.passwordHash)) {
    return NextResponse.json({ message: 'Kata sandi lama tidak sesuai' }, { status: 401 });
  }

  const db = getDb();
  const dbUser = db.users.find((u) => u.id === user.id);
  if (!dbUser) {
    return NextResponse.json({ message: 'Akun tidak ditemukan' }, { status: 404 });
  }

  const { salt, hash } = hashPassword(newPassword);
  dbUser.passwordSalt = salt;
  dbUser.passwordHash = hash;

  notifyUser(
    dbUser.id,
    'Kata Sandi Diperbarui',
    'Kata sandi akun SIPRAM Anda berhasil diubah.',
    'ACCOUNT',
  );
  recordAudit(dbUser, 'CHANGE_OWN_PASSWORD', 'User', dbUser.id, 'Mengubah kata sandi akun sendiri');
  saveDb(db);

  return NextResponse.json({ updated: true, message: 'Kata sandi berhasil diperbarui' });
}
