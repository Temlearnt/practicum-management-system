import { NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { getDb } from '@/lib/mockDb';
import { generateCertificatePdfBuffer } from '@/lib/pdfCertificate';
import {
  buildCanonicalCertificatePayload,
  getPqcPublicBundle,
  sealWithMlKem1024,
  verifyCertificatePqc,
  verifyClassicalEd25519,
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

  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  const proto = request.headers.get('x-forwarded-proto') || 'https';
  const baseUrl = host ? `${proto}://${host}` : '';
  const verifyUrl = `${baseUrl}/verify/${encodeURIComponent(cert.id)}`;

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
  const keyId = cert.pqcKeyId || pqcBundle.keyId;

  // W3C Verifiable Credentials / OpenBadges 3.0 compatible JSON-LD structure
  const verifiableCredential = {
    '@context': [
      'https://www.w3.org/ns/credentials/v2',
      'https://purl.imsglobal.org/spec/ob/v3p0/context-3.0.3.json',
    ],
    id: `${baseUrl}/api/v1/certificates/verify/${encodeURIComponent(cert.id)}?format=vc`,
    type: ['VerifiableCredential', 'OpenBadgeCredential'],
    schema: 'SIPRAM-VC-HYBRID-2.0',
    issuer: {
      id: pqcBundle.issuerDid,
      type: ['Profile'],
      name: pqcBundle.issuer,
      url: baseUrl || undefined,
    },
    validFrom: cert.issuedAt,
    credentialStatus: {
      id: `${baseUrl}/api/v1/certificates/crl#${cert.id}`,
      type: 'BitstringStatusListEntry',
      statusPurpose: 'revocation',
      status: cert.status,
    },
    credentialSubject: {
      id: student?.walletAddress
        ? `did:pkh:eip155:${cert.sbtChainId}:${student.walletAddress}`
        : `urn:sipram:student:${student?.nim || cert.userId}`,
      type: ['AchievementSubject'],
      name: student?.name || 'Mahasiswa',
      studentId: student?.nim || '-',
      achievement: {
        id: `urn:sipram:practicum:${practicum?.code || 'FT'}`,
        type: ['Achievement'],
        name: practicum?.name || 'Praktikum Fakultas Teknik',
        description: `Completed ${practicum?.name || 'laboratory practicum'} (${practicum?.code || 'FT'}) with score ${cert.finalScore} (${cert.letterGrade}).`,
        criteria: {
          narrative: `Minimum passing grade met at ${practicum?.department || 'Fakultas Teknik UNKRIS'}.`,
        },
        result: [
          {
            type: ['Result'],
            value: String(cert.finalScore),
            grade: cert.letterGrade,
          },
        ],
      },
    },
    proof: [
      {
        type: 'ML-DSA-87-FIPS-204',
        created: cert.issuedAt,
        verificationMethod: keyId,
        proofPurpose: 'assertionMethod',
        digestHash: 'SHA3-256',
        digestSha3Hex: pqcVerification.digestSha3Hex,
        proofValue: cert.pqcSignature,
        publicKeyFingerprint: cert.pqcPublicKeyFingerprint,
        publicKeyBase64Url: pqcBundle.dsaPublicKey,
      },
      ...(cert.ed25519Signature
        ? [
            {
              type: 'Ed25519Signature2020',
              created: cert.issuedAt,
              verificationMethod: `${pqcBundle.issuerDid}#ed25519-2026-v1`,
              proofPurpose: 'assertionMethod',
              proofValue: cert.ed25519Signature,
              publicKeyFingerprint: cert.ed25519Fingerprint || pqcBundle.ed25519Fingerprint,
              publicKeySpkiBase64Url: pqcBundle.ed25519PublicKey,
            },
          ]
        : []),
    ],
    blockchainAnchor: {
      contractAddress: cert.sbtContractAddress,
      chainId: cert.sbtChainId,
      tokenId: cert.tokenId,
      transactionHash: cert.sbtTxHash,
      ipfsUrl: cert.metadataUrl,
    },
    credential: JSON.parse(canonicalPayload),
  };

  if (format === 'vc') {
    return new NextResponse(JSON.stringify(verifiableCredential, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/ld+json; charset=utf-8',
        'Content-Disposition': `attachment; filename="${cert.id}.w3c-vc.json"`,
      },
    });
  }

  if (format === 'pdf') {
    const pdfBuffer = generateCertificatePdfBuffer({
      id: cert.id,
      tokenId: cert.tokenId,
      status: cert.status,
      studentName: student?.name || 'Mahasiswa',
      nim: student?.nim || '-',
      practicumCode: practicum?.code || 'FT',
      practicumName: practicum?.name || 'Praktikum Fakultas Teknik',
      department: practicum?.department || 'Fakultas Teknik UNKRIS',
      finalScore: cert.finalScore,
      letterGrade: cert.letterGrade,
      issuedAt: cert.issuedAt,
      documentSha3Hash: cert.documentSha3Hash,
      pqcKeyId: keyId,
      pqcFingerprint: cert.pqcPublicKeyFingerprint,
      sbtContractAddress: cert.sbtContractAddress,
      sbtChainId: cert.sbtChainId,
      sbtTxHash: cert.sbtTxHash,
      verifyUrl,
      revokeReason: cert.revokeReason,
      lang: searchParams.get('lang') === 'en' ? 'en' : 'id',
    });
    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${cert.id}.pdf"`,
        'Cache-Control': 'no-store',
      },
    });
  }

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
    links: {
      vcUrl: `/api/v1/certificates/verify/${encodeURIComponent(cert.id)}?format=vc`,
      pdfUrl: `/api/v1/certificates/verify/${encodeURIComponent(cert.id)}?format=pdf`,
      crlUrl: '/api/v1/certificates/crl',
    },
    web3Status: {
      ...web3Config,
      onChainRead: onChainResult,
    },
    pqcVerification: {
      signatureValid: pqcVerification.valid,
      ed25519Valid,
      hybridValid: pqcVerification.valid && (cert.ed25519Signature ? ed25519Valid : true),
      digestSha3Hex: pqcVerification.digestSha3Hex,
      algorithm: pqcBundle.signatureAlgorithm,
      hybridAlgorithm: pqcBundle.hybridAlgorithm,
      hashAlgorithm: pqcBundle.hashAlgorithm,
      keyId,
      issuerDid: pqcBundle.issuerDid,
      publicKeyFingerprint: pqcBundle.dsaFingerprint,
      ed25519Fingerprint: cert.ed25519Fingerprint || pqcBundle.ed25519Fingerprint,
      keySource: pqcBundle.keySource,
      kemAlgorithm: pqcBundle.kemAlgorithm,
      kemEnvelopePreview: {
        algorithm: kemSealedPreview.algorithm,
        kemFingerprint: kemSealedPreview.kemFingerprint,
      },
    },
  });
}
