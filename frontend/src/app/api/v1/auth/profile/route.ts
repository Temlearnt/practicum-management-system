import { NextResponse } from 'next/server';
import {
  assertCsrfSafe,
  getAuthUser,
  getDb,
  recordAudit,
  sanitizeUser,
  saveDb,
} from '@/lib/mockDb';

export async function PATCH(request: Request) {
  if (!assertCsrfSafe(request)) {
    return NextResponse.json({ message: 'Permintaan lintas origin ditolak' }, { status: 403 });
  }

  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    name?: string;
    phoneNumber?: string;
    walletAddress?: string;
  } | null;

  const db = getDb();
  const dbUser = db.users.find((u) => u.id === user.id);
  if (!dbUser) {
    return NextResponse.json({ message: 'Akun tidak ditemukan' }, { status: 404 });
  }

  if (body?.name !== undefined) {
    const trimmed = body.name.trim();
    if (trimmed.length < 2) {
      return NextResponse.json({ message: 'Nama minimal 2 karakter' }, { status: 400 });
    }
    dbUser.name = trimmed;
  }

  if (body?.phoneNumber !== undefined) {
    const cleaned = body.phoneNumber.trim();
    if (cleaned && !/^[0-9+\-\s]{7,20}$/.test(cleaned)) {
      return NextResponse.json({ message: 'Nomor telepon tidak valid' }, { status: 400 });
    }
    dbUser.phoneNumber = cleaned || undefined;
  }

  if (body?.walletAddress !== undefined) {
    const wallet = body.walletAddress.trim();
    if (wallet && !/^0x[a-fA-F0-9]{40}$/.test(wallet)) {
      return NextResponse.json(
        { message: 'Alamat wallet harus berupa alamat EVM valid (0x diikuti 40 karakter heksadesimal)' },
        { status: 400 },
      );
    }
    if (wallet) {
      const taken = db.users.find(
        (u) => u.id !== dbUser.id && u.walletAddress?.toLowerCase() === wallet.toLowerCase(),
      );
      if (taken) {
        return NextResponse.json(
          { message: 'Alamat wallet tersebut sudah tertaut ke akun lain' },
          { status: 409 },
        );
      }
    }
    dbUser.walletAddress = wallet || undefined;
  }

  recordAudit(
    dbUser,
    'UPDATE_PROFILE',
    'User',
    dbUser.id,
    `Memperbarui profil akun${dbUser.walletAddress ? ` (wallet: ${dbUser.walletAddress.slice(0, 10)}…)` : ''}`,
  );
  saveDb(db);

  return NextResponse.json({
    updated: true,
    user: sanitizeUser(dbUser),
  });
}
