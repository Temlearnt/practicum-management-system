import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/mockDb';
import {
  buildCanonicalCertificatePayload,
  verifyCertificatePqc,
  verifyClassicalEd25519,
} from '@/lib/pqc';

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as { ids?: string[] } | null;
  const rawIds = Array.isArray(body?.ids) ? body.ids : [];
  const cleaned = Array.from(
    new Set(rawIds.map((id) => String(id || '').trim()).filter(Boolean)),
  ).slice(0, 15);

  if (cleaned.length === 0) {
    return NextResponse.json(
      { message: 'Masukkan minimal satu ID sertifikat atau Token SBT (maks. 15).' },
      { status: 400 },
    );
  }

  const db = getDb();
  const results = cleaned.map((queryId) => {
    const cert = db.certificates.find(
      (c) => c.id.toLowerCase() === queryId.toLowerCase() || c.tokenId === queryId,
    );
    if (!cert) {
      return {
        query: queryId,
        found: false,
        status: 'NOT_FOUND' as const,
      };
    }

    const student = db.users.find((u) => u.id === cert.userId);
    const practicum = db.practicums.find((p) => p.id === cert.practicumId);
    const canonicalPayload = buildCanonicalCertificatePayload({
      id: cert.id,
      tokenId: cert.tokenId,
      practicumCode: practicum?.code || 'FT',
      practicumName: practicum?.name || 'Praktikum Fakultas Teknik',
      studentName: student?.name || 'Mahasiswa',
      nim: student?.nim || '-',
      finalScore: cert.finalScore,
      letterGrade: cert.letterGrade,
      issuedAt: cert.issuedAt,
      status: cert.status,
      documentSha3Hash: cert.documentSha3Hash,
      sbtContractAddress: cert.sbtContractAddress,
      sbtChainId: cert.sbtChainId,
    });

    const pqcVerification = verifyCertificatePqc(canonicalPayload, cert.pqcSignature);
    const ed25519Valid = cert.ed25519Signature
      ? verifyClassicalEd25519(pqcVerification.digestSha3Hex, cert.ed25519Signature)
      : false;
    const hybridValid = pqcVerification.valid && ed25519Valid;

    return {
      query: queryId,
      found: true,
      id: cert.id,
      tokenId: cert.tokenId,
      status: cert.status,
      hybridValid,
      studentName: student?.name || 'Mahasiswa',
      nim: student?.nim || '—',
      practicumCode: practicum?.code || 'PRAKTIKUM',
      practicumName: practicum?.name || 'Praktikum Laboratorium',
      finalScore: cert.finalScore,
      letterGrade: cert.letterGrade,
      issuedAt: cert.issuedAt,
    };
  });

  return NextResponse.json({
    checked: results.length,
    validCount: results.filter((r) => r.found && r.status === 'VALID' && r.hybridValid).length,
    results,
  });
}
