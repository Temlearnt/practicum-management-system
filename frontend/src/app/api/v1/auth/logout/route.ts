import { NextResponse } from 'next/server';
import {
  clearSessionCookie,
  extractRequestToken,
  getAuthUser,
  recordAudit,
  revokeTokenId,
  saveDb,
  verifyToken,
} from '@/lib/mockDb';

export async function POST(request: Request) {
  const rawToken = extractRequestToken(request);
  const payload = rawToken ? verifyToken(rawToken) : null;
  const user = getAuthUser(request);

  if (payload?.jti) {
    revokeTokenId(payload.jti);
  }
  if (user) {
    recordAudit(user, 'LOGOUT', 'User', user.id, 'Sesi diakhiri dan token dicabut');
  }
  if (payload?.jti || user) {
    saveDb();
  }
  const response = NextResponse.json({ ok: true });
  return clearSessionCookie(response);
}
