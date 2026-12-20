import { NextResponse } from 'next/server';
import {
  attachSessionCookie,
  getDb,
  revokeTokenId,
  saveDb,
  signToken,
  verifyToken,
} from '@/lib/mockDb';

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { refreshToken?: string } | null;
  if (!body?.refreshToken) {
    return NextResponse.json({ message: 'Refresh token tidak valid' }, { status: 401 });
  }

  const payload = verifyToken(body.refreshToken);
  if (!payload || payload.type !== 'refresh') {
    return NextResponse.json({ message: 'Refresh token tidak valid atau sudah dicabut' }, { status: 401 });
  }

  const db = getDb();
  const user = db.users.find((u) => u.id === payload.sub && u.isActive);
  if (!user) {
    return NextResponse.json({ message: 'Token tidak valid' }, { status: 401 });
  }

  // Rotate refresh token: revoke the consumed token ID immediately
  revokeTokenId(payload.jti);
  const accessToken = signToken({ sub: user.id, role: user.role, type: 'access' });
  const refreshToken = signToken({ sub: user.id, role: user.role, type: 'refresh' }, 30 * 24 * 3600);
  saveDb(db);

  const response = NextResponse.json({ accessToken, refreshToken });
  return attachSessionCookie(response, accessToken);
}
