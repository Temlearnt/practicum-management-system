import { NextResponse } from 'next/server';
import { getAuthUser, getDb } from '@/lib/mockDb';

function toIcsTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '20261221T020000Z';
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

function escapeIcs(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

export async function GET(request: Request) {
  const user = getAuthUser(request);
  const { searchParams } = new URL(request.url);
  const practicumId = searchParams.get('practicumId');
  const db = getDb();

  let sessions = db.sessions.slice();
  if (practicumId) {
    sessions = sessions.filter((s) => s.practicumId === practicumId);
  } else if (user && user.role === 'MAHASISWA') {
    const enrolledIds = new Set(
      db.registrations
        .filter(
          (r) =>
            r.userId === user.id &&
            ['APPROVED', 'PAID', 'ACTIVE', 'COMPLETED'].includes(r.status),
        )
        .map((r) => r.practicumId),
    );
    sessions = sessions.filter((s) => enrolledIds.has(s.practicumId));
  } else {
    const activeIds = new Set(
      db.practicums.filter((p) => p.status !== 'DRAFT').map((p) => p.id),
    );
    sessions = sessions.filter((s) => activeIds.has(s.practicumId));
  }

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SIPRAM FT UNKRIS//Jadwal Praktikum//ID',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Jadwal Praktikum SIPRAM FT UNKRIS',
  ];

  for (const s of sessions) {
    const prk = db.practicums.find((p) => p.id === s.practicumId);
    const start = new Date(s.scheduledAt);
    const end = new Date(start.getTime() + (s.duration || 120) * 60_000);
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${s.id}@sipram.ft-unkris.ac.id`);
    lines.push(`DTSTAMP:${toIcsTimestamp(new Date().toISOString())}`);
    lines.push(`DTSTART:${toIcsTimestamp(start.toISOString())}`);
    lines.push(`DTEND:${toIcsTimestamp(end.toISOString())}`);
    lines.push(`SUMMARY:${escapeIcs(`${prk?.code || 'LAB'} Sesi ${s.sessionNumber}: ${s.title}`)}`);
    lines.push(`DESCRIPTION:${escapeIcs(s.description || prk?.name || 'Sesi praktikum laboratorium')}`);
    lines.push(`LOCATION:${escapeIcs(s.location || 'Lab Terpadu FT UNKRIS')}`);
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  const body = lines.join('\r\n') + '\r\n';

  return new NextResponse(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'attachment; filename="jadwal-praktikum-sipram.ics"',
      'Cache-Control': 'no-store',
    },
  });
}
