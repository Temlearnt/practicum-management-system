import { NextResponse } from 'next/server';
import {
  assertCsrfSafe,
  getAuthUser,
  getDb,
  recordAudit,
  saveDb,
} from '@/lib/mockDb';
import { buildCanonicalCertificatePayload, signCertificatePqc } from '@/lib/pqc';

export async function PATCH(request: Request) {
  if (!assertCsrfSafe(request)) {
    return NextResponse.json({ message: 'Permintaan lintas origin ditolak' }, { status: 403 });
  }

  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  if (user.role !== 'DEKANAT' && user.role !== 'KEPALA_LAB') {
    return NextResponse.json({ message: 'Hanya Dekanat atau Kepala Lab yang dapat mencabut sertifikat' }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as {
    certificateId?: string;
    reason?: string;
  } | null;

  const db = getDb();
  const cert = db.certificates.find((c) => c.id === body?.certificateId);
  if (!cert) {
    return NextResponse.json({ message: 'Sertifikat tidak ditemukan' }, { status: 404 });
  }

  cert.status = 'REVOKED';
  cert.revokeReason = body?.reason?.trim() || 'Dicabut oleh otoritas Fakultas Teknik';

  const student = db.users.find((u) => u.id === cert.userId);
  const practicum = db.practicums.find((p) => p.id === cert.practicumId);
  if (student && practicum) {
    const payload = buildCanonicalCertificatePayload({
      id: cert.id,
      tokenId: cert.tokenId,
      practicumCode: practicum.code,
      practicumName: practicum.name,
      studentName: student.name,
      nim: student.nim || '-',
      finalScore: cert.finalScore,
      letterGrade: cert.letterGrade,
      issuedAt: cert.issuedAt,
      status: 'REVOKED',
      documentSha3Hash: cert.documentSha3Hash,
      sbtContractAddress: cert.sbtContractAddress,
      sbtChainId: cert.sbtChainId,
    });
    const pqc = signCertificatePqc(payload);
    cert.pqcSignature = pqc.signature;
    cert.pqcPublicKeyFingerprint = pqc.publicKeyFingerprint;
  }

  recordAudit(
    user,
    'REVOKE_CERTIFICATE',
    'Certificate',
    cert.id,
    `Mencabut sertifikat ${cert.id}: ${cert.revokeReason}`,
  );
  saveDb(db);

  return NextResponse.json(cert);
}
