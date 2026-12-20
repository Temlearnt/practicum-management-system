import { NextResponse } from 'next/server';
import { getAuthUser, getDb } from '@/lib/mockDb';

export async function GET(request: Request) {
  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  if (user.role === 'MAHASISWA') {
    return NextResponse.json({ message: 'Akses analitik hanya untuk staf' }, { status: 403 });
  }

  const db = getDb();

  // Grade letter distribution
  const gradeBuckets: Record<string, number> = {
    A: 0,
    'A-': 0,
    'B+': 0,
    B: 0,
    'B-': 0,
    C: 0,
    D: 0,
    E: 0,
  };
  let passedCount = 0;
  for (const g of db.grades) {
    const key = g.letterGrade in gradeBuckets ? g.letterGrade : 'B';
    gradeBuckets[key] = (gradeBuckets[key] || 0) + 1;
    if (g.isPassed) passedCount += 1;
  }

  // Attendance breakdown
  const attendance = { PRESENT: 0, LATE: 0, ABSENT: 0 };
  for (const a of db.attendanceRecords) {
    attendance[a.status] = (attendance[a.status] || 0) + 1;
  }

  // Registrations by rumpun
  const rumpunMap: Record<string, number> = {
    ELITS: 0,
    ARSIP: 0,
    MENTRI: 0,
    FISKAL: 0,
  };
  for (const r of db.registrations) {
    if (r.status === 'CANCELLED' || r.status === 'REJECTED') continue;
    const prk = db.practicums.find((p) => p.id === r.practicumId);
    if (prk) rumpunMap[prk.rumpun] = (rumpunMap[prk.rumpun] || 0) + 1;
  }

  // Revenue summary (Midtrans)
  let revenueTotal = 0;
  let refundedTotal = 0;
  let pendingPayments = 0;
  for (const p of db.payments) {
    if (p.status === 'SUCCESS') revenueTotal += p.amount;
    if (p.status === 'REFUNDED') refundedTotal += p.amount;
    if (p.status === 'PENDING') pendingPayments += p.amount;
  }

  return NextResponse.json({
    gradeDistribution: Object.entries(gradeBuckets).map(([label, count]) => ({ label, count })),
    passRate: db.grades.length > 0 ? Math.round((passedCount / db.grades.length) * 100) : 0,
    totalGraded: db.grades.length,
    attendance,
    byRumpun: Object.entries(rumpunMap).map(([rumpun, count]) => ({ rumpun, count })),
    revenue: {
      paid: revenueTotal,
      refunded: refundedTotal,
      pending: pendingPayments,
    },
    queues: {
      pendingRegistrations: db.registrations.filter((r) => r.status === 'PENDING').length,
      pendingSubmissions: db.submissions.filter((s) => s.status === 'SUBMITTED').length,
      pendingLeaves: db.leaveRequests.filter((l) => l.status === 'PENDING').length,
      openAppeals: db.appeals.filter((a) => a.status !== 'RESOLVED').length,
    },
  });
}
