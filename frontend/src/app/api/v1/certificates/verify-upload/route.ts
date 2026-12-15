import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mockDb';
import {
  buildCanonicalCertificatePayload,
  sha3Hex,
  verifyCertificatePqc,
} from '@/lib/pqc';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set(['pdf', 'png', 'jpg', 'jpeg', 'json']);

type UploadedCredentialBundle = {
  schema?: string;
  issuer?: string;
  credential?: {
    id: string;
    tokenId: string;
    practicumCode: string;
    practicumName: string;
    studentName: string;
    nim: string;
    finalScore: number;
    letterGrade: string;
    issuedAt: string;
    status: string;
    documentSha3Hash?: string;
    sbtContractAddress?: string;
    sbtChainId?: number;
  };
  proof?: {
    type?: string;
    signature?: string;
    publicKey?: string;
    publicKeyFingerprint?: string;
    sbtTxHash?: string;
  };
};

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');
    const optionalCertificateId = String(formData.get('certificateId') || '').trim();

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ message: 'Silakan pilih file sertifikat untuk diverifikasi' }, { status: 400 });
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ message: 'Ukuran file maksimal 5 MB' }, { status: 400 });
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return NextResponse.json(
        { message: 'Format file yang didukung: PDF, PNG, JPG, atau kredensial .sipram.json' },
        { status: 400 },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const fileSha3 = sha3Hex(buffer);
    const db = getDb();

    // Case 1: JSON Verifiable Credential (.sipram.json) — verifies ML-DSA-87 signature directly!
    if (ext === 'json' || file.type === 'application/json') {
      const parsed = JSON.parse(buffer.toString('utf8')) as UploadedCredentialBundle;
      if (!parsed?.credential?.id || !parsed?.proof?.signature) {
        return NextResponse.json(
          { message: 'Struktur file .sipram.json tidak valid atau tidak memuat tanda tangan PQC' },
          { status: 400 },
        );
      }

      const canonical = buildCanonicalCertificatePayload(parsed.credential);
      const pqcResult = verifyCertificatePqc(
        canonical,
        parsed.proof.signature,
        parsed.proof.publicKey,
      );
      const dbMatch = db.certificates.find((c) => c.id === parsed.credential?.id);
      const statusValid = (dbMatch?.status || parsed.credential.status) === 'VALID';

      return NextResponse.json({
        verified: pqcResult.valid && statusValid,
        mode: 'PQC_VERIFIABLE_CREDENTIAL',
        fileName: file.name,
        fileSize: file.size,
        fileSha3Hash: fileSha3,
        pqcValid: pqcResult.valid,
        pqcAlgorithm: parsed.proof.type || 'ML-DSA-87 (FIPS 204)',
        publicKeyFingerprint: pqcResult.fingerprint,
        digestSha3Hex: pqcResult.digestSha3Hex,
        registryStatus: dbMatch?.status || parsed.credential.status,
        certificateId: parsed.credential.id,
        tokenId: parsed.credential.tokenId,
        credential: parsed.credential,
        sbtTxHash: parsed.proof.sbtTxHash || dbMatch?.sbtTxHash,
        message: pqcResult.valid
          ? statusValid
            ? 'Tanda tangan pasca-kuantum ML-DSA-87 VALID dan sertifikat aktif di SIPRAM.'
            : 'Tanda tangan ML-DSA-87 valid secara matematis, tetapi status sertifikat telah DICABUT (REVOKED).'
          : 'Tanda tangan pasca-kuantum ML-DSA-87 TIDAK VALID — dokumen kemungkinan telah dimodifikasi.',
      });
    }

    // Case 2: PDF / PNG / JPG document — match SHA3-256 hash against database & verify ML-DSA-87
    const certByHash = db.certificates.find((c) => c.documentSha3Hash === fileSha3);
    const certById = optionalCertificateId
      ? db.certificates.find(
          (c) => c.id.toLowerCase() === optionalCertificateId.toLowerCase() || c.tokenId === optionalCertificateId,
        )
      : undefined;
    const cert = certByHash || certById;

    if (!cert) {
      return NextResponse.json(
        {
          verified: false,
          mode: 'DOCUMENT_SHA3_HASH',
          fileName: file.name,
          fileSize: file.size,
          fileSha3Hash: fileSha3,
          pqcValid: false,
          message:
            'Sidik jari SHA3-256 file tidak cocok dengan dokumen sertifikat resmi yang diterbitkan oleh Fakultas Teknik UNKRIS. Jika ini kredensial digital, unggah file .sipram.json atau masukkan ID sertifikat.',
        },
        { status: 404 },
      );
    }

    const hashMatches = cert.documentSha3Hash === fileSha3;
    const student = db.users.find((u) => u.id === cert.userId);
    const practicum = db.practicums.find((p) => p.id === cert.practicumId);
    const canonical = buildCanonicalCertificatePayload({
      id: cert.id,
      tokenId: cert.tokenId,
      practicumCode: practicum?.code || 'FT',
      practicumName: practicum?.name || 'Praktikum',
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
    const pqcResult = verifyCertificatePqc(canonical, cert.pqcSignature);

    return NextResponse.json({
      verified: hashMatches && pqcResult.valid && cert.status === 'VALID',
      mode: 'DOCUMENT_SHA3_HASH',
      fileName: file.name,
      fileSize: file.size,
      fileSha3Hash: fileSha3,
      expectedSha3Hash: cert.documentSha3Hash,
      hashMatches,
      pqcValid: pqcResult.valid,
      pqcAlgorithm: cert.pqcAlgorithm,
      publicKeyFingerprint: pqcResult.fingerprint,
      registryStatus: cert.status,
      certificateId: cert.id,
      tokenId: cert.tokenId,
      credential: {
        id: cert.id,
        tokenId: cert.tokenId,
        studentName: student?.name || 'Mahasiswa',
        nim: student?.nim || '-',
        practicumCode: practicum?.code || 'FT',
        practicumName: practicum?.name || 'Praktikum',
        finalScore: cert.finalScore,
        letterGrade: cert.letterGrade,
        issuedAt: cert.issuedAt,
        status: cert.status,
      },
      sbtTxHash: cert.sbtTxHash,
      message:
        hashMatches && pqcResult.valid
          ? cert.status === 'VALID'
            ? 'Sidik jari SHA3-256 dokumen PDF/gambar dan tanda tangan ML-DSA-87 COCOK & VALID.'
            : 'Dokumen cocok, namun status sertifikat telah DICABUT (REVOKED).'
          : 'Sidik jari SHA3-256 dokumen berbeda dengan catatan sertifikat asli SIPRAM (kemungkinan file diubah atau bukan file asli yang diunggah Dekanat).',
    });
  } catch {
    return NextResponse.json(
      { message: 'Gagal memproses berkas sertifikat yang diunggah' },
      { status: 400 },
    );
  }
}
