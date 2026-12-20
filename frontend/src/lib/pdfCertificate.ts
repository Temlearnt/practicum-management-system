import crypto from 'crypto';

// Minimal zero-dependency pure-Node PDF generator for official SIPRAM certificates.
// Emits a crisp A4 Landscape certificate with institutional typography, border,
// scores, cryptographic fingerprints (SHA3-256, Ed25519 + ML-DSA-87), and verify URL.

export interface CertificatePdfInput {
  id: string;
  tokenId: string;
  status: 'VALID' | 'REVOKED';
  studentName: string;
  nim: string;
  practicumCode: string;
  practicumName: string;
  department: string;
  finalScore: number;
  letterGrade: string;
  issuedAt: string;
  documentSha3Hash: string;
  pqcKeyId: string;
  pqcFingerprint: string;
  sbtContractAddress: string;
  sbtChainId: number;
  sbtTxHash: string;
  verifyUrl: string;
  revokeReason?: string;
}

function pdfEscape(input: string): string {
  return input
    .normalize('NFKD')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function centerText(text: string, y: number, font: 'F1' | 'F2' | 'F3', size: number, color = '0.031 0.141 0.227'): string {
  const clean = pdfEscape(text);
  // Approximate Helvetica average glyph width factor (~0.52 for normal, ~0.55 bold, ~0.60 mono)
  const factor = font === 'F2' ? 0.54 : font === 'F3' ? 0.60 : 0.49;
  const approxWidth = clean.length * size * factor;
  const x = Math.max(40, (841.89 - approxWidth) / 2);
  return `BT /${font} ${size} Tf ${color} rg 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${clean}) Tj ET`;
}

function leftText(text: string, x: number, y: number, font: 'F1' | 'F2' | 'F3', size: number, color = '0.031 0.141 0.227'): string {
  return `BT /${font} ${size} Tf ${color} rg 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${pdfEscape(text)}) Tj ET`;
}

export function generateCertificatePdfBuffer(input: CertificatePdfInput): Buffer {
  const W = 841.89; // A4 Landscape width (pt)
  const H = 595.28; // A4 Landscape height (pt)
  const issuedDate = new Date(input.issuedAt).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const ops: string[] = [
    // Soft alabaster background
    '0.985 0.988 0.992 rg',
    `0 0 ${W} ${H} re f`,
    // Outer navy frame
    '0.031 0.141 0.227 RG 2.2 w',
    `26 26 ${W - 52} ${H - 52} re S`,
    // Inner hairline accent frame
    '0.898 0.231 0.153 RG 0.8 w',
    `36 36 ${W - 72} ${H - 72} re S`,
    // Top institutional bar
    '0.031 0.141 0.227 rg',
    `36 ${H - 102} ${W - 72} 66 re f`,
    // Header text on navy bar
    centerText('FAKULTAS TEKNIK UNIVERSITAS KRISNADWIPAYANA', H - 66, 'F2', 12, '1 1 1'),
    centerText('SIPRAM - SISTEM INFORMASI PRAKTIKUM & KREDENSIAL PASCA-KUANTUM', H - 86, 'F1', 9, '0.82 0.87 0.92'),

    // Title
    centerText('CERTIFICATE OF COMPLETION', H - 150, 'F2', 26, '0.031 0.141 0.227'),
    centerText('SERTIFIKAT PENYELESAIAN PRAKTIKUM', H - 170, 'F1', 10.5, '0.898 0.231 0.153'),

    // Recipient
    centerText('Dengan ini menyatakan bahwa / This is to certify that', H - 210, 'F1', 10.5, '0.35 0.40 0.47'),
    centerText(input.studentName, H - 246, 'F2', 24, '0.031 0.141 0.227'),
    centerText(`NIM: ${input.nim}`, H - 266, 'F3', 10.5, '0.30 0.36 0.44'),

    // Practicum description
    centerText('telah menyelesaikan kegiatan praktikum / has successfully completed', H - 300, 'F1', 10.5, '0.35 0.40 0.47'),
    centerText(`${input.practicumName} (${input.practicumCode})`, H - 328, 'F2', 16, '0.031 0.141 0.227'),
    centerText(input.department || 'Fakultas Teknik UNKRIS', H - 346, 'F1', 10, '0.35 0.40 0.47'),

    // Score Divider Box
    '0.88 0.91 0.94 RG 0.8 w',
    `196 ${H - 404} 450 42 re S`,
    leftText('NILAI AKHIR / SCORE', 228, H - 379, 'F2', 8, '0.40 0.45 0.52'),
    leftText(`${Number(input.finalScore).toFixed(2)}`, 245, H - 396, 'F3', 14, '0.031 0.141 0.227'),
    leftText('PREDIKAT / GRADE', 385, H - 379, 'F2', 8, '0.40 0.45 0.52'),
    leftText(input.letterGrade, 418, H - 396, 'F2', 14, '0.122 0.361 0.263'),
    leftText('STATUS', 540, H - 379, 'F2', 8, '0.40 0.45 0.52'),
    leftText(
      input.status,
      540,
      H - 396,
      'F2',
      12,
      input.status === 'REVOKED' ? '0.69 0.16 0.21' : '0.122 0.361 0.263',
    ),

    // Revocation banner if revoked
    ...(input.status === 'REVOKED'
      ? [
          '0.98 0.91 0.91 rg',
          `120 ${H - 432} 602 22 re f`,
          centerText(
            `REVOKED: ${input.revokeReason || 'Sertifikat ini telah dicabut oleh Dekanat'}`,
            H - 425,
            'F2',
            9,
            '0.69 0.16 0.21',
          ),
        ]
      : []),

    // Footer Cryptographic Metadata Panel
    '0.945 0.961 0.976 rg',
    `54 58 ${W - 108} 102 re f`,
    '0.82 0.86 0.90 RG 0.6 w',
    `54 58 ${W - 108} 102 re S`,

    leftText('BUKTI KRIPTOGRAFI & VERIFIKASI PUBLIK (HYBRID Ed25519 + ML-DSA-87)', 70, 142, 'F2', 8.5, '0.031 0.141 0.227'),
    leftText(`ID Sertifikat : ${input.id}  |  SBT Token: #${input.tokenId}  |  Terbit: ${issuedDate}`, 70, 126, 'F3', 8, '0.20 0.26 0.33'),
    leftText(`SHA3-256 Hash : ${input.documentSha3Hash}`, 70, 112, 'F3', 7.5, '0.20 0.26 0.33'),
    leftText(`Issuer Key ID : ${input.pqcKeyId}  |  ML-DSA-87 FP: ${input.pqcFingerprint}`, 70, 98, 'F3', 7.5, '0.20 0.26 0.33'),
    leftText(`Polygon SBT   : ${input.sbtContractAddress} (Chain ${input.sbtChainId})`, 70, 84, 'F3', 7.5, '0.20 0.26 0.33'),
    leftText(`Verifikasi    : ${input.verifyUrl}`, 70, 70, 'F3', 7.5, '0.898 0.231 0.153'),
    leftText(
      `Checksum PDF: ${crypto.createHash('sha256').update(`${input.id}:${input.documentSha3Hash}:${input.status}`).digest('hex').slice(0, 16)}`,
      650,
      70,
      'F3',
      6.8,
      '0.45 0.50 0.57',
    ),
  ];

  const streamContent = ops.join('\n');
  const streamBytes = Buffer.from(streamContent, 'utf8');

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R >> >> /Contents 7 0 R >>\nendobj\n`,
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    '6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj\n',
    `7 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, 'utf8');
}
