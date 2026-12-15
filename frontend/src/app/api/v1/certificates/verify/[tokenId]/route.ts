import { NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { getDb } from '@/lib/mockDb';
import {
  buildCanonicalCertificatePayload,
  getPqcPublicBundle,
  sealWithMlKem1024,
  verifyCertificatePqc,
} from '@/lib/pqc';
import { getWeb3IntegrationStatus, readCertificateOnPolygon } from '@/lib/web3Anchor';

export async function GET(
  request: Request,
  { params }: { params: { tokenId: string } },
) {
  const query = decodeURIComponent(params.tokenId).trim();
  const { searchParams } = new URL(request.url);
  const format = searchParams.get('format');
  const db = getDb();

  const cert = db.certificates.find(
    (c) => c.id.toLowerCase() === query.toLowerCase() || c.tokenId === query,
  );
  if (!cert) {
    return NextResponse.json({ message: 'Sertifikat tidak ditemukan' }, { status: 404 });
  }

  const practicum = db.practicums.find((p) => p.id === cert.practicumId);
  const student = db.users.find((u) => u.id === cert.userId);
  const pqcBundle = getPqcPublicBundle();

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

  const verifiableCredential = {
    schema: 'SIPRAM-VC-PQC-1.0',
    issuer: pqcBundle.issuer,
    credential: JSON.parse(canonicalPayload),
    proof: {
      type: 'ML-DSA-87-FIPS-204',
      digestHash: 'SHA3-256',
      digestSha3Hex: pqcVerification.digestSha3Hex,
      signature: cert.pqcSignature,
      publicKeyFingerprint: cert.pqcPublicKeyFingerprint,
      publicKey: pqcBundle.dsaPublicKey,
      sbtContractAddress: cert.sbtContractAddress,
      sbtChainId: cert.sbtChainId,
      sbtTxHash: cert.sbtTxHash,
    },
  };

  if (format === 'vc') {
    return new NextResponse(JSON.stringify(verifiableCredential, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="${cert.id}.sipram.json"`,
      },
    });
  }

  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  const proto = request.headers.get('x-forwarded-proto') || 'https';
  const verifyUrl = host ? `${proto}://${host}/verify/${encodeURIComponent(cert.id)}` : `/verify/${cert.id}`;

  const qrCodeDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 192,
    margin: 1,
    color: { dark: '#08243a', light: '#ffffff' },
  });

  const kemSealedPreview = sealWithMlKem1024(canonicalPayload);
  const onChainResult = await readCertificateOnPolygon(cert.tokenId);
  const web3Config = getWeb3IntegrationStatus();

  return NextResponse.json({
    ...cert,
    practicum: practicum ?? null,
    student: student
      ? {
          id: student.id,
          name: student.name,
          nim: student.nim,
          walletAddress: student.walletAddress,
        }
      : null,
    qrCodeDataUrl,
    web3Status: {
      ...web3Config,
      onChainRead: onChainResult,
    },
    pqcVerification: {
      signatureValid: pqcVerification.valid,
      digestSha3Hex: pqcVerification.digestSha3Hex,
      algorithm: pqcBundle.signatureAlgorithm,
      hashAlgorithm: pqcBundle.hashAlgorithm,
      publicKeyFingerprint: pqcBundle.dsaFingerprint,
      keySource: pqcBundle.keySource,
      kemAlgorithm: pqcBundle.kemAlgorithm,
      kemEnvelopePreview: {
        algorithm: kemSealedPreview.algorithm,
        kemFingerprint: kemSealedPreview.kemFingerprint,
      },
    },
  });
}
