import crypto from 'crypto';
import { NextResponse } from 'next/server';
import {
  assertCsrfSafe,
  getAuthUser,
  getDb,
  recordAudit,
  saveDb,
  saveUploadedFileSafe,
} from '@/lib/mockDb';
import { sha3Hex } from '@/lib/pqc';
import { uploadFileToIpfs } from '@/lib/web3Anchor';

const MAX_MODULE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = new Set([
  'application/pdf',
  'text/plain',
  'image/png',
  'image/jpeg',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

export async function GET(request: Request) {
  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const practicumId = searchParams.get('practicumId');
  const db = getDb();

  const list = db.modules
    .filter((m) => !practicumId || m.practicumId === practicumId)
    .sort((a, b) => a.sessionNumber - b.sessionNumber)
    .map((m) => {
      const practicum = db.practicums.find((p) => p.id === m.practicumId);
      return {
        ...m,
        hasStoredFile: Boolean(m.storageKey),
        practicum: practicum ? { id: practicum.id, code: practicum.code, name: practicum.name } : null,
      };
    });

  return NextResponse.json(list);
}

export async function POST(request: Request) {
  if (!assertCsrfSafe(request)) {
    return NextResponse.json({ message: 'Permintaan lintas origin ditolak' }, { status: 403 });
  }

  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  if (!['ASISTEN_LAB', 'DOSEN', 'KEPALA_LAB', 'DEKANAT'].includes(user.role)) {
    return NextResponse.json(
      { message: 'Hanya Asisten Lab, Dosen, atau Kepala Lab yang dapat mengunggah modul' },
      { status: 403 },
    );
  }

  const contentType = request.headers.get('content-type') || '';
  let practicumId = '';
  let sessionNumber = 1;
  let title = '';
  let description = '';
  let fileName = 'modul-praktikum.pdf';
  let mimeType = 'application/pdf';
  let fileSize = 0;
  let sha3Hash = '';
  let fileBuffer: Buffer | null = null;
  let storageKey: string | undefined;

  if (contentType.includes('multipart/form-data')) {
    const formData = await request.formData();
    practicumId = String(formData.get('practicumId') || '').trim();
    sessionNumber = Math.max(1, Number(formData.get('sessionNumber') || 1));
    title = String(formData.get('title') || '').trim();
    description = String(formData.get('description') || '').trim();
    const file = formData.get('file');
    if (file instanceof File && file.size > 0) {
      if (file.size > MAX_MODULE_BYTES) {
        return NextResponse.json({ message: 'Ukuran file modul maksimal 5 MB' }, { status: 400 });
      }
      if (file.type && !ALLOWED_MIME.has(file.type)) {
        return NextResponse.json(
          { message: 'Format modul harus PDF, DOCX, TXT, PNG, atau JPG' },
          { status: 400 },
        );
      }
      fileBuffer = Buffer.from(await file.arrayBuffer());
      fileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_') || 'modul.pdf';
      mimeType = file.type || 'application/pdf';
      fileSize = fileBuffer.byteLength;
      sha3Hash = sha3Hex(fileBuffer);
      const ext = fileName.includes('.') ? fileName.split('.').pop() || 'pdf' : 'pdf';
      storageKey = saveUploadedFileSafe(fileBuffer, ext);
    }
  } else {
    const body = (await request.json().catch(() => null)) as {
      practicumId?: string;
      sessionNumber?: number;
      title?: string;
      description?: string;
      fileName?: string;
    } | null;
    practicumId = body?.practicumId?.trim() || '';
    sessionNumber = Math.max(1, Number(body?.sessionNumber) || 1);
    title = body?.title?.trim() || '';
    description = body?.description?.trim() || '';
    fileName = (body?.fileName?.trim() || 'modul-praktikum.txt').replace(/[^a-zA-Z0-9._-]/g, '_');
    mimeType = 'text/plain; charset=utf-8';
    const textContent = `SIPRAM FT UNKRIS - MODUL PRAKTIKUM\nJudul: ${title}\nSesi: ${sessionNumber}\nDeskripsi: ${description || '-'}\n`;
    fileBuffer = Buffer.from(textContent, 'utf8');
    fileSize = fileBuffer.byteLength;
    sha3Hash = sha3Hex(fileBuffer);
    storageKey = saveUploadedFileSafe(fileBuffer, 'txt');
  }

  if (!practicumId || !title) {
    return NextResponse.json({ message: 'Praktikum dan judul modul wajib diisi' }, { status: 400 });
  }

  const db = getDb();
  const practicum = db.practicums.find((p) => p.id === practicumId);
  if (!practicum) {
    return NextResponse.json({ message: 'Praktikum tidak ditemukan' }, { status: 404 });
  }

  if (!fileBuffer) {
    const fallbackBuf = Buffer.from(
      `SIPRAM FT UNKRIS\nPraktikum: ${practicum.code} - ${practicum.name}\nSesi: ${sessionNumber}\nJudul: ${title}\nDeskripsi: ${description || '-'}\n`,
      'utf8',
    );
    fileBuffer = fallbackBuf;
    fileName = fileName.replace(/\.pdf$/i, '.txt');
    mimeType = 'text/plain; charset=utf-8';
    fileSize = fallbackBuf.byteLength;
    sha3Hash = sha3Hex(fallbackBuf);
    storageKey = saveUploadedFileSafe(fallbackBuf, 'txt');
  }

  const ipfsResult = await uploadFileToIpfs(fileBuffer, fileName, mimeType);
  const id = `mod-${crypto.randomUUID().slice(0, 8)}`;
  const mod = {
    id,
    practicumId,
    sessionNumber,
    title,
    description: description || `Materi sesi ${sessionNumber} ${practicum.name}`,
    fileName,
    mimeType,
    fileSize,
    storageKey,
    sha3Hash,
    ipfsHash: ipfsResult.ipfsHash,
    ipfsUrl: ipfsResult.ipfsUrl,
    uploadedBy: user.id,
    uploadedAt: new Date().toISOString(),
  };

  db.modules.unshift(mod);
  recordAudit(
    user,
    'UPLOAD_MODULE',
    'Module',
    id,
    `Mengunggah modul "${title}" (${fileName}) · IPFS ${ipfsResult.live ? 'Pinata Live' : 'Lokal'} (${ipfsResult.ipfsHash.slice(0, 14)}…) · SHA3: ${sha3Hash.slice(0, 12)}…`,
  );
  saveDb(db);

  return NextResponse.json({ ...mod, ipfsLive: ipfsResult.live, hasStoredFile: true }, { status: 201 });
}
