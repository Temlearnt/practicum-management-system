import { NextResponse } from 'next/server';
import { getAuthUser, sanitizeUser } from '@/lib/mockDb';

export async function GET(request: Request) {
  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  return NextResponse.json({ user: sanitizeUser(user) });
}
