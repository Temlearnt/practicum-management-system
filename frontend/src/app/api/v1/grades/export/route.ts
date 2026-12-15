import { NextResponse } from 'next/server';
import { getAuthUser, getDb, recordAudit, saveDb } from '@/lib/mockDb';

function csvSafeCell(value: unknown): string {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(request: Request) {
  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  if (!['DOSEN', 'KEPALA_LAB', 'DEKANAT'].includes(user.role)) {
    return NextResponse.json(
      { message: 'Hanya Dosen, Kepala Lab, atau Dekanat yang dapat mengekspor rekap SIMAK' },
      { status: 403 },
    );
  }

  const { searchParams } = new URL(request.url);
  const practicumId = searchParams.get('practicumId')?.trim();

  const db = getDb();
  const headers = [
    'NIM',
    'Nama Mahasiswa',
    'Kode Praktikum',
    'Nama Praktikum',
    'Status Pendaftaran',
    'Jumlah Hadir',
    'Total Sesi',
    'Pretest',
    'Laporan',
    'Ujian',
    'Nilai Akhir',
    'Huruf Mutu',
    'Status Kelulusan',
    'Status Verifikasi',
    'ID Sertifikat',
  ];

  const rows = db.grades
    .filter((g) => !practicumId || g.practicumId === practicumId)
    .map((g) => {
      const student = db.users.find((u) => u.id === g.userId);
      const practicum = db.practicums.find((p) => p.id === g.practicumId);
      const reg = db.registrations.find((r) => r.id === g.registrationId);
      const totalSessions = db.sessions.filter((s) => s.practicumId === g.practicumId).length;
      const presentCount = db.attendanceRecords.filter(
        (a) =>
          a.practicumId === g.practicumId &&
          a.userId === g.userId &&
          (a.status === 'PRESENT' || a.status === 'LATE'),
      ).length;
      const cert = db.certificates.find(
        (c) => c.practicumId === g.practicumId && c.userId === g.userId,
      );

      return [
        student?.nim || '-',
        student?.name || g.userId,
        practicum?.code || g.practicumId,
        practicum?.name || '-',
        reg?.status || '-',
        presentCount,
        totalSessions,
        g.pretestScore,
        g.reportScore,
        g.examScore,
        g.finalScore,
        g.letterGrade,
        g.isPassed ? 'LULUS' : 'TIDAK LULUS',
        g.status,
        cert?.id || '-',
      ]
        .map(csvSafeCell)
        .join(',');
    });

  const csvContent = `\uFEFF${headers.map(csvSafeCell).join(',')}\r\n${rows.join('\r\n')}`;
  recordAudit(
    user,
    'EXPORT_SIMAK_CSV',
    'Grade',
    practicumId || 'ALL',
    `Mengekspor rekap nilai & kehadiran SIMAK (${rows.length} baris)`,
  );
  saveDb(db);

  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="rekap-simak-sipram-${stamp}.csv"`,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    },
  });
}
