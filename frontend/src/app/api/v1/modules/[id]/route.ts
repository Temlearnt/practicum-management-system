import { NextResponse } from 'next/server';
import {
  assertCsrfSafe,
  deleteUploadedFileSafe,
  getAuthUser,
  getDb,
  recordAudit,
  saveDb,
} from '@/lib/mockDb';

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
    return NextResponse.json(
      { message: 'Hanya staf laboratorium yang dapat mengubah modul' },
      { status: 403 },
    );
  }

  const body = (await request.json().catch(() => null)) as {
    title?: string;
    description?: string;
    sessionNumber?: number;
  } | null;

  const db = getDb();
  const mod = db.modules.find((m) => m.id === params.id);
  if (!mod) {
    return NextResponse.json({ message: 'Modul tidak ditemukan' }, { status: 404 });
  }

  if (body?.title !== undefined && body.title.trim()) {
    mod.title = body.title.trim();
  }
  if (body?.description !== undefined) {
    mod.description = body.description.trim();
  }
  if (body?.sessionNumber !== undefined) {
    const sn = Number(body.sessionNumber);
    if (!Number.isNaN(sn) && sn >= 1 && sn <= 32) {
      mod.sessionNumber = Math.round(sn);
    }
  }

  recordAudit(
    user,
    'UPDATE_MODULE',
    'Module',
    mod.id,
    `Memperbarui modul "${mod.title}" (Sesi ${mod.sessionNumber})`,
  );
  saveDb(db);

  return NextResponse.json({ ...mod, hasStoredFile: Boolean(mod.storageKey) });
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
  if (!['ASISTEN_LAB', 'DOSEN', 'KEPALA_LAB', 'DEKANAT'].includes(user.role)) {
    return NextResponse.json(
      { message: 'Hanya staf laboratorium yang dapat menghapus modul' },
      { status: 403 },
    );
  }

  const db = getDb();
  const idx = db.modules.findIndex((m) => m.id === params.id);
  if (idx === -1) {
    return NextResponse.json({ message: 'Modul tidak ditemukan' }, { status: 404 });
  }

  const removed = db.modules[idx];
  db.modules.splice(idx, 1);
  if (removed.storageKey) {
    deleteUploadedFileSafe(removed.storageKey);
  }

  recordAudit(
    user,
    'DELETE_MODULE',
    'Module',
    removed.id,
    `Menghapus modul "${removed.title}" (${removed.fileName})`,
  );
  saveDb(db);

  return NextResponse.json({ deleted: true, id: removed.id });
}
