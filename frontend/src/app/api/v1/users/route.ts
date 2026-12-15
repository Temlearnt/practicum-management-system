import { NextResponse } from 'next/server';
import {
  assertCsrfSafe,
  getAuthUser,
  getDb,
  hashPassword,
  notifyUser,
  recordAudit,
  Role,
  sanitizeUser,
  saveDb,
} from '@/lib/mockDb';

const ALLOWED_ROLES: Role[] = ['MAHASISWA', 'ASISTEN_LAB', 'DOSEN', 'KEPALA_LAB', 'DEKANAT'];

export async function GET(request: Request) {
  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'KEPALA_LAB' && user.role !== 'DEKANAT') {
    return NextResponse.json(
      { message: 'Hanya Kepala Lab atau Dekanat yang dapat mengelola pengguna' },
      { status: 403 },
    );
  }

  const db = getDb();
  return NextResponse.json({
    users: db.users.map((u) => sanitizeUser(u)),
    pendingResets: (db.passwordResetRequests || []).filter((r) => !r.resolvedAt),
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
  if (user.role !== 'KEPALA_LAB' && user.role !== 'DEKANAT') {
    return NextResponse.json({ message: 'Akses ditolak' }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as {
    userId?: string;
    role?: Role;
    isActive?: boolean;
    resetPassword?: string;
  } | null;

  const targetId = body?.userId?.trim();
  if (!targetId) {
    return NextResponse.json({ message: 'userId wajib diisi' }, { status: 400 });
  }

  const db = getDb();
  const target = db.users.find((u) => u.id === targetId);
  if (!target) {
    return NextResponse.json({ message: 'Pengguna tidak ditemukan' }, { status: 404 });
  }

  const changes: string[] = [];

  if (body?.role && ALLOWED_ROLES.includes(body.role) && body.role !== target.role) {
    if (target.id === user.id) {
      return NextResponse.json(
        { message: 'Tidak dapat mengubah peran akun sendiri yang sedang aktif' },
        { status: 400 },
      );
    }
    const oldRole = target.role;
    target.role = body.role;
    changes.push(`peran ${oldRole} → ${body.role}`);
  }

  if (typeof body?.isActive === 'boolean' && body.isActive !== target.isActive) {
    if (target.id === user.id && !body.isActive) {
      return NextResponse.json(
        { message: 'Tidak dapat menonaktifkan akun sendiri' },
        { status: 400 },
      );
    }
    target.isActive = body.isActive;
    changes.push(body.isActive ? 'diaktifkan' : 'dinonaktifkan');
  }

  if (body?.resetPassword !== undefined) {
    const newPass = body.resetPassword.trim();
    if (newPass.length < 8) {
      return NextResponse.json(
        { message: 'Kata sandi baru minimal 8 karakter' },
        { status: 400 },
      );
    }
    const { salt, hash } = hashPassword(newPass);
    target.passwordSalt = salt;
    target.passwordHash = hash;
    for (const req of db.passwordResetRequests || []) {
      if (req.userId === target.id && !req.resolvedAt) {
        req.resolvedAt = new Date().toISOString();
        req.resolvedBy = user.id;
      }
    }
    notifyUser(
      target.id,
      'Kata Sandi Direset Admin Lab',
      'Kata sandi akun Anda telah diperbarui oleh Kepala Lab/Dekanat. Segera ganti setelah login.',
      'ACCOUNT',
      '/portal',
    );
    changes.push('kata sandi direset');
  }

  if (changes.length === 0) {
    return NextResponse.json({ message: 'Tidak ada perubahan yang dikirimkan' }, { status: 400 });
  }

  recordAudit(
    user,
    'UPDATE_USER_ACCOUNT',
    'User',
    target.id,
    `Memperbarui akun ${target.email}: ${changes.join(', ')}`,
  );
  saveDb(db);

  return NextResponse.json({
    user: sanitizeUser(target),
    changes,
  });
}
