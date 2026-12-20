import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  assertCsrfSafe,
  getAuthUser,
  getDb,
  issueOrUpdateCertificate,
  notifyUser,
  recordAudit,
  saveDb,
} from '@/lib/mockDb';
import { anchorCertificateOnPolygon, uploadJsonToIpfs } from '@/lib/web3Anchor';

const bulkVerifySchema = z.object({
  gradeIds: z.array(z.string().min(1)).min(1, 'Pilih minimal satu nilai'),
  stage: z.enum(['kalab', 'dekanat']),
});

export async function POST(request: Request) {
  if (!assertCsrfSafe(request)) {
    return NextResponse.json({ message: 'Permintaan lintas origin ditolak' }, { status: 403 });
  }
  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const raw = await request.json().catch(() => null);
  const parsed = bulkVerifySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { message: parsed.error.issues[0]?.message || 'Permintaan verifikasi massal tidak valid' },
      { status: 400 },
    );
  }

  const { gradeIds, stage } = parsed.data;
  if (stage === 'kalab' && user.role !== 'KEPALA_LAB' && user.role !== 'DEKANAT') {
    return NextResponse.json({ message: 'Hanya Kepala Lab yang berhak verifikasi Tahap 1' }, { status: 403 });
  }
  if (stage === 'dekanat' && user.role !== 'DEKANAT') {
    return NextResponse.json(
      { message: 'Hanya Dekanat yang berhak pengesahan akhir massal (segregation of duties).' },
      { status: 403 },
    );
  }

  const db = getDb();
  let updated = 0;
  let skipped = 0;
  let issued = 0;
  const now = new Date().toISOString();

  for (const gradeId of gradeIds) {
    const grade = db.grades.find((g) => g.id === gradeId);
    if (!grade) {
      skipped += 1;
      continue;
    }

    if (stage === 'kalab') {
      if (grade.status !== 'PUBLISHED') {
        skipped += 1;
        continue;
      }
      grade.status = 'KALAB_VERIFIED';
      grade.kalabVerifiedBy = user.id;
      grade.kalabVerifiedAt = now;
      grade.updatedAt = now;
      notifyUser(
        grade.userId,
        'Nilai Diverifikasi Kepala Lab',
        `Nilai akhir (${grade.finalScore} / ${grade.letterGrade}) telah diverifikasi Kepala Lab dan diteruskan ke Dekanat.`,
        'GRADE',
        '/cek-status',
      );
      updated += 1;
    } else {
      if (grade.status !== 'KALAB_VERIFIED') {
        skipped += 1;
        continue;
      }
      grade.status = 'DEKANAT_VERIFIED';
      grade.dekanatVerifiedBy = user.id;
      grade.dekanatVerifiedAt = now;
      grade.updatedAt = now;

      if (grade.isPassed) {
        const student = db.users.find((u) => u.id === grade.userId);
        const practicum = db.practicums.find((p) => p.id === grade.practicumId);
        const ipfsMeta = await uploadJsonToIpfs(
          {
            name: `Sertifikat ${practicum?.name || grade.practicumId} — ${student?.name || grade.userId}`,
            practicumCode: practicum?.code || 'FT',
            nim: student?.nim || '-',
            finalScore: grade.finalScore,
            letterGrade: grade.letterGrade,
            issuedAt: now,
          },
          `sipram-bulk-cert-${practicum?.code || grade.practicumId}-${student?.nim || grade.userId}`,
        );
        const chainAnchor = await anchorCertificateOnPolygon({
          recipientWallet: student?.walletAddress,
          tokenUri: ipfsMeta.ipfsUrl,
          practicumId: practicum?.code || grade.practicumId,
          finalScore: grade.finalScore,
        });
        issueOrUpdateCertificate(
          grade.practicumId,
          grade.userId,
          grade.finalScore,
          grade.letterGrade,
          {
            metadataIpfsHash: ipfsMeta.ipfsHash,
            metadataUrl: ipfsMeta.ipfsUrl,
            sbtTxHash: chainAnchor.txHash,
            tokenId: chainAnchor.tokenId,
          },
        );
        const reg = db.registrations.find((r) => r.id === grade.registrationId);
        if (reg) {
          reg.status = 'COMPLETED';
          reg.completedAt = now;
        }
        issued += 1;
      }
      updated += 1;
    }
  }

  if (updated > 0) {
    recordAudit(
      user,
      stage === 'kalab' ? 'BULK_VERIFY_KALAB' : 'BULK_VERIFY_DEKANAT_ISSUE_CERTS',
      'Grade',
      'batch',
      `Verifikasi massal tahap ${stage}: ${updated} nilai diproses, ${issued} sertifikat diterbitkan, ${skipped} dilewati`,
    );
    saveDb(db);
  }

  return NextResponse.json({ updated, issued, skipped });
}
