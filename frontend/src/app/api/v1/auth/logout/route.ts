import { NextResponse } from 'next/server';
import { clearSessionCookie, getAuthUser, recordAudit, saveDb } from '@/lib/mockDb';

export async function POST(request: Request) {
  const user = getAuthUser(request);
  if (user) {
    recordAudit(user, 'LOGOUT', 'User', user.id, 'Sesi diakhiri oleh pengguna');
    saveDb();
  }
  const response = NextResponse.json({ ok: true });
  return clearSessionCookie(response);
}
