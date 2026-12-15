import { NextResponse } from 'next/server';
import { attachSessionCookie, getDb, signToken, verifyToken } from '@/lib/mockDb';

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { refreshToken?: string } | null;
  if (!body?.refreshToken) {
    return NextResponse.json({ message: 'Refresh token tidak valid' }, { status: 401 });
  }

  const payload = verifyToken(body.refreshToken);
  if (!payload) {
    return NextResponse.json({ message: 'Refresh token tidak valid' }, { status: 401 });
  }

  const user = getDb().users.find((u) => u.id === payload.sub && u.isActive);
  if (!user) {
    return NextResponse.json({ message: 'Token tidak valid' }, { status: 401 });
  }

  const accessToken = signToken({ sub: user.id, role: user.role, type: 'access' });
  const response = NextResponse.json({ accessToken });
  return attachSessionCookie(response, accessToken);
}
