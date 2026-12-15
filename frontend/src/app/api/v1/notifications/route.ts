import { NextResponse } from 'next/server';
import { assertCsrfSafe, getAuthUser, getDb, saveDb } from '@/lib/mockDb';

export async function GET(request: Request) {
  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const db = getDb();
  const items = (db.notifications || [])
    .filter((n) => n.userId === user.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const unreadCount = items.filter((n) => !n.read).length;

  return NextResponse.json({ unreadCount, notifications: items });
}

export async function PATCH(request: Request) {
  if (!assertCsrfSafe(request)) {
    return NextResponse.json({ message: 'Permintaan lintas origin ditolak' }, { status: 403 });
  }

  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    id?: string;
    markAllRead?: boolean;
  } | null;

  const db = getDb();
  let updated = 0;

  for (const item of db.notifications || []) {
    if (item.userId !== user.id) continue;
    if (body?.markAllRead || (body?.id && item.id === body.id)) {
      if (!item.read) {
        item.read = true;
        updated += 1;
      }
    }
  }

  if (updated > 0) saveDb(db);

  return NextResponse.json({ updated });
}
