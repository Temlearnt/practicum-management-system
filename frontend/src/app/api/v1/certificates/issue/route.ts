import { NextResponse } from 'next/server';
import {
  assertCsrfSafe,
  getAuthUser,
  getDb,
  issueOrUpdateCertificate,
  recordAudit,
  saveDb,
} from '@/lib/mockDb';
import { sha3Hex } from '@/lib/pqc';

const MAX_CERT_BYTES = 5 * 1024 * 1024;
const ALLOWED_DOC_MIME = new Set(['application/pdf', 'image/png', 'image/jpeg']);

export async function POST(request: Request) {
  if (!assertCsrfSafe(request)) {
    return NextResponse.json({ message: 'Permintaan lintas origin ditolak' }, { status: 403 });
  }

  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'DEKANAT' && user.role !== 'KEPALA_LAB') {
    return NextResponse.json(
      { message: 'Hanya Dekanat atau Kepala Lab yang berhak menerbitkan sertifikat' },
      { status: 403 },
    );
  }

  const contentType = request.headers.get('content-type') || '';
  let practicumId = '';
  let userId = '';
  let docMeta: { sha3Hash?: string; fileName?: string; mimeType?: string } | undefined;

  if (contentType.includes('multipart/form-data')) {
    const formData = await request.formData();
    practicumId = String(formData.get('practicumId') || '').trim();
    userId = String(formData.get('userId') || '').trim();
    const file = formData.get('file');
    if (file instanceof File && file.size > 0) {
      if (file.size > MAX_CERT_BYTES) {
        return NextResponse.json({ message: 'Ukuran file sertifikat maksimal 5 MB' }, { status: 400 });
      }
      if (file.type && !ALLOWED_DOC_MIME.has(file.type)) {
        return NextResponse.json(
          { message: 'Dokumen sertifikat resmi harus berformat PDF, PNG, atau JPG' },
          { status: 400 },
        );
      }
      const buffer = Buffer.from(await file.arrayBuffer());
      docMeta = {
        sha3Hash: sha3Hex(buffer),
        fileName: file.name.replace(/[^a-zA-Z0-9._-]/g, '_') || 'sertifikat.pdf',
        mimeType: file.type || 'application/pdf',
      };
    }
  } else {
    const body = (await request.json().catch(() => null)) as {
      practicumId?: string;
      userId?: string;
    } | null;
    practicumId = body?.practicumId?.trim() || '';
    userId = body?.userId?.trim() || '';
  }

  if (!practicumId || !userId) {
    return NextResponse.json({ message: 'practicumId dan userId wajib diisi' }, { status: 400 });
  }

  const db = getDb();
  const student = db.users.find((u) => u.id === userId);
  const practicum = db.practicums.find((p) => p.id === practicumId);
  if (!student || !practicum) {
    return NextResponse.json({ message: 'Mahasiswa atau praktikum tidak ditemukan' }, { status: 404 });
  }

  const grade = db.grades.find((g) => g.practicumId === practicumId && g.userId === userId);
  if (!grade || !grade.isPassed) {
    return NextResponse.json(
      { message: 'Mahasiswa belum memiliki nilai lulus pada praktikum ini' },
      { status: 400 },
    );
  }

  const certificate = issueOrUpdateCertificate(
    practicumId,
    userId,
    grade.finalScore,
    grade.letterGrade,
    docMeta,
  );

  const reg = db.registrations.find((r) => r.practicumId === practicumId && r.userId === userId);
  if (reg) {
    reg.status = 'COMPLETED';
    reg.completedAt = reg.completedAt || new Date().toISOString();
  }

  recordAudit(
    user,
    'ISSUE_OR_SIGN_CERTIFICATE',
    'Certificate',
    certificate.id,
    `Menerbitkan & menandatangani sertifikat ${certificate.id} (ML-DSA-87 · SHA3: ${certificate.documentSha3Hash.slice(0, 12)}…)`,
  );
  saveDb(db);

  return NextResponse.json(certificate, { status: 201 });
}
