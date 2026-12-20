import { NextResponse } from 'next/server';
import { getAuthUser, getDb } from '@/lib/mockDb';
import { getMidtransPublicConfig } from '@/lib/midtrans';

export async function GET(request: Request) {
  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const db = getDb();
  const midtrans = getMidtransPublicConfig();
  const rows = db.registrations
    .filter((r) => r.userId === user.id)
    .sort((a, b) => new Date(b.registeredAt).getTime() - new Date(a.registeredAt).getTime())
    .map((r) => {
      const practicum = db.practicums.find((p) => p.id === r.practicumId);
      const payments = db.payments
        .filter((p) => p.registrationId === r.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 1);
      const grade = db.grades.find((g) => g.registrationId === r.id) || null;
      const certificate =
        db.certificates.find((c) => c.practicumId === r.practicumId && c.userId === r.userId) || null;
      const sessionsTotal = db.sessions.filter((s) => s.practicumId === r.practicumId).length;
      const attendanceCount = db.attendanceRecords.filter(
        (a) => a.registrationId === r.id && (a.status === 'PRESENT' || a.status === 'LATE'),
      ).length;

      return {
        ...r,
        practicum: practicum
          ? {
              id: practicum.id,
              code: practicum.code,
              name: practicum.name,
              fee: practicum.fee,
              department: practicum.department,
              rumpun: practicum.rumpun,
              status: practicum.status,
            }
          : null,
        payments,
        midtrans,
        grade,
        certificate: certificate
          ? {
              id: certificate.id,
              tokenId: certificate.tokenId,
              status: certificate.status,
              letterGrade: certificate.letterGrade,
              finalScore: certificate.finalScore,
              pqcAlgorithm: certificate.pqcAlgorithm,
            }
          : null,
        attendanceSummary: {
          present: attendanceCount,
          totalSessions: sessionsTotal,
        },
      };
    });

  return NextResponse.json(rows);
}
