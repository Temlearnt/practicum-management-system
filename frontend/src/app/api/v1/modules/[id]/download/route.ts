import { NextResponse } from 'next/server';
import { getAuthUser, getDb, readUploadedFileSafe } from '@/lib/mockDb';

export async function GET(
  request: Request,
  { params }: { params: { id: string } },
) {
  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Silakan login terlebih dahulu untuk mengunduh modul' }, { status: 401 });
  }

  const db = getDb();
  const mod = db.modules.find((m) => m.id === params.id);
  if (!mod) {
    return NextResponse.json({ message: 'Modul praktikum tidak ditemukan' }, { status: 404 });
  }

  const practicum = db.practicums.find((p) => p.id === mod.practicumId);
  const storedBytes = readUploadedFileSafe(mod.storageKey);

  if (storedBytes) {
    const safeName = mod.fileName.replace(/[^a-zA-Z0-9._-]/g, '_') || 'modul-praktikum';
    return new NextResponse(new Uint8Array(storedBytes), {
      status: 200,
      headers: {
        'Content-Type': mod.mimeType || 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${safeName}"`,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, no-store',
      },
    });
  }

  // Fallback lembar panduan modul untuk data bawaan awal sebelum file fisik diunggah
  const fallbackDoc = [
    '============================================================',
    'SIPRAM — FAKULTAS TEKNIK UNIVERSITAS KRISNADWIPAYANA',
    'DOKUMEN MODUL PRAKTIKUM RESMI',
    '============================================================',
    `Praktikum   : ${practicum?.code || '-'} — ${practicum?.name || '-'}`,
    `Sesi Ke-    : ${mod.sessionNumber}`,
    `Judul Modul : ${mod.title}`,
    `Nama Berkas : ${mod.fileName}`,
    `Digest SHA3 : ${mod.sha3Hash}`,
    `Referensi   : ${mod.ipfsUrl}`,
    `Diunggah    : ${mod.uploadedAt}`,
    '------------------------------------------------------------',
    'RINGKASAN MATERI:',
    mod.description,
    '',
    'Catatan: Berkas ini dihasilkan otomatis untuk modul sampel bawaan.',
    'Unggah file PDF/DOCX/TXT/gambar asli melalui Portal Asisten Lab untuk menggantinya.',
  ].join('\n');

  const baseName = mod.fileName.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/\.[^.]+$/, '') || mod.id;
  return new NextResponse(fallbackDoc, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Content-Disposition': `attachment; filename="${baseName}-ringkasan.txt"`,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    },
  });
}
