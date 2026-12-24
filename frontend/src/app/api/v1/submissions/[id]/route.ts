import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  assertCsrfSafe,
  getAuthUser,
  getDb,
  notifyUser,
  recordAudit,
  saveDb,
} from '@/lib/mockDb';

const reviewSchema = z.object({
  status: z.enum(['REVIEWED', 'REVISION']),
  score: z.number().min(0).max(100).optional(),
  rubric: z
    .object({
      format: z.number().min(0).max(100),
      analysis: z.number().min(0).max(100),
      conclusion: z.number().min(0).max(100),
    })
    .optional(),
  feedback: z.string().trim().max(500).optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } },
) {
  if (!assertCsrfSafe(request)) {
    return NextResponse.json({ message: 'Permintaan lintas origin ditolak' }, { status: 403 });
  }
  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  if (!['ASISTEN_LAB', 'DOSEN', 'KEPALA_LAB', 'DEKANAT'].includes(user.role)) {
    return NextResponse.json({ message: 'Hanya staf laboratorium yang dapat menilai laporan' }, { status: 403 });
  }

  const raw = await request.json().catch(() => null);
  const rubricRaw = raw?.rubric;
  const parsed = reviewSchema.safeParse({
    ...raw,
    score: raw?.score !== undefined && raw?.score !== '' ? Number(raw.score) : undefined,
    rubric: rubricRaw
      ? {
          format: Number(rubricRaw.format),
          analysis: Number(rubricRaw.analysis),
          conclusion: Number(rubricRaw.conclusion),
        }
      : undefined,
  });
  if (!parsed.success) {
    return NextResponse.json(
      { message: parsed.error.issues[0]?.message || 'Data evaluasi laporan tidak valid' },
      { status: 400 },
    );
  }

  const db = getDb();
  const sub = db.submissions.find((s) => s.id === params.id);
  if (!sub) {
    return NextResponse.json({ message: 'Laporan tidak ditemukan' }, { status: 404 });
  }

  sub.status = parsed.data.status;
  if (parsed.data.rubric) {
    sub.rubric = parsed.data.rubric;
    const weighted =
      parsed.data.rubric.format * 0.2 +
      parsed.data.rubric.analysis * 0.5 +
      parsed.data.rubric.conclusion * 0.3;
    sub.score = Math.round(weighted * 100) / 100;
  } else if (parsed.data.score !== undefined) {
    sub.score = parsed.data.score;
  }
  sub.feedback = parsed.data.feedback || sub.feedback;
  sub.reviewedAt = new Date().toISOString();
  sub.reviewedBy = user.id;

  notifyUser(
    sub.userId,
    parsed.data.status === 'REVIEWED' ? 'Laporan Praktikum Dinilai' : 'Laporan Perlu Revisi',
    `"${sub.title}" ${parsed.data.status === 'REVIEWED' ? `telah diperiksa${sub.score !== undefined ? ` (skor: ${sub.score})` : ''}` : 'membutuhkan revisi'}.${sub.feedback ? ` Catatan: ${sub.feedback}` : ''}`,
    'GRADE',
    '/jadwal',
  );
  recordAudit(
    user,
    'REVIEW_LAB_REPORT',
    'Submission',
    sub.id,
    `Evaluasi laporan "${sub.title}": ${sub.status}${sub.score !== undefined ? ` (${sub.score})` : ''}`,
  );
  saveDb(db);

  return NextResponse.json(sub);
}
