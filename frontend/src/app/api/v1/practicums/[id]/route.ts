import { NextResponse } from 'next/server';
import {
  assertCsrfSafe,
  getAuthUser,
  getDb,
  recordAudit,
  saveDb,
  type PracticumStatus,
} from '@/lib/mockDb';

export async function GET(
  request: Request,
  { params }: { params: { id: string } },
) {
  const user = getAuthUser(request);

  const db = getDb();
  const practicum = db.practicums.find((p) => p.id === params.id);
  if (!practicum) {
    return NextResponse.json(
      { message: `Praktikum dengan ID '${params.id}' tidak ditemukan` },
      { status: 404 },
    );
  }
  if (!user && practicum.status === 'DRAFT') {
    return NextResponse.json({ message: 'Praktikum belum dipublikasikan' }, { status: 404 });
  }

  return NextResponse.json({
    ...practicum,
    lecturers: db.lecturers
      .filter((l) => l.practicumId === practicum.id)
      .map((l) => {
        const u = db.users.find((usr) => usr.id === l.userId);
        return {
          ...l,
          user: u
            ? user
              ? { id: u.id, name: u.name, email: u.email }
              : { id: u.id, name: u.name }
            : null,
        };
      }),
    assistants: user
      ? db.assistants
          .filter((a) => a.practicumId === practicum.id)
          .map((a) => {
            const u = db.users.find((usr) => usr.id === a.userId);
            return { ...a, user: u ? { id: u.id, name: u.name, email: u.email } : null };
          })
      : [],
    sessions: db.sessions
      .filter((s) => s.practicumId === practicum.id)
      .sort((a, b) => a.sessionNumber - b.sessionNumber)
      .map((s) =>
        user
          ? s
          : {
              id: s.id,
              practicumId: s.practicumId,
              sessionNumber: s.sessionNumber,
              title: s.title,
              description: s.description,
              scheduledAt: s.scheduledAt,
              duration: s.duration,
              location: s.location,
              isOnline: s.isOnline,
            },
      ),
    modules: db.modules
      .filter((m) => m.practicumId === practicum.id)
      .sort((a, b) => a.sessionNumber - b.sessionNumber)
      .map((m) => ({
        id: m.id,
        practicumId: m.practicumId,
        sessionNumber: m.sessionNumber,
        title: m.title,
        description: m.description,
        fileName: m.fileName,
        mimeType: m.mimeType,
        fileSize: m.fileSize,
        sha3Hash: m.sha3Hash,
        ipfsHash: m.ipfsHash,
        ipfsUrl: m.ipfsUrl,
        uploadedAt: m.uploadedAt,
        hasStoredFile: Boolean(m.storageKey),
      })),
    _count: {
      registrations: db.registrations.filter(
        (r) =>
          r.practicumId === practicum.id &&
          r.status !== 'CANCELLED' &&
          r.status !== 'REFUNDED' &&
          r.status !== 'REJECTED',
      ).length,
    },
  });
}

const VALID_STATUSES = new Set<PracticumStatus>(['DRAFT', 'ACTIVE', 'CLOSED', 'CANCELLED']);
const VALID_RUMPUN = new Set(['ELITS', 'ARSIP', 'MENTRI', 'FISKAL']);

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
  if (user.role !== 'KEPALA_LAB' && user.role !== 'DEKANAT') {
    return NextResponse.json(
      { message: 'Hanya Kepala Lab atau Dekanat yang dapat mengubah praktikum' },
      { status: 403 },
    );
  }

  const body = (await request.json().catch(() => null)) as {
    name?: string;
    description?: string;
    department?: string;
    rumpun?: 'ELITS' | 'ARSIP' | 'MENTRI' | 'FISKAL';
    credits?: number;
    quota?: number;
    fee?: number;
    status?: PracticumStatus;
    passingGrade?: number;
    pretestWeight?: number;
    reportWeight?: number;
    examWeight?: number;
  } | null;

  const db = getDb();
  const practicum = db.practicums.find((p) => p.id === params.id);
  if (!practicum) {
    return NextResponse.json({ message: 'Praktikum tidak ditemukan' }, { status: 404 });
  }

  if (body?.name !== undefined && body.name.trim()) practicum.name = body.name.trim();
  if (body?.description !== undefined) practicum.description = body.description.trim();
  if (body?.department !== undefined && body.department.trim()) {
    practicum.department = body.department.trim();
  }
  if (body?.rumpun && VALID_RUMPUN.has(body.rumpun)) {
    practicum.rumpun = body.rumpun;
  }
  if (body?.credits !== undefined) {
    const credits = Number(body.credits);
    if (!Number.isNaN(credits) && credits >= 1 && credits <= 6) practicum.credits = credits;
  }
  if (body?.quota !== undefined) {
    const quota = Number(body.quota);
    if (!Number.isNaN(quota) && quota >= 1 && quota <= 500) practicum.quota = Math.round(quota);
  }
  if (body?.fee !== undefined) {
    const fee = Number(body.fee);
    if (!Number.isNaN(fee) && fee >= 0 && fee <= 10_000_000) practicum.fee = Math.round(fee);
  }
  if (body?.status && VALID_STATUSES.has(body.status)) {
    practicum.status = body.status;
  }
  if (body?.passingGrade !== undefined) {
    const pg = Number(body.passingGrade);
    if (!Number.isNaN(pg) && pg >= 0 && pg <= 100) practicum.passingGrade = pg;
  }

  if (
    body?.pretestWeight !== undefined ||
    body?.reportWeight !== undefined ||
    body?.examWeight !== undefined
  ) {
    const pw = body?.pretestWeight !== undefined ? Number(body.pretestWeight) : practicum.pretestWeight;
    const rw = body?.reportWeight !== undefined ? Number(body.reportWeight) : practicum.reportWeight;
    const ew = body?.examWeight !== undefined ? Number(body.examWeight) : practicum.examWeight;
    const sum = Number((pw + rw + ew).toFixed(4));
    if ([pw, rw, ew].some((v) => Number.isNaN(v) || v < 0 || v > 1) || Math.abs(sum - 1) > 0.01) {
      return NextResponse.json(
        { message: 'Total bobot nilai (pretest + laporan + ujian) harus sama dengan 1.00 (100%)' },
        { status: 400 },
      );
    }
    practicum.pretestWeight = Number(pw.toFixed(2));
    practicum.reportWeight = Number(rw.toFixed(2));
    practicum.examWeight = Number(ew.toFixed(2));
  }

  recordAudit(
    user,
    'UPDATE_PRACTICUM',
    'Practicum',
    practicum.id,
    `Memperbarui praktikum ${practicum.code} (status: ${practicum.status}, kuota: ${practicum.quota}, biaya: Rp ${practicum.fee.toLocaleString('id-ID')})`,
  );
  saveDb(db);

  return NextResponse.json(practicum);
}

export async function DELETE(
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
  if (user.role !== 'KEPALA_LAB' && user.role !== 'DEKANAT') {
    return NextResponse.json(
      { message: 'Hanya Kepala Lab atau Dekanat yang dapat menghapus praktikum' },
      { status: 403 },
    );
  }

  const db = getDb();
  const idx = db.practicums.findIndex((p) => p.id === params.id);
  if (idx === -1) {
    return NextResponse.json({ message: 'Praktikum tidak ditemukan' }, { status: 404 });
  }

  const practicum = db.practicums[idx];
  const hasActiveOrCompleted = db.registrations.some(
    (r) =>
      r.practicumId === practicum.id &&
      (r.status === 'ACTIVE' || r.status === 'PAID' || r.status === 'COMPLETED'),
  );

  if (hasActiveOrCompleted) {
    // Archive cleanly rather than breaking historical records/certificates
    practicum.status = 'CLOSED';
    recordAudit(
      user,
      'ARCHIVE_PRACTICUM',
      'Practicum',
      practicum.id,
      `Menutup praktikum ${practicum.code} (memiliki riwayat peserta aktif/selesai)`,
    );
    saveDb(db);
    return NextResponse.json({
      archived: true,
      message: 'Praktikum memiliki peserta aktif/selesai, sehingga status diubah menjadi CLOSED agar riwayat sertifikat tetap utuh.',
      practicum,
    });
  }

  db.practicums.splice(idx, 1);
  db.sessions = db.sessions.filter((s) => s.practicumId !== practicum.id);
  db.modules = db.modules.filter((m) => m.practicumId !== practicum.id);
  db.lecturers = db.lecturers.filter((l) => l.practicumId !== practicum.id);
  db.assistants = db.assistants.filter((a) => a.practicumId !== practicum.id);
  db.registrations = db.registrations.filter((r) => r.practicumId !== practicum.id);

  recordAudit(
    user,
    'DELETE_PRACTICUM',
    'Practicum',
    practicum.id,
    `Menghapus praktikum ${practicum.code} — ${practicum.name}`,
  );
  saveDb(db);

  return NextResponse.json({ deleted: true, id: practicum.id });
}
