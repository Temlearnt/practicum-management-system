import { config as loadEnv } from 'dotenv';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.ts';
import { hash } from 'bcryptjs';

loadEnv({ path: '../.env' });

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL belum diatur. Isi file .env di root proyek.');

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
const date = (value: string) => new Date(value);

async function main() {
  const passwordHash = await hash('Praktikum123!', 10);
  const users = [
    { id: 'usr-kepala-lab', name: 'Dr. Ratna Puspitasari, S.Kom., M.Kom.', email: 'ratna.puspitasari@kampus.ac.id', nip: '198705152014042001', phoneNumber: '081234560101', role: 'KEPALA_LAB' as const },
    { id: 'usr-dosen-1', name: 'Andi Pratama, S.T., M.Eng.', email: 'andi.pratama@kampus.ac.id', nip: '198903102018031002', phoneNumber: '081234560102', role: 'DOSEN' as const },
    { id: 'usr-dosen-2', name: 'Dr. Maya Lestari, S.Si., M.Sc.', email: 'maya.lestari@kampus.ac.id', nip: '198611202012122003', phoneNumber: '081234560103', role: 'DOSEN' as const },
    { id: 'usr-asisten-1', name: 'Fajar Nugraha', email: 'fajar.nugraha@kampus.ac.id', nim: '2210511001', phoneNumber: '081234560201', role: 'ASISTEN_LAB' as const },
    { id: 'usr-asisten-2', name: 'Nadia Putri', email: 'nadia.putri@kampus.ac.id', nim: '2210511002', phoneNumber: '081234560202', role: 'ASISTEN_LAB' as const },
    ...[
      ['001', 'Bima Saputra'], ['002', 'Siti Rahmawati'], ['003', 'Dimas Arya'], ['004', 'Intan Permata'],
      ['005', 'Rizky Maulana'], ['006', 'Ayu Maharani'], ['007', 'Rafi Firmansyah'], ['008', 'Citra Amelia'],
    ].map(([n, name], i) => ({ id: `usr-mhs-${n}`, name, email: `mahasiswa${n}@student.kampus.ac.id`, nim: `2310511${n}`, phoneNumber: `08123456${String(300 + i).padStart(4, '0')}`, role: 'MAHASISWA' as const })),
  ];
  for (const user of users) await prisma.user.upsert({ where: { id: user.id }, create: { ...user, passwordHash }, update: { ...user, passwordHash } });

  const practicums = [
    { id: 'prk-web', code: 'IF201', name: 'Praktikum Pemrograman Web', description: 'Pengembangan aplikasi web modern dengan API, basis data relasional, dan antarmuka responsif.', department: 'Informatika', credits: 1, quota: 30, fee: 150000, status: 'ACTIVE' as const, pretestWeight: 0.15, reportWeight: 0.45, examWeight: 0.4, passingGrade: 60 },
    { id: 'prk-db', code: 'IF203', name: 'Praktikum Basis Data', description: 'Perancangan skema, SQL, normalisasi, transaksi, dan optimasi kueri.', department: 'Informatika', credits: 1, quota: 28, fee: 125000, status: 'ACTIVE' as const, pretestWeight: 0.2, reportWeight: 0.4, examWeight: 0.4, passingGrade: 60 },
    { id: 'prk-jarkom', code: 'IF305', name: 'Praktikum Jaringan Komputer', description: 'Konfigurasi jaringan, subnetting, routing, dan analisis protokol.', department: 'Informatika', credits: 1, quota: 24, fee: 175000, status: 'DRAFT' as const, pretestWeight: 0.2, reportWeight: 0.4, examWeight: 0.4, passingGrade: 65 },
  ];
  for (const p of practicums) await prisma.practicum.upsert({ where: { id: p.id }, create: p, update: p });

  for (const [id, practicumId, userId, isCoordinator] of [
    ['pl-web-1', 'prk-web', 'usr-dosen-1', true], ['pl-web-2', 'prk-web', 'usr-dosen-2', false],
    ['pl-db-1', 'prk-db', 'usr-dosen-2', true], ['pl-net-1', 'prk-jarkom', 'usr-dosen-1', true],
  ] as const) await prisma.practicumLecturer.upsert({ where: { id }, create: { id, practicumId, userId, isCoordinator }, update: { practicumId, userId, isCoordinator } });
  for (const [id, practicumId, userId] of [['pa-web-1', 'prk-web', 'usr-asisten-1'], ['pa-web-2', 'prk-web', 'usr-asisten-2'], ['pa-db-1', 'prk-db', 'usr-asisten-1'], ['pa-net-1', 'prk-jarkom', 'usr-asisten-2']] as const) {
    await prisma.practicumAssistant.upsert({ where: { id }, create: { id, practicumId, userId, permissions: { attendance: true, grading: true, moduleUpload: true } }, update: { practicumId, userId, permissions: { attendance: true, grading: true, moduleUpload: true } } });
  }

  const sessions = [
    ['ses-web-1', 'prk-web', 1, 'Pengenalan HTML, CSS, dan Git', '2026-09-07T08:00:00+07:00', 'Lab Komputer 2'],
    ['ses-web-2', 'prk-web', 2, 'JavaScript dan manipulasi DOM', '2026-09-14T08:00:00+07:00', 'Lab Komputer 2'],
    ['ses-web-3', 'prk-web', 3, 'REST API dan integrasi layanan', '2026-09-21T08:00:00+07:00', 'Lab Komputer 2'],
    ['ses-db-1', 'prk-db', 1, 'ERD dan pemodelan relasional', '2026-09-09T13:00:00+07:00', 'Lab Basis Data'],
    ['ses-db-2', 'prk-db', 2, 'SQL dan normalisasi', '2026-09-16T13:00:00+07:00', 'Lab Basis Data'],
    ['ses-net-1', 'prk-jarkom', 1, 'Pengantar jaringan dan subnetting', '2026-10-12T10:00:00+07:00', 'Lab Jaringan'],
  ] as const;
  for (const [id, practicumId, sessionNumber, title, scheduledAt, location] of sessions) await prisma.practicumSession.upsert({ where: { id }, create: { id, practicumId, sessionNumber, title, description: `Sesi ${sessionNumber}: ${title.toLowerCase()}.`, scheduledAt: date(scheduledAt), duration: 150, location }, update: { practicumId, sessionNumber, title, scheduledAt: date(scheduledAt), duration: 150, location } });
  for (const [id, practicumId, sessionNumber, title, description] of [
    ['mod-web-1', 'prk-web', 1, 'Panduan HTML dan CSS', 'Materi struktur dokumen dan tata letak responsif.'],
    ['mod-web-2', 'prk-web', 2, 'Lembar kerja JavaScript', 'Latihan event, validasi, dan manipulasi DOM.'],
    ['mod-db-1', 'prk-db', 1, 'Modul pemodelan data', 'Studi kasus sistem perpustakaan kampus.'],
    ['mod-net-1', 'prk-jarkom', 1, 'Modul subnetting', 'Latihan perhitungan alamat IPv4 dan subnet mask.'],
  ] as const) await prisma.practicumModule.upsert({ where: { id }, create: { id, practicumId, sessionNumber, title, description, ipfsHash: `QmDemoModule${id.replaceAll('-', '')}`, ipfsUrl: `https://gateway.pinata.cloud/ipfs/QmDemoModule${id.replaceAll('-', '')}`, fileSize: 524288n, uploadedBy: 'usr-asisten-1' }, update: { practicumId, sessionNumber, title, description } });

  const enrollments = [
    ['reg-web-001', 'prk-web', 'usr-mhs-001', 'COMPLETED'], ['reg-web-002', 'prk-web', 'usr-mhs-002', 'COMPLETED'],
    ['reg-web-003', 'prk-web', 'usr-mhs-003', 'ACTIVE'], ['reg-web-004', 'prk-web', 'usr-mhs-004', 'ACTIVE'],
    ['reg-web-005', 'prk-web', 'usr-mhs-005', 'APPROVED'], ['reg-web-006', 'prk-web', 'usr-mhs-006', 'PENDING'],
    ['reg-db-001', 'prk-db', 'usr-mhs-001', 'COMPLETED'], ['reg-db-003', 'prk-db', 'usr-mhs-003', 'ACTIVE'],
    ['reg-db-007', 'prk-db', 'usr-mhs-007', 'PAID'], ['reg-net-008', 'prk-jarkom', 'usr-mhs-008', 'PENDING'],
  ] as const;
  for (const [id, practicumId, userId, status] of enrollments) {
    const completed = status === 'COMPLETED'; const approved = ['COMPLETED', 'ACTIVE', 'PAID'].includes(status);
    await prisma.registration.upsert({ where: { id }, create: { id, practicumId, userId, status, registeredAt: date('2026-08-20T09:00:00+07:00'), ...(approved ? { approvedAt: date('2026-08-22T10:00:00+07:00') } : {}), ...(status === 'ACTIVE' || status === 'COMPLETED' || status === 'PAID' ? { paidAt: date('2026-08-23T11:15:00+07:00') } : {}), ...(completed ? { completedAt: date('2026-09-22T16:00:00+07:00') } : {}) }, update: { practicumId, userId, status } });
  }
  const payments = [
    ['pay-web-001', 'reg-web-001', 'usr-mhs-001', 150000, 'SUCCESS', 'VIRTUAL_ACCOUNT'], ['pay-web-002', 'reg-web-002', 'usr-mhs-002', 150000, 'SUCCESS', 'QRIS'],
    ['pay-web-003', 'reg-web-003', 'usr-mhs-003', 150000, 'SUCCESS', 'VIRTUAL_ACCOUNT'], ['pay-web-004', 'reg-web-004', 'usr-mhs-004', 150000, 'SUCCESS', 'QRIS'],
    ['pay-web-005', 'reg-web-005', 'usr-mhs-005', 150000, 'PENDING', 'VIRTUAL_ACCOUNT'], ['pay-web-006', 'reg-web-006', 'usr-mhs-006', 150000, 'PENDING', 'QRIS'],
    ['pay-db-001', 'reg-db-001', 'usr-mhs-001', 125000, 'SUCCESS', 'QRIS'], ['pay-db-003', 'reg-db-003', 'usr-mhs-003', 125000, 'SUCCESS', 'VIRTUAL_ACCOUNT'],
    ['pay-db-007', 'reg-db-007', 'usr-mhs-007', 125000, 'SUCCESS', 'QRIS'], ['pay-net-008', 'reg-net-008', 'usr-mhs-008', 175000, 'FAILED', 'VIRTUAL_ACCOUNT'],
  ] as const;
  for (const [id, registrationId, userId, amount, status, method] of payments) await prisma.payment.upsert({ where: { id }, create: { id, registrationId, userId, amount, status, method, midtransOrderId: `DEMO-${id.toUpperCase()}`, ...(status === 'SUCCESS' ? { paidAt: date('2026-08-23T11:15:00+07:00') } : {}), ...(status === 'PENDING' ? { vaNumber: `8808${id.replace(/\D/g, '').padStart(8, '0')}`, vaBank: 'bca' } : {}) }, update: { registrationId, userId, amount, status, method } });

  for (const [id, sessionId, qrCode, token] of [['qr-web-1', 'ses-web-1', 'PRAKTIKUM-WEB-2026-01', 'demo-token-web-01'], ['qr-web-2', 'ses-web-2', 'PRAKTIKUM-WEB-2026-02', 'demo-token-web-02'], ['qr-db-1', 'ses-db-1', 'PRAKTIKUM-DB-2026-01', 'demo-token-db-01']] as const) await prisma.attendanceQR.upsert({ where: { id }, create: { id, sessionId, qrCode, token, expiredAt: date('2026-12-31T23:59:00+07:00'), createdBy: 'usr-asisten-1' }, update: { sessionId, qrCode, token } });
  const attendanceRows = [
    ['att-web-001-1', 'ses-web-1', 'usr-mhs-001', 'qr-web-1', 'PRESENT'], ['att-web-002-1', 'ses-web-1', 'usr-mhs-002', 'qr-web-1', 'LATE'], ['att-web-003-1', 'ses-web-1', 'usr-mhs-003', 'qr-web-1', 'PRESENT'], ['att-web-004-1', 'ses-web-1', 'usr-mhs-004', 'qr-web-1', 'EXCUSED'],
    ['att-web-001-2', 'ses-web-2', 'usr-mhs-001', 'qr-web-2', 'PRESENT'], ['att-web-002-2', 'ses-web-2', 'usr-mhs-002', 'qr-web-2', 'PRESENT'], ['att-web-003-2', 'ses-web-2', 'usr-mhs-003', 'qr-web-2', 'ABSENT'],
    ['att-db-001-1', 'ses-db-1', 'usr-mhs-001', 'qr-db-1', 'PRESENT'], ['att-db-003-1', 'ses-db-1', 'usr-mhs-003', 'qr-db-1', 'LATE'],
  ] as const;
  for (const [id, sessionId, userId, qrId, status] of attendanceRows) await prisma.attendance.upsert({ where: { id }, create: { id, sessionId, userId, qrId, status, attendedAt: date('2026-09-07T08:05:00+07:00'), ...(status === 'EXCUSED' ? { overriddenBy: 'usr-asisten-1', overrideReason: 'Surat keterangan sakit telah diverifikasi.' } : {}) }, update: { sessionId, userId, qrId, status } });

  const grades = [
    ['grade-web-001', 'reg-web-001', 'usr-mhs-001', 'usr-dosen-1', 88, 92, 90, 'PUBLISHED'],
    ['grade-web-002', 'reg-web-002', 'usr-mhs-002', 'usr-dosen-1', 76, 84, 79, 'PUBLISHED'],
    ['grade-db-001', 'reg-db-001', 'usr-mhs-001', 'usr-dosen-2', 91, 87, 94, 'PUBLISHED'],
    ['grade-web-003', 'reg-web-003', 'usr-mhs-003', 'usr-dosen-1', 80, 86, 78, 'DRAFT'],
  ] as const;
  for (const [id, registrationId, userId, giverId, pretestScore, reportScore, examScore, status] of grades) {
    const finalScore = Math.round((pretestScore * 0.15 + reportScore * 0.45 + examScore * 0.4) * 100) / 100;
    const letterGrade = finalScore >= 85 ? 'A' : finalScore >= 75 ? 'B' : finalScore >= 65 ? 'C' : finalScore >= 50 ? 'D' : 'E';
    await prisma.grade.upsert({ where: { id }, create: { id, registrationId, userId, giverId, pretestScore, reportScore, examScore, finalScore, letterGrade, isPassed: finalScore >= 60, status, feedbackIpfsHash: `QmFeedback${id.replaceAll('-', '')}`, feedbackUrl: `https://gateway.pinata.cloud/ipfs/QmFeedback${id.replaceAll('-', '')}` }, update: { registrationId, userId, giverId, pretestScore, reportScore, examScore, finalScore, letterGrade, isPassed: finalScore >= 60, status } });
  }
  for (const [id, practicumId, userId, tokenId, finalScore, letterGrade, status] of [
    ['cert-web-001', 'prk-web', 'usr-mhs-001', 1001n, 89.6, 'A', 'VALID'], ['cert-web-002', 'prk-web', 'usr-mhs-002', 1002n, 80.4, 'B', 'VALID'], ['cert-db-001', 'prk-db', 'usr-mhs-001', 1003n, 91.2, 'A', 'VALID'],
  ] as const) await prisma.certificate.upsert({ where: { id }, create: { id, practicumId, userId, tokenId, finalScore, letterGrade, metadataIpfsHash: `QmCertificate${id.replaceAll('-', '')}`, metadataUrl: `https://gateway.pinata.cloud/ipfs/QmCertificate${id.replaceAll('-', '')}`, status }, update: { practicumId, userId, finalScore, letterGrade, status } });
  for (const [id, userId, action, entity, entityId, details] of [
    ['audit-001', 'usr-kepala-lab', 'PRACTICUM_CREATED', 'Practicum', 'prk-web', { code: 'IF201', name: 'Praktikum Pemrograman Web' }],
    ['audit-002', 'usr-dosen-1', 'GRADE_PUBLISHED', 'Grade', 'grade-web-001', { registrationId: 'reg-web-001', finalScore: 89.6 }],
    ['audit-003', 'usr-asisten-1', 'ATTENDANCE_OVERRIDDEN', 'Attendance', 'att-web-004-1', { reason: 'Surat keterangan sakit telah diverifikasi.' }],
    ['audit-004', 'usr-mhs-003', 'REGISTRATION_SUBMITTED', 'Registration', 'reg-web-003', { practicumCode: 'IF201' }],
  ] as const) await prisma.auditLog.upsert({ where: { id }, create: { id, userId, action, entity, entityId, details, ipAddress: '192.168.1.25', userAgent: 'Sipram Demo Seed/1.0', createdAt: date('2026-08-20T09:00:00+07:00') }, update: { userId, action, entity, entityId, details } });

  console.log(`Seed selesai: ${users.length} pengguna, ${practicums.length} praktikum, dan seluruh 14 tabel telah diisi dengan data demo.`);
  console.log('Akun demo menggunakan password: Praktikum123!');
}

main().catch((error) => { console.error('Seed gagal:', error); process.exitCode = 1; }).finally(async () => { await prisma.$disconnect(); });
