import crypto from 'crypto';
import QRCode from 'qrcode';

// Zero-external-PDF-dependency institutional A4 Landscape certificate generator.
// Embeds a crisp vector QR Code (scannable at any zoom), double concentric faculty seal,
// dual signature block (Kepala Lab & Dekan), precise Helvetica character-width centering,
// ID/EN localization, cryptographic proofs, and a REVOKED watermark when applicable.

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
  lang?: 'id' | 'en';
}

export function pdfEscape(input: string): string {
  const nfc = input.normalize('NFC');
  let out = '';
  for (let i = 0; i < nfc.length; i++) {
    const ch = nfc[i];
    const code = nfc.charCodeAt(i);
    if (ch === '\\') out += '\\\\';
    else if (ch === '(') out += '\\(';
    else if (ch === ')') out += '\\)';
    else if (code >= 0x20 && code <= 0x7e) out += ch;
    else if (code >= 0xa0 && code <= 0xff) {
      out += `\\${code.toString(8).padStart(3, '0')}`;
    } else if (ch === '–' || ch === '—') {
      out += '-';
    } else if (ch === '’' || ch === '‘') {
      out += "'";
    } else if (ch === '“' || ch === '”') {
      out += '"';
    } else if (ch === '·' || ch === '•') {
      out += '\\267';
    } else {
      // Transliterate any remaining accented character cleanly
      const stripped = ch.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
      for (let j = 0; j < stripped.length; j++) {
        const sc = stripped.charCodeAt(j);
        if (sc >= 0x20 && sc <= 0x7e) out += stripped[j];
      }
    }
  }
  return out;
}

function estimateTextWidth(text: string, font: 'F1' | 'F2' | 'F3', size: number): number {
  if (font === 'F3') return text.length * size * 0.6;
  const boldBoost = font === 'F2' ? 1.07 : 1;
  let units = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if ('ilIj.,:;!|\' '.includes(ch)) units += 0.27;
    else if ('frt()-/[]'.includes(ch)) units += 0.34;
    else if ('mwMW@'.includes(ch)) units += 0.82;
    else if (ch >= 'A' && ch <= 'Z') units += 0.64;
    else units += 0.52;
  }
  return units * size * boldBoost;
}

function centerText(
  text: string,
  y: number,
  font: 'F1' | 'F2' | 'F3',
  size: number,
  color = '0.031 0.141 0.227',
  centerX = 420.945,
): string {
  const clean = pdfEscape(text);
  const w = estimateTextWidth(clean, font, size);
  const x = Math.max(40, centerX - w / 2);
  return `BT /${font} ${size} Tf ${color} rg 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${clean}) Tj ET`;
}

function leftText(
  text: string,
  x: number,
  y: number,
  font: 'F1' | 'F2' | 'F3',
  size: number,
  color = '0.031 0.141 0.227',
): string {
  return `BT /${font} ${size} Tf ${color} rg 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${pdfEscape(text)}) Tj ET`;
}

function drawVectorQr(data: string, x: number, y: number, totalSize: number): string[] {
  const ops: string[] = [];
  // White quiet-zone background
  ops.push('1 1 1 rg');
  ops.push(`${x.toFixed(2)} ${y.toFixed(2)} ${totalSize.toFixed(2)} ${totalSize.toFixed(2)} re f`);
  ops.push('0.80 0.84 0.89 RG 0.6 w');
  ops.push(`${x.toFixed(2)} ${y.toFixed(2)} ${totalSize.toFixed(2)} ${totalSize.toFixed(2)} re S`);

  try {
    const qr = QRCode.create(data, { errorCorrectionLevel: 'M' });
    const count = qr.modules.size;
    const margin = totalSize * 0.08;
    const cell = (totalSize - margin * 2) / count;
    ops.push('0.031 0.141 0.227 rg');
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.modules.get(r, c)) {
          const rx = x + margin + c * cell;
          // PDF origin is bottom-left, so flip Y row index
          const ry = y + totalSize - margin - (r + 1) * cell;
          ops.push(
            `${rx.toFixed(2)} ${ry.toFixed(2)} ${(cell + 0.08).toFixed(2)} ${(cell + 0.08).toFixed(2)} re f`,
          );
        }
      }
    }
  } catch {
    ops.push(leftText('QR', x + totalSize * 0.35, y + totalSize * 0.45, 'F2', 12));
  }
  return ops;
}

function drawCircle(cx: number, cy: number, r: number): string {
  const k = 0.5522847498 * r;
  return [
    `${(cx + r).toFixed(2)} ${cy.toFixed(2)} m`,
    `${(cx + r).toFixed(2)} ${(cy + k).toFixed(2)} ${(cx + k).toFixed(2)} ${(cy + r).toFixed(2)} ${cx.toFixed(2)} ${(cy + r).toFixed(2)} c`,
    `${(cx - k).toFixed(2)} ${(cy + r).toFixed(2)} ${(cx - r).toFixed(2)} ${(cy + k).toFixed(2)} ${(cx - r).toFixed(2)} ${cy.toFixed(2)} c`,
    `${(cx - r).toFixed(2)} ${(cy - k).toFixed(2)} ${(cx - k).toFixed(2)} ${(cy - r).toFixed(2)} ${cx.toFixed(2)} ${(cy - r).toFixed(2)} c`,
    `${(cx + k).toFixed(2)} ${(cy - r).toFixed(2)} ${(cx + r).toFixed(2)} ${(cy - k).toFixed(2)} ${(cx + r).toFixed(2)} ${cy.toFixed(2)} c`,
  ].join(' ');
}

function drawSignatureWave(x: number, y: number, color: string): string[] {
  return [
    `${color} RG 1.15 w`,
    `${x.toFixed(2)} ${y.toFixed(2)} m`,
    `${(x + 14).toFixed(2)} ${(y + 18).toFixed(2)} ${(x + 26).toFixed(2)} ${(y - 6).toFixed(2)} ${(x + 38).toFixed(2)} ${(y + 8).toFixed(2)} c`,
    `${(x + 50).toFixed(2)} ${(y + 16).toFixed(2)} ${(x + 58).toFixed(2)} ${(y + 1).toFixed(2)} ${(x + 76).toFixed(2)} ${(y + 5).toFixed(2)} c`,
    `${(x + 90).toFixed(2)} ${(y + 8).toFixed(2)} ${(x + 98).toFixed(2)} ${(y + 2).toFixed(2)} ${(x + 110).toFixed(2)} ${(y + 4).toFixed(2)} c`,
    'S',
  ];
}

export function generateCertificatePdfBuffer(input: CertificatePdfInput): Buffer {
  const W = 841.89; // A4 Landscape width (pt)
  const H = 595.28; // A4 Landscape height (pt)
  const isEn = input.lang === 'en';
  const issuedDate = new Date(input.issuedAt).toLocaleDateString(isEn ? 'en-GB' : 'id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const ops: string[] = [
    // Soft alabaster background
    '0.985 0.988 0.992 rg',
    `0 0 ${W} ${H} re f`,
    // Outer navy frame + inner crimson precision rule
    '0.031 0.141 0.227 RG 2.2 w',
    `24 24 ${W - 48} ${H - 48} re S`,
    '0.898 0.231 0.153 RG 0.8 w',
    `34 34 ${W - 68} ${H - 68} re S`,

    // Top institutional bar
    '0.031 0.141 0.227 rg',
    `34 ${H - 96} ${W - 68} 62 re f`,
    // Small crimson geometric crest bar inside header
    '0.898 0.231 0.153 rg',
    `34 ${H - 100} ${W - 68} 4 re f`,
    centerText('FAKULTAS TEKNIK UNIVERSITAS KRISNADWIPAYANA', H - 62, 'F2', 12.5, '1 1 1'),
    centerText(
      isEn
        ? 'SIPRAM - PRACTICUM INFORMATION SYSTEM & POST-QUANTUM CREDENTIALS'
        : 'SIPRAM - SISTEM INFORMASI PRAKTIKUM & KREDENSIAL PASCA-KUANTUM',
      H - 81,
      'F1',
      8.5,
      '0.84 0.88 0.93',
    ),

    // Title
    centerText(
      isEn ? 'CERTIFICATE OF COMPLETION' : 'SERTIFIKAT PENYELESAIAN PRAKTIKUM',
      H - 140,
      'F2',
      22,
      '0.031 0.141 0.227',
    ),
    centerText(
      isEn ? 'OFFICIAL LABORATORY CREDENTIAL' : 'KREDENSIAL RESMI LABORATORIUM TEKNIK',
      H - 158,
      'F2',
      9,
      '0.898 0.231 0.153',
    ),

    // Recipient
    centerText(
      isEn
        ? 'This is to certify that'
        : 'Diberikan dengan bangga kepada mahasiswa Fakultas Teknik',
      H - 190,
      'F1',
      10,
      '0.35 0.40 0.47',
    ),
    centerText(input.studentName, H - 224, 'F2', 24, '0.031 0.141 0.227'),
    centerText(`NIM: ${input.nim}`, H - 243, 'F3', 10, '0.30 0.36 0.44'),

    // Practicum description
    centerText(
      isEn
        ? 'has successfully completed the laboratory practicum'
        : 'telah menyelesaikan secara tuntas kegiatan praktikum',
      H - 270,
      'F1',
      10,
      '0.35 0.40 0.47',
    ),
    centerText(`${input.practicumName} (${input.practicumCode})`, H - 296, 'F2', 15.5, '0.031 0.141 0.227'),
    centerText(input.department || 'Fakultas Teknik UNKRIS', H - 313, 'F1', 9.5, '0.35 0.40 0.47'),

    // Score Divider Box
    '0.96 0.97 0.985 rg',
    `196 ${H - 368} 450 40 re f`,
    '0.84 0.88 0.92 RG 0.8 w',
    `196 ${H - 368} 450 40 re S`,
    centerText(isEn ? 'FINAL SCORE' : 'NILAI AKHIR', H - 343, 'F2', 7.5, '0.40 0.45 0.52', 270),
    centerText(`${Number(input.finalScore).toFixed(2)}`, H - 360, 'F3', 13.5, '0.031 0.141 0.227', 270),
    centerText(isEn ? 'GRADE' : 'PREDIKAT', H - 343, 'F2', 7.5, '0.40 0.45 0.52', 421),
    centerText(input.letterGrade, H - 360, 'F2', 13.5, '0.122 0.361 0.263', 421),
    centerText('STATUS', H - 343, 'F2', 7.5, '0.40 0.45 0.52', 572),
    centerText(
      input.status,
      H - 360,
      'F2',
      11.5,
      input.status === 'REVOKED' ? '0.69 0.16 0.21' : '0.122 0.361 0.263',
      572,
    ),

    // Dual Signature Block + Center Faculty Seal
    leftText(isEn ? 'Issued Date' : 'Ditetapkan di Jakarta', 90, 208, 'F1', 8.5, '0.40 0.45 0.52'),
    leftText(issuedDate, 90, 196, 'F2', 9, '0.031 0.141 0.227'),
    ...drawSignatureWave(92, 166, '0.031 0.141 0.227'),
    '0.031 0.141 0.227 RG 0.7 w',
    '86 160 m 236 160 l S',
    leftText(isEn ? 'Head of Laboratory' : 'Kepala Laboratorium FT', 90, 148, 'F2', 8.5, '0.031 0.141 0.227'),
    leftText('SIPRAM · UNKRIS', 90, 137, 'F1', 7.5, '0.45 0.50 0.57'),

    // Center institutional vector seal
    '0.898 0.231 0.153 RG 1.1 w',
    `${drawCircle(420.95, 173, 30)} S`,
    '0.031 0.141 0.227 RG 0.7 w',
    `${drawCircle(420.95, 173, 25)} S`,
    centerText('FT UNKRIS', 177, 'F2', 7, '0.031 0.141 0.227', 420.95),
    centerText('VERIFIED', 166, 'F2', 6.5, '0.898 0.231 0.153', 420.95),
    centerText('PQC SEAL', 157, 'F3', 5.2, '0.35 0.40 0.47', 420.95),

    // Right signature (Dean)
    leftText(isEn ? 'Authorized By' : 'Mengesahkan', 606, 208, 'F1', 8.5, '0.40 0.45 0.52'),
    leftText(isEn ? 'Dean, Faculty of Engineering' : 'Dekan Fakultas Teknik', 606, 196, 'F2', 9, '0.031 0.141 0.227'),
    ...drawSignatureWave(608, 166, '0.031 0.141 0.227'),
    '0.031 0.141 0.227 RG 0.7 w',
    '602 160 m 752 160 l S',
    leftText('UNKRIS · Dekanat', 606, 148, 'F2', 8.5, '0.031 0.141 0.227'),
    leftText(isEn ? 'Digitally Signed (ML-DSA-87)' : 'Tersignatur ML-DSA-87', 606, 137, 'F1', 7.5, '0.45 0.50 0.57'),

    // Footer Cryptographic Metadata Panel + Real Vector QR Code
    '0.945 0.961 0.976 rg',
    `54 46 ${W - 108} 78 re f`,
    '0.82 0.86 0.90 RG 0.6 w',
    `54 46 ${W - 108} 78 re S`,

    ...drawVectorQr(input.verifyUrl, 62, 52, 66),

    leftText(
      'HYBRID Ed25519 + ML-DSA-87 (FIPS 204) · POLYGON SBT ANCHOR',
      142,
      108,
      'F2',
      8,
      '0.031 0.141 0.227',
    ),
    leftText(`ID: ${input.id}  |  SBT Token: #${input.tokenId}  |  Key ID: ${input.pqcKeyId}`, 142, 94, 'F3', 7.2, '0.20 0.26 0.33'),
    leftText(`SHA3-256: ${input.documentSha3Hash}`, 142, 81, 'F3', 6.8, '0.20 0.26 0.33'),
    leftText(`ML-DSA-87 FP: ${input.pqcFingerprint}  |  Chain ${input.sbtChainId}: ${input.sbtContractAddress}`, 142, 68, 'F3', 6.6, '0.20 0.26 0.33'),
    leftText(`${isEn ? 'Verify Online' : 'Verifikasi Publik'}: ${input.verifyUrl}`, 142, 55, 'F3', 6.8, '0.898 0.231 0.153'),
    leftText(
      `PDF-SUM: ${crypto.createHash('sha256').update(`${input.id}:${input.documentSha3Hash}:${input.status}`).digest('hex').slice(0, 14)}`,
      680,
      55,
      'F3',
      6.4,
      '0.45 0.50 0.57',
    ),
  ];

  // Revocation banner & subtle diagonal indicator when revoked
  if (input.status === 'REVOKED') {
    ops.push(
      '0.98 0.90 0.90 rg',
      `140 ${H - 395} 562 20 re f`,
      '0.69 0.16 0.21 RG 0.8 w',
      `140 ${H - 395} 562 20 re S`,
      centerText(
        `REVOKED: ${input.revokeReason || (isEn ? 'Revoked by Faculty Dean' : 'Dicabut oleh Dekanat')}`,
        H - 388,
        'F2',
        8.5,
        '0.69 0.16 0.21',
      ),
      'q 0.866 0.5 -0.5 0.866 250 210 cm',
      'BT /F2 64 Tf 0.82 0.20 0.20 rg 0 0 Tm (REVOKED) Tj ET',
      'Q',
    );
  }

  const streamContent = ops.join('\n');
  const streamBytes = Buffer.from(streamContent, 'utf8');

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R >> >> /Contents 7 0 R >>\nendobj\n`,
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n',
    '6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>\nendobj\n',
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
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, 'utf8');
}
