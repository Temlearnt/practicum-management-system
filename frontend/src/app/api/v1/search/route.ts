import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser, getDb } from '@/lib/mockDb';

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get('q') || '').trim().toLowerCase();
  const db = getDb();
  const user = getAuthUser(request);
  const isStaff = Boolean(user && user.role !== 'MAHASISWA');

  const results: Array<{
    kind: 'page' | 'practicum' | 'certificate' | 'student';
    title: string;
    subtitle: string;
    href: string;
  }> = [];

  const practicums = db.practicums.filter((p) => {
    if (!isStaff && p.status !== 'ACTIVE') return false;
    if (!q) return true;
    return (
      p.code.toLowerCase().includes(q) ||
      p.name.toLowerCase().includes(q) ||
      p.department.toLowerCase().includes(q) ||
      p.rumpun.toLowerCase().includes(q)
    );
  });
  for (const p of practicums.slice(0, 6)) {
    results.push({
      kind: 'practicum',
      title: `${p.code} — ${p.name}`,
      subtitle: `${p.rumpun} · ${p.department} · Rp ${Number(p.fee).toLocaleString('id-ID')}`,
      href: isStaff ? '/portal?tab=registrations' : '/registrasi',
    });
  }

  if (q.length >= 2) {
    const certs = db.certificates.filter(
      (c) => c.id.toLowerCase().includes(q) || c.tokenId.toLowerCase().includes(q),
    );
    for (const c of certs.slice(0, 5)) {
      const prk = db.practicums.find((p) => p.id === c.practicumId);
      results.push({
        kind: 'certificate',
        title: `Sertifikat ${c.id}`,
        subtitle: `Token #${c.tokenId} · ${prk?.code || 'PRAKTIKUM'} · ${c.status}`,
        href: `/verify/${encodeURIComponent(c.id)}`,
      });
    }

    if (isStaff) {
      const students = db.users.filter(
        (u) =>
          u.role === 'MAHASISWA' &&
          (u.name.toLowerCase().includes(q) ||
            (u.nim || '').toLowerCase().includes(q) ||
            u.email.toLowerCase().includes(q)),
      );
      for (const s of students.slice(0, 5)) {
        results.push({
          kind: 'student',
          title: s.name,
          subtitle: `NIM ${s.nim || '—'} · ${s.email}`,
          href: '/portal?tab=grading',
        });
      }
    }
  }

  return NextResponse.json({ results });
}
