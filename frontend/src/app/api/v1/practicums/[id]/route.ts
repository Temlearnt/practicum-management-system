import { NextResponse } from 'next/server';
import { getAuthUser, getDb } from '@/lib/mockDb';

export async function GET(
  request: Request,
  { params }: { params: { id: string } },
) {
  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const db = getDb();
  const practicum = db.practicums.find((p) => p.id === params.id);
  if (!practicum) {
    return NextResponse.json(
      { message: `Praktikum dengan ID '${params.id}' tidak ditemukan` },
      { status: 404 },
    );
  }

  return NextResponse.json({
    ...practicum,
    lecturers: db.lecturers
      .filter((l) => l.practicumId === practicum.id)
      .map((l) => {
        const u = db.users.find((usr) => usr.id === l.userId);
        return { ...l, user: u ? { id: u.id, name: u.name, email: u.email } : null };
      }),
    assistants: db.assistants
      .filter((a) => a.practicumId === practicum.id)
      .map((a) => {
        const u = db.users.find((usr) => usr.id === a.userId);
        return { ...a, user: u ? { id: u.id, name: u.name, email: u.email } : null };
      }),
    sessions: db.sessions
      .filter((s) => s.practicumId === practicum.id)
      .sort((a, b) => a.sessionNumber - b.sessionNumber),
    modules: db.modules
      .filter((m) => m.practicumId === practicum.id)
      .sort((a, b) => a.sessionNumber - b.sessionNumber),
    _count: {
      registrations: db.registrations.filter((r) => r.practicumId === practicum.id).length,
    },
  });
}
