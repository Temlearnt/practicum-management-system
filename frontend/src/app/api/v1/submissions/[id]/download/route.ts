import { NextResponse } from 'next/server';
import { getAuthUser, getDb, readUploadedFileSafe } from '@/lib/mockDb';

export async function GET(
  request: Request,
  { params }: { params: { id: string } },
) {
  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const db = getDb();
  const sub = db.submissions.find((s) => s.id === params.id);
  if (!sub) {
    return NextResponse.json({ message: 'Laporan tidak ditemukan' }, { status: 404 });
  }
  if (user.role === 'MAHASISWA' && sub.userId !== user.id) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const buf = readUploadedFileSafe(sub.storageKey);
  if (!buf) {
    return NextResponse.json({ message: 'Berkas laporan tidak tersedia' }, { status: 404 });
  }

  const safeName = sub.fileName.replace(/["\r\n]/g, '');
  return new NextResponse(new Uint8Array(buf), {
    status: 200,
    headers: {
      'Content-Type': sub.mimeType || 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${safeName}"`,
    },
  });
}
