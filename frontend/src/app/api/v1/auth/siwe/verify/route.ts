import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { SiweMessage } from 'siwe';
import {
  attachSessionCookie,
  getDb,
  hashPassword,
  recordAudit,
  sanitizeUser,
  saveDb,
  signToken,
} from '@/lib/mockDb';

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      message?: string;
      signature?: string;
    } | null;

    if (!body?.message || !body?.signature) {
      return NextResponse.json({ message: 'Pesan dan tanda tangan SIWE wajib diisi' }, { status: 400 });
    }

    const siweMessage = new SiweMessage(body.message);
    const verified = await siweMessage.verify({ signature: body.signature });
    if (!verified.success) {
      return NextResponse.json({ message: 'Verifikasi tanda tangan wallet gagal' }, { status: 401 });
    }

    const address = siweMessage.address.toLowerCase();
    const db = getDb();
    const nonceRecord = db.siweNonces.find((entry) => entry.address === address);
    if (
      !nonceRecord ||
      nonceRecord.nonce !== siweMessage.nonce ||
      new Date(nonceRecord.expiresAt).getTime() < Date.now()
    ) {
      return NextResponse.json({ message: 'Nonce SIWE kedaluwarsa atau tidak cocok' }, { status: 401 });
    }

    // Consume nonce (single-use)
    db.siweNonces = db.siweNonces.filter((entry) => entry.address !== address);

    let user = db.users.find((u) => u.walletAddress?.toLowerCase() === address);
    if (!user) {
      const randomPass = hashPassword(crypto.randomBytes(24).toString('hex'));
      const short = `${siweMessage.address.slice(0, 6)}…${siweMessage.address.slice(-4)}`;
      user = {
        id: `usr-${crypto.randomUUID()}`,
        name: `Mahasiswa Web3 (${short})`,
        email: `${address.slice(2, 12)}@wallet.unkris.ac.id`,
        walletAddress: siweMessage.address,
        role: 'MAHASISWA',
        passwordSalt: randomPass.salt,
        passwordHash: randomPass.hash,
        isActive: true,
      };
      db.users.push(user);
    }

    if (!user.isActive) {
      return NextResponse.json({ message: 'Akun wallet tidak aktif' }, { status: 401 });
    }

    const accessToken = signToken({ sub: user.id, role: user.role, type: 'access' });
    const refreshToken = signToken({ sub: user.id, role: user.role, type: 'refresh' }, 30 * 24 * 3600);

    recordAudit(user, 'LOGIN_SIWE', 'User', user.id, `Login Web3 wallet (${siweMessage.address})`);
    saveDb(db);

    const response = NextResponse.json({
      accessToken,
      refreshToken,
      user: sanitizeUser(user),
    });
    return attachSessionCookie(response, accessToken);
  } catch {
    return NextResponse.json({ message: 'Gagal memverifikasi tanda tangan Ethereum' }, { status: 401 });
  }
}
