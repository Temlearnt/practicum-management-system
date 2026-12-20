import crypto from 'crypto';
import { NextResponse } from 'next/server';
import {
  assertCsrfSafe,
  calculateLetterGrade,
  getAuthUser,
  getDb,
  issueOrUpdateCertificate,
  notifyUser,
  recordAudit,
  saveDb,
} from '@/lib/mockDb';
import { anchorCertificateOnPolygon, uploadJsonToIpfs } from '@/lib/web3Anchor';

export async function GET(request: Request) {
  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const db = getDb();
  const list = db.grades
    .filter((g) => user.role !== 'MAHASISWA' || g.userId === user.id)
    .map((g) => {
      const student = db.users.find((u) => u.id === g.userId);
      const practicum = db.practicums.find((p) => p.id === g.practicumId);
      const cert = db.certificates.find(
        (c) => c.practicumId === g.practicumId && c.userId === g.userId,
      );
      return {
        ...g,
        student: student ? { id: student.id, name: student.name, nim: student.nim } : null,
        practicum: practicum ? { id: practicum.id, code: practicum.code, name: practicum.name } : null,
        certificateId: cert?.id || null,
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
  if (!['DOSEN', 'KEPALA_LAB', 'DEKANAT'].includes(user.role)) {
    return NextResponse.json({ message: 'Hanya Dosen atau Kepala Lab yang dapat mengisi nilai' }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as {
    registrationId?: string;
    pretestScore?: number;
    reportScore?: number;
    examScore?: number;
    feedbackNote?: string;
    entries?: Array<{
      nim?: string;
      registrationId?: string;
      practicumId?: string;
      pretestScore?: number;
      reportScore?: number;
      examScore?: number;
      feedbackNote?: string;
    }>;
  } | null;

  const db = getDb();

  // Bulk grade import mode (CSV parser posts entries array)
  if (Array.isArray(body?.entries)) {
    if (body.entries.length === 0) {
      return NextResponse.json({ message: 'Daftar nilai CSV kosong' }, { status: 400 });
    }
    const results: { updated: number; errors: string[] } = { updated: 0, errors: [] };
    for (let i = 0; i < body.entries.length; i += 1) {
      const entry = body.entries[i];
      const pretest = Number(entry.pretestScore);
      const report = Number(entry.reportScore);
      const exam = Number(entry.examScore);
      if ([pretest, report, exam].some((v) => Number.isNaN(v) || v < 0 || v > 100)) {
        results.errors.push(`Baris ${i + 1}: skor harus berada di rentang 0–100`);
        continue;
      }

      let reg = entry.registrationId
        ? db.registrations.find((r) => r.id === entry.registrationId)
        : undefined;
      if (!reg && entry.nim && entry.practicumId) {
        const student = db.users.find((u) => u.nim === entry.nim?.trim());
        if (student) {
          reg = db.registrations.find(
            (r) =>
              r.userId === student.id &&
              r.practicumId === entry.practicumId &&
              r.status !== 'CANCELLED' &&
              r.status !== 'REJECTED',
          );
        }
      }
      if (!reg) {
        results.errors.push(`Baris ${i + 1}: pendaftaran untuk ${entry.nim || entry.registrationId || '-'} tidak ditemukan`);
        continue;
      }

      const prk = db.practicums.find((p) => p.id === reg.practicumId);
      if (!prk) {
        results.errors.push(`Baris ${i + 1}: praktikum tidak ditemukan`);
        continue;
      }

      const finalScore = Number(
        (pretest * prk.pretestWeight + report * prk.reportWeight + exam * prk.examWeight).toFixed(2),
      );
      const letterGrade = calculateLetterGrade(finalScore);
      const isPassed = finalScore >= prk.passingGrade;
      let existing = db.grades.find((g) => g.registrationId === reg.id);
      if (existing) {
        existing.pretestScore = pretest;
        existing.reportScore = report;
        existing.examScore = exam;
        existing.finalScore = finalScore;
        existing.letterGrade = letterGrade;
        existing.isPassed = isPassed;
        existing.giverId = user.id;
        existing.feedbackNote = entry.feedbackNote?.trim() || existing.feedbackNote;
        existing.status = 'PUBLISHED';
        existing.updatedAt = new Date().toISOString();
      } else {
        existing = {
          id: `grd-${crypto.randomUUID().slice(0, 8)}`,
          registrationId: reg.id,
          practicumId: prk.id,
          userId: reg.userId,
          giverId: user.id,
          pretestScore: pretest,
          reportScore: report,
          examScore: exam,
          finalScore,
          letterGrade,
          isPassed,
          status: 'PUBLISHED',
          feedbackNote: entry.feedbackNote?.trim(),
          updatedAt: new Date().toISOString(),
        };
        db.grades.unshift(existing);
      }
      notifyUser(
        reg.userId,
        `Nilai Praktikum ${prk.code} Dipublikasikan`,
        `Nilai akhir ${finalScore} (${letterGrade}) untuk ${prk.name} telah diunggah melalui impor nilai dan menunggu verifikasi Kepala Lab.`,
        'GRADE',
        '/cek-status',
      );
      results.updated += 1;
    }
    if (results.updated > 0) {
      recordAudit(
        user,
        'BULK_IMPORT_GRADES',
        'Grade',
        'batch',
        `Impor massal nilai CSV: ${results.updated} berhasil, ${results.errors.length} gagal`,
      );
      saveDb(db);
    }
    return NextResponse.json(results, { status: results.updated > 0 ? 201 : 400 });
  }

  const registrationId = body?.registrationId?.trim();
  if (!registrationId) {
    return NextResponse.json({ message: 'registrationId wajib diisi' }, { status: 400 });
  }

  const pretest = Number(body?.pretestScore);
  const report = Number(body?.reportScore);
  const exam = Number(body?.examScore);
  if ([pretest, report, exam].some((v) => Number.isNaN(v) || v < 0 || v > 100)) {
    return NextResponse.json({ message: 'Skor pretest, laporan, dan ujian harus antara 0–100' }, { status: 400 });
  }

  const registration = db.registrations.find((r) => r.id === registrationId);
  if (!registration) {
    return NextResponse.json({ message: 'Pendaftaran tidak ditemukan' }, { status: 404 });
  }

  const practicum = db.practicums.find((p) => p.id === registration.practicumId);
  if (!practicum) {
    return NextResponse.json({ message: 'Praktikum tidak ditemukan' }, { status: 404 });
  }

  const finalScore = Number(
    (
      pretest * practicum.pretestWeight +
      report * practicum.reportWeight +
      exam * practicum.examWeight
    ).toFixed(2),
  );
  const letterGrade = calculateLetterGrade(finalScore);
  const isPassed = finalScore >= practicum.passingGrade;

  let grade = db.grades.find((g) => g.registrationId === registrationId);
  if (grade) {
    grade.pretestScore = pretest;
    grade.reportScore = report;
    grade.examScore = exam;
    grade.finalScore = finalScore;
    grade.letterGrade = letterGrade;
    grade.isPassed = isPassed;
    grade.giverId = user.id;
    grade.feedbackNote = body?.feedbackNote?.trim() || grade.feedbackNote;
    grade.status = 'PUBLISHED';
    grade.updatedAt = new Date().toISOString();
  } else {
    grade = {
      id: `grd-${crypto.randomUUID().slice(0, 8)}`,
      registrationId,
      practicumId: practicum.id,
      userId: registration.userId,
      giverId: user.id,
      pretestScore: pretest,
      reportScore: report,
      examScore: exam,
      finalScore,
      letterGrade,
      isPassed,
      status: 'PUBLISHED',
      feedbackNote: body?.feedbackNote?.trim(),
      updatedAt: new Date().toISOString(),
    };
    db.grades.unshift(grade);
  }

  notifyUser(
    registration.userId,
    `Nilai Praktikum ${practicum.code} Dipublikasikan`,
    `Nilai akhir ${finalScore} (${letterGrade}) untuk ${practicum.name} telah diinput oleh dosen dan menunggu verifikasi Kepala Lab.`,
    'GRADE',
    '/cek-status',
  );
  recordAudit(
    user,
    'SUBMIT_GRADE_SIMAK',
    'Grade',
    grade.id,
    `Input nilai ${practicum.code}: ${finalScore} (${letterGrade}) · Status PUBLISHED (menunggu verifikasi Kalab)`,
  );
  saveDb(db);

  return NextResponse.json(grade, { status: 201 });
}

export async function PATCH(request: Request) {
  if (!assertCsrfSafe(request)) {
    return NextResponse.json({ message: 'Permintaan lintas origin ditolak' }, { status: 403 });
  }

  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    gradeId?: string;
    stage?: 'kalab' | 'dekanat';
  } | null;

  const db = getDb();
  const grade = db.grades.find((g) => g.id === body?.gradeId);
  if (!grade) {
    return NextResponse.json({ message: 'Data nilai tidak ditemukan' }, { status: 404 });
  }

  const registration = db.registrations.find((r) => r.id === grade.registrationId);

  if (body?.stage === 'kalab') {
    if (user.role !== 'KEPALA_LAB' && user.role !== 'DEKANAT') {
      return NextResponse.json({ message: 'Hanya Kepala Lab yang berhak verifikasi Tahap 1' }, { status: 403 });
    }
    grade.status = 'KALAB_VERIFIED';
    grade.kalabVerifiedBy = user.id;
    grade.kalabVerifiedAt = new Date().toISOString();
    grade.updatedAt = grade.kalabVerifiedAt;
    notifyUser(
      grade.userId,
      'Nilai Diverifikasi Kepala Lab',
      `Nilai praktikum (${grade.finalScore} / ${grade.letterGrade}) telah diverifikasi Kepala Lab dan diteruskan ke Dekanat.`,
      'GRADE',
      '/cek-status',
    );
    recordAudit(user, 'VERIFY_GRADE_KALAB', 'Grade', grade.id, 'Verifikasi nilai Tahap 1 (Kepala Lab)');
    saveDb(db);
    return NextResponse.json({ grade });
  }

  if (body?.stage === 'dekanat') {
    if (user.role !== 'DEKANAT') {
      return NextResponse.json(
        { message: 'Hanya Dekanat yang berhak melakukan pengesahan akhir & penerbitan sertifikat (segregation of duties).' },
        { status: 403 },
      );
    }
    if (grade.status !== 'KALAB_VERIFIED' && grade.status !== 'DEKANAT_VERIFIED') {
      return NextResponse.json(
        { message: 'Nilai harus diverifikasi Kepala Lab terlebih dahulu sebelum pengesahan akhir Dekanat.' },
        { status: 400 },
      );
    }
    grade.status = 'DEKANAT_VERIFIED';
    grade.dekanatVerifiedBy = user.id;
    grade.dekanatVerifiedAt = new Date().toISOString();
    grade.updatedAt = grade.dekanatVerifiedAt;

    let certificate = null;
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
          issuedAt: new Date().toISOString(),
        },
        `sipram-grade-cert-${practicum?.code || grade.practicumId}-${student?.nim || grade.userId}`,
      );
      const chainAnchor = await anchorCertificateOnPolygon({
        recipientWallet: student?.walletAddress,
        tokenUri: ipfsMeta.ipfsUrl,
        practicumId: practicum?.code || grade.practicumId,
        finalScore: grade.finalScore,
      });

      certificate = issueOrUpdateCertificate(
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
      if (registration) {
        registration.status = 'COMPLETED';
        registration.completedAt = new Date().toISOString();
      }
      recordAudit(
        user,
        'VERIFY_GRADE_DEKANAT_ISSUE_PQC_SBT',
        'Certificate',
        certificate.id,
        `Pengesahan Dekanat + sertifikat ML-DSA-87 & SBT #${certificate.tokenId} (${chainAnchor.live ? 'Polygon Live' : 'Simulasi'})`,
      );
    } else {
      notifyUser(
        grade.userId,
        'Pengesahan Nilai Dekanat',
        `Nilai akhir (${grade.finalScore} / ${grade.letterGrade}) telah disahkan Dekanat.`,
        'GRADE',
        '/cek-status',
      );
      recordAudit(user, 'VERIFY_GRADE_DEKANAT', 'Grade', grade.id, 'Pengesahan Dekanat (tidak lulus)');
    }
    saveDb(db);
    return NextResponse.json({ grade, certificate });
  }

  return NextResponse.json({ message: 'Tahap verifikasi tidak dikenali' }, { status: 400 });
}
