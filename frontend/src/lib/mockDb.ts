import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { NextResponse } from 'next/server';
import {
  buildCanonicalCertificatePayload,
  sha3Hex,
  signCertificatePqc,
} from './pqc';

export type Role = 'KEPALA_LAB' | 'DEKANAT' | 'DOSEN' | 'ASISTEN_LAB' | 'MAHASISWA';
export type PracticumStatus = 'DRAFT' | 'ACTIVE' | 'CLOSED' | 'CANCELLED';
export type RegistrationStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'PAID'
  | 'ACTIVE'
  | 'COMPLETED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'REFUNDED';

export type GradeWorkflowStatus =
  | 'DRAFT'
  | 'PUBLISHED'
  | 'KALAB_VERIFIED'
  | 'DEKANAT_VERIFIED';

export interface MockUser {
  id: string;
  name: string;
  email: string;
  nim?: string;
  nip?: string;
  phoneNumber?: string;
  walletAddress?: string;
  role: Role;
  passwordSalt: string;
  passwordHash: string;
  isActive: boolean;
}

export interface MockPracticum {
  id: string;
  code: string;
  name: string;
  description: string;
  department: string;
  rumpun: 'ELITS' | 'ARSIP' | 'MENTRI' | 'FISKAL';
  credits: number;
  quota: number;
  fee: number;
  status: PracticumStatus;
  pretestWeight: number;
  reportWeight: number;
  examWeight: number;
  passingGrade: number;
  createdAt: string;
}

export interface MockSession {
  id: string;
  practicumId: string;
  sessionNumber: number;
  title: string;
  description: string;
  scheduledAt: string;
  duration: number;
  location: string;
  isOnline: boolean;
  meetingUrl?: string;
}

export interface MockModule {
  id: string;
  practicumId: string;
  sessionNumber: number;
  title: string;
  description: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  storageKey?: string;
  sha3Hash: string;
  ipfsHash: string;
  ipfsUrl: string;
  uploadedBy: string;
  uploadedAt: string;
}

export interface MockRegistration {
  id: string;
  practicumId: string;
  userId: string;
  status: RegistrationStatus;
  cardNumber?: string;
  registeredAt: string;
  approvedAt?: string;
  approvedBy?: string;
  paidAt?: string;
  completedAt?: string;
  cancelledAt?: string;
  rejectedReason?: string;
}

export interface MockPayment {
  id: string;
  registrationId: string;
  userId: string;
  amount: number;
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'EXPIRED' | 'REFUNDED';
  method: 'MIDTRANS_SNAP' | 'VIRTUAL_ACCOUNT' | 'QRIS';
  provider?: 'MIDTRANS' | 'SANDBOX_PREVIEW';
  vaBank?: string;
  vaNumber?: string;
  qrisUrl?: string;
  qrisString?: string;
  snapToken?: string;
  snapRedirectUrl?: string;
  midtransOrderId: string;
  midtransTransactionId?: string;
  createdAt: string;
  paidAt?: string;
  expiresAt?: string;
  refundReason?: string;
  refundedAt?: string;
}

export interface MockAttendanceQR {
  id: string;
  practicumId: string;
  sessionId: string;
  token: string;
  expiresAt: string;
  createdBy: string;
  createdAt: string;
}

export interface MockAttendanceRecord {
  id: string;
  sessionId: string;
  practicumId: string;
  registrationId: string;
  userId: string;
  status: 'PRESENT' | 'LATE' | 'ABSENT';
  scannedAt: string;
}

export interface MockGrade {
  id: string;
  registrationId: string;
  practicumId: string;
  userId: string;
  giverId: string;
  pretestScore: number;
  reportScore: number;
  examScore: number;
  finalScore: number;
  letterGrade: string;
  isPassed: boolean;
  status: GradeWorkflowStatus;
  feedbackNote?: string;
  kalabVerifiedBy?: string;
  kalabVerifiedAt?: string;
  dekanatVerifiedBy?: string;
  dekanatVerifiedAt?: string;
  updatedAt: string;
}

export interface MockCertificate {
  id: string;
  practicumId: string;
  userId: string;
  tokenId: string;
  finalScore: number;
  letterGrade: string;
  issuedAt: string;
  status: 'VALID' | 'REVOKED';
  revokeReason?: string;
  metadataIpfsHash: string;
  metadataUrl: string;
  documentSha3Hash: string;
  documentFileName?: string;
  documentMimeType?: string;
  pqcAlgorithm: string;
  pqcSignature: string;
  pqcPublicKeyFingerprint: string;
  sbtContractAddress: string;
  sbtChainId: number;
  sbtTxHash: string;
}

export interface MockAuditLog {
  id: string;
  userId: string;
  actorName: string;
  actorRole: Role;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  createdAt: string;
}

export interface MockSiweNonce {
  address: string;
  nonce: string;
  expiresAt: string;
}

export interface MockNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  category: 'REGISTRATION' | 'PAYMENT' | 'GRADE' | 'CERTIFICATE' | 'ACCOUNT';
  link?: string;
  read: boolean;
  createdAt: string;
}

export interface MockPasswordResetRequest {
  id: string;
  userId: string;
  email: string;
  requestedAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
}

export interface MockDatabase {
  users: MockUser[];
  practicums: MockPracticum[];
  lecturers: { id: string; practicumId: string; userId: string; isCoordinator: boolean }[];
  assistants: { id: string; practicumId: string; userId: string }[];
  sessions: MockSession[];
  modules: MockModule[];
  registrations: MockRegistration[];
  payments: MockPayment[];
  attendanceQRs: MockAttendanceQR[];
  attendanceRecords: MockAttendanceRecord[];
  grades: MockGrade[];
  certificates: MockCertificate[];
  auditLogs: MockAuditLog[];
  siweNonces: MockSiweNonce[];
  notifications: MockNotification[];
  passwordResetRequests: MockPasswordResetRequest[];
}

export const SESSION_COOKIE_NAME = 'sipram_session';

const globalForSecret = globalThis as unknown as { __sipramRuntimeJwtSecret?: string };

function getTokenSecret(): string {
  const envSecret = process.env.JWT_SECRET?.trim();
  if (envSecret) return envSecret;
  if (!globalForSecret.__sipramRuntimeJwtSecret) {
    globalForSecret.__sipramRuntimeJwtSecret = crypto.randomBytes(32).toString('hex');
  }
  return globalForSecret.__sipramRuntimeJwtSecret;
}

export function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const usedSalt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, usedSalt, 64).toString('hex');
  return { salt: usedSalt, hash };
}

export function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  try {
    const { hash } = hashPassword(password, salt);
    return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(expectedHash, 'hex'));
  } catch {
    return false;
  }
}

export function calculateLetterGrade(score: number): string {
  if (score >= 85) return 'A';
  if (score >= 80) return 'A-';
  if (score >= 75) return 'B+';
  if (score >= 70) return 'B';
  if (score >= 65) return 'B-';
  if (score >= 60) return 'C+';
  if (score >= 55) return 'C';
  if (score >= 45) return 'D';
  return 'E';
}

const SBT_CONTRACT_ADDRESS =
  process.env.NEXT_PUBLIC_CONTRACT_CERTIFICATE_SBT || '0x71C95911E9a5D330f4D621842Ec243EE1343292e';
const SBT_CHAIN_ID = Number(process.env.NEXT_PUBLIC_CHAIN_ID || '80002');

function signCertificateRecord(
  cert: Omit<MockCertificate, 'pqcAlgorithm' | 'pqcSignature' | 'pqcPublicKeyFingerprint'>,
  user: MockUser,
  practicum: MockPracticum,
): MockCertificate {
  const payload = buildCanonicalCertificatePayload({
    id: cert.id,
    tokenId: cert.tokenId,
    practicumCode: practicum.code,
    practicumName: practicum.name,
    studentName: user.name,
    nim: user.nim || '-',
    finalScore: cert.finalScore,
    letterGrade: cert.letterGrade,
    issuedAt: cert.issuedAt,
    status: cert.status,
    documentSha3Hash: cert.documentSha3Hash,
    sbtContractAddress: cert.sbtContractAddress,
    sbtChainId: cert.sbtChainId,
  });

  const pqc = signCertificatePqc(payload);
  return {
    ...cert,
    pqcAlgorithm: pqc.algorithm,
    pqcSignature: pqc.signature,
    pqcPublicKeyFingerprint: pqc.publicKeyFingerprint,
  };
}

function createSeededDb(): MockDatabase {
  const demo = hashPassword('Praktikum123!', 'sipram-demo-salt');

  const users: MockUser[] = [
    {
      id: 'usr-dekanat',
      name: 'Prof. Dr. Ir. Hendra Wijaya, M.T.',
      email: 'dekanat@ft.unkris.ac.id',
      nip: '197804122005011001',
      phoneNumber: '081234560100',
      role: 'DEKANAT',
      passwordSalt: demo.salt,
      passwordHash: demo.hash,
      isActive: true,
    },
    {
      id: 'usr-kepala-lab',
      name: 'Dr. Ratna Puspitasari, S.Kom., M.Kom.',
      email: 'ratna.puspitasari@kampus.ac.id',
      nip: '198705152014042001',
      phoneNumber: '081234560101',
      role: 'KEPALA_LAB',
      passwordSalt: demo.salt,
      passwordHash: demo.hash,
      isActive: true,
    },
    {
      id: 'usr-dosen-1',
      name: 'Andi Pratama, S.T., M.Eng.',
      email: 'andi.pratama@kampus.ac.id',
      nip: '198903102018031002',
      phoneNumber: '081234560102',
      role: 'DOSEN',
      passwordSalt: demo.salt,
      passwordHash: demo.hash,
      isActive: true,
    },
    {
      id: 'usr-dosen-2',
      name: 'Dr. Maya Lestari, S.Si., M.Sc.',
      email: 'maya.lestari@kampus.ac.id',
      nip: '198611202012122003',
      phoneNumber: '081234560103',
      role: 'DOSEN',
      passwordSalt: demo.salt,
      passwordHash: demo.hash,
      isActive: true,
    },
    {
      id: 'usr-asisten-1',
      name: 'Fajar Nugraha',
      email: 'fajar.nugraha@kampus.ac.id',
      nim: '2210511001',
      phoneNumber: '081234560201',
      role: 'ASISTEN_LAB',
      passwordSalt: demo.salt,
      passwordHash: demo.hash,
      isActive: true,
    },
    {
      id: 'usr-asisten-2',
      name: 'Nadia Putri',
      email: 'nadia.putri@kampus.ac.id',
      nim: '2210511002',
      phoneNumber: '081234560202',
      role: 'ASISTEN_LAB',
      passwordSalt: demo.salt,
      passwordHash: demo.hash,
      isActive: true,
    },
    ...(
      [
        ['001', 'Bima Saputra'],
        ['002', 'Siti Rahmawati'],
        ['003', 'Dimas Arya'],
        ['004', 'Intan Permata'],
        ['005', 'Rizky Maulana'],
        ['006', 'Ayu Maharani'],
        ['007', 'Rafi Firmansyah'],
        ['008', 'Citra Amelia'],
      ] as const
    ).map(([n, name], i) => ({
      id: `usr-mhs-${n}`,
      name,
      email: `mahasiswa${n}@student.kampus.ac.id`,
      nim: `2310511${n}`,
      phoneNumber: `08123456${String(300 + i).padStart(4, '0')}`,
      walletAddress: i === 0 ? '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC' : undefined,
      role: 'MAHASISWA' as const,
      passwordSalt: demo.salt,
      passwordHash: demo.hash,
      isActive: true,
    })),
  ];

  const practicums: MockPracticum[] = [
    {
      id: 'prk-web',
      code: 'IF201',
      name: 'Praktikum Pemrograman Web',
      description: 'Pengembangan aplikasi web modern dengan API, basis data relasional, dan antarmuka responsif.',
      department: 'Teknik Informatika',
      rumpun: 'ELITS',
      credits: 1,
      quota: 30,
      fee: 150000,
      status: 'ACTIVE',
      pretestWeight: 0.15,
      reportWeight: 0.45,
      examWeight: 0.4,
      passingGrade: 60,
      createdAt: '2026-08-01T08:00:00.000Z',
    },
    {
      id: 'prk-db',
      code: 'IF203',
      name: 'Praktikum Basis Data',
      description: 'Perancangan skema, SQL, normalisasi, transaksi, dan optimasi kueri.',
      department: 'Teknik Informatika',
      rumpun: 'ELITS',
      credits: 1,
      quota: 28,
      fee: 125000,
      status: 'ACTIVE',
      pretestWeight: 0.2,
      reportWeight: 0.4,
      examWeight: 0.4,
      passingGrade: 60,
      createdAt: '2026-08-02T08:00:00.000Z',
    },
    {
      id: 'prk-el',
      code: 'EL204',
      name: 'Praktikum Rangkaian Listrik',
      description: 'Analisis rangkaian AC/DC, impedansi, osiloskop, dan pengukuran daya.',
      department: 'Teknik Elektro',
      rumpun: 'ELITS',
      credits: 1,
      quota: 25,
      fee: 160000,
      status: 'ACTIVE',
      pretestWeight: 0.2,
      reportWeight: 0.4,
      examWeight: 0.4,
      passingGrade: 60,
      createdAt: '2026-08-02T09:00:00.000Z',
    },
    {
      id: 'prk-jarkom',
      code: 'IF305',
      name: 'Praktikum Jaringan Komputer',
      description: 'Konfigurasi jaringan, subnetting, routing, dan analisis protokol.',
      department: 'Teknik Informatika',
      rumpun: 'ELITS',
      credits: 1,
      quota: 24,
      fee: 175000,
      status: 'ACTIVE',
      pretestWeight: 0.2,
      reportWeight: 0.4,
      examWeight: 0.4,
      passingGrade: 65,
      createdAt: '2026-08-03T08:00:00.000Z',
    },
  ];

  const lecturers = [
    { id: 'pl-web-1', practicumId: 'prk-web', userId: 'usr-dosen-1', isCoordinator: true },
    { id: 'pl-web-2', practicumId: 'prk-web', userId: 'usr-dosen-2', isCoordinator: false },
    { id: 'pl-db-1', practicumId: 'prk-db', userId: 'usr-dosen-2', isCoordinator: true },
    { id: 'pl-el-1', practicumId: 'prk-el', userId: 'usr-dosen-1', isCoordinator: true },
    { id: 'pl-net-1', practicumId: 'prk-jarkom', userId: 'usr-dosen-1', isCoordinator: true },
  ];

  const assistants = [
    { id: 'pa-web-1', practicumId: 'prk-web', userId: 'usr-asisten-1' },
    { id: 'pa-web-2', practicumId: 'prk-web', userId: 'usr-asisten-2' },
    { id: 'pa-db-1', practicumId: 'prk-db', userId: 'usr-asisten-1' },
    { id: 'pa-el-1', practicumId: 'prk-el', userId: 'usr-asisten-2' },
    { id: 'pa-net-1', practicumId: 'prk-jarkom', userId: 'usr-asisten-2' },
  ];

  const sessions: MockSession[] = [
    {
      id: 'ses-web-1',
      practicumId: 'prk-web',
      sessionNumber: 1,
      title: 'Pengenalan HTML, CSS, dan Git',
      description: 'Sesi 1: struktur halaman modern dan alur Git.',
      scheduledAt: '2026-09-07T08:00:00+07:00',
      duration: 150,
      location: 'Lab Komputer 2 · ELITS',
      isOnline: false,
    },
    {
      id: 'ses-web-2',
      practicumId: 'prk-web',
      sessionNumber: 2,
      title: 'JavaScript dan manipulasi DOM',
      description: 'Sesi 2: event handler, validasi, dan manipulasi DOM.',
      scheduledAt: '2026-09-14T08:00:00+07:00',
      duration: 150,
      location: 'Lab Komputer 2 · ELITS',
      isOnline: false,
    },
    {
      id: 'ses-web-3',
      practicumId: 'prk-web',
      sessionNumber: 3,
      title: 'REST API dan integrasi layanan',
      description: 'Sesi 3: perancangan endpoint aman dan autentikasi.',
      scheduledAt: '2026-09-21T08:00:00+07:00',
      duration: 150,
      location: 'Lab Komputer 2 · ELITS',
      isOnline: false,
    },
    {
      id: 'ses-db-1',
      practicumId: 'prk-db',
      sessionNumber: 1,
      title: 'ERD dan pemodelan relasional',
      description: 'Sesi 1: perancangan skema relasional kampus.',
      scheduledAt: '2026-09-09T13:00:00+07:00',
      duration: 150,
      location: 'Lab Basis Data · ELITS',
      isOnline: false,
    },
    {
      id: 'ses-db-2',
      practicumId: 'prk-db',
      sessionNumber: 2,
      title: 'SQL dan normalisasi',
      description: 'Sesi 2: normalisasi BCNF dan transaksi ACID.',
      scheduledAt: '2026-09-16T13:00:00+07:00',
      duration: 150,
      location: 'Lab Basis Data · ELITS',
      isOnline: false,
    },
    {
      id: 'ses-net-1',
      practicumId: 'prk-jarkom',
      sessionNumber: 1,
      title: 'Pengantar jaringan dan subnetting',
      description: 'Sesi 1: perhitungan subnetting IPv4 dan VLAN.',
      scheduledAt: '2026-10-12T10:00:00+07:00',
      duration: 150,
      location: 'Lab Jaringan · ELITS',
      isOnline: false,
    },
  ];

  const modules: MockModule[] = [
    {
      id: 'mod-web-1',
      practicumId: 'prk-web',
      sessionNumber: 1,
      title: 'Panduan HTML dan CSS',
      description: 'Materi struktur dokumen dan tata letak responsif.',
      fileName: 'modul-01-html-css.pdf',
      mimeType: 'application/pdf',
      fileSize: 524288,
      sha3Hash: sha3Hex('mod-web-1:modul-01-html-css.pdf'),
      ipfsHash: 'QmDemoModulemodweb1',
      ipfsUrl: 'https://gateway.pinata.cloud/ipfs/QmDemoModulemodweb1',
      uploadedBy: 'usr-asisten-1',
      uploadedAt: '2026-08-18T09:00:00+07:00',
    },
    {
      id: 'mod-web-2',
      practicumId: 'prk-web',
      sessionNumber: 2,
      title: 'Lembar kerja JavaScript',
      description: 'Latihan event, validasi, dan manipulasi DOM.',
      fileName: 'modul-02-javascript-dom.pdf',
      mimeType: 'application/pdf',
      fileSize: 412600,
      sha3Hash: sha3Hex('mod-web-2:modul-02-javascript-dom.pdf'),
      ipfsHash: 'QmDemoModulemodweb2',
      ipfsUrl: 'https://gateway.pinata.cloud/ipfs/QmDemoModulemodweb2',
      uploadedBy: 'usr-asisten-1',
      uploadedAt: '2026-08-19T09:00:00+07:00',
    },
    {
      id: 'mod-db-1',
      practicumId: 'prk-db',
      sessionNumber: 1,
      title: 'Modul pemodelan data',
      description: 'Studi kasus sistem perpustakaan kampus.',
      fileName: 'modul-01-erd-relasional.pdf',
      mimeType: 'application/pdf',
      fileSize: 618240,
      sha3Hash: sha3Hex('mod-db-1:modul-01-erd-relasional.pdf'),
      ipfsHash: 'QmDemoModulemoddb1',
      ipfsUrl: 'https://gateway.pinata.cloud/ipfs/QmDemoModulemoddb1',
      uploadedBy: 'usr-asisten-1',
      uploadedAt: '2026-08-19T10:00:00+07:00',
    },
  ];

  const registrations: MockRegistration[] = [
    {
      id: 'reg-web-001',
      practicumId: 'prk-web',
      userId: 'usr-mhs-001',
      status: 'COMPLETED',
      cardNumber: 'KP-2026-IF201-001',
      registeredAt: '2026-08-20T09:00:00+07:00',
      approvedAt: '2026-08-22T10:00:00+07:00',
      approvedBy: 'usr-kepala-lab',
      paidAt: '2026-08-23T11:15:00+07:00',
      completedAt: '2026-09-22T16:00:00+07:00',
    },
    {
      id: 'reg-web-002',
      practicumId: 'prk-web',
      userId: 'usr-mhs-002',
      status: 'COMPLETED',
      cardNumber: 'KP-2026-IF201-002',
      registeredAt: '2026-08-20T09:00:00+07:00',
      approvedAt: '2026-08-22T10:00:00+07:00',
      approvedBy: 'usr-kepala-lab',
      paidAt: '2026-08-23T11:15:00+07:00',
      completedAt: '2026-09-22T16:00:00+07:00',
    },
    {
      id: 'reg-web-003',
      practicumId: 'prk-web',
      userId: 'usr-mhs-003',
      status: 'ACTIVE',
      cardNumber: 'KP-2026-IF201-003',
      registeredAt: '2026-08-20T09:00:00+07:00',
      approvedAt: '2026-08-22T10:00:00+07:00',
      approvedBy: 'usr-kepala-lab',
      paidAt: '2026-08-23T11:15:00+07:00',
    },
    {
      id: 'reg-web-004',
      practicumId: 'prk-web',
      userId: 'usr-mhs-004',
      status: 'ACTIVE',
      cardNumber: 'KP-2026-IF201-004',
      registeredAt: '2026-08-20T09:00:00+07:00',
      approvedAt: '2026-08-22T10:00:00+07:00',
      approvedBy: 'usr-kepala-lab',
      paidAt: '2026-08-23T11:15:00+07:00',
    },
    {
      id: 'reg-web-005',
      practicumId: 'prk-web',
      userId: 'usr-mhs-005',
      status: 'APPROVED',
      registeredAt: '2026-08-20T09:00:00+07:00',
      approvedAt: '2026-08-22T10:00:00+07:00',
      approvedBy: 'usr-kepala-lab',
    },
    {
      id: 'reg-web-006',
      practicumId: 'prk-web',
      userId: 'usr-mhs-006',
      status: 'PENDING',
      registeredAt: '2026-08-20T09:00:00+07:00',
    },
    {
      id: 'reg-db-001',
      practicumId: 'prk-db',
      userId: 'usr-mhs-001',
      status: 'COMPLETED',
      cardNumber: 'KP-2026-IF203-001',
      registeredAt: '2026-08-20T09:00:00+07:00',
      approvedAt: '2026-08-22T10:00:00+07:00',
      approvedBy: 'usr-kepala-lab',
      paidAt: '2026-08-23T11:15:00+07:00',
      completedAt: '2026-09-22T16:00:00+07:00',
    },
    {
      id: 'reg-db-003',
      practicumId: 'prk-db',
      userId: 'usr-mhs-003',
      status: 'ACTIVE',
      cardNumber: 'KP-2026-IF203-003',
      registeredAt: '2026-08-20T09:00:00+07:00',
      approvedAt: '2026-08-22T10:00:00+07:00',
      approvedBy: 'usr-kepala-lab',
      paidAt: '2026-08-23T11:15:00+07:00',
    },
  ];

  const payments: MockPayment[] = [
    {
      id: 'pay-web-001',
      registrationId: 'reg-web-001',
      userId: 'usr-mhs-001',
      amount: 150000,
      status: 'SUCCESS',
      method: 'VIRTUAL_ACCOUNT',
      vaBank: 'BNI',
      vaNumber: '8808002310511001',
      midtransOrderId: 'SIPRAM-WEB-001',
      createdAt: '2026-08-22T10:05:00+07:00',
      paidAt: '2026-08-23T11:15:00+07:00',
    },
    {
      id: 'pay-web-002',
      registrationId: 'reg-web-002',
      userId: 'usr-mhs-002',
      amount: 150000,
      status: 'SUCCESS',
      method: 'QRIS',
      midtransOrderId: 'SIPRAM-WEB-002',
      createdAt: '2026-08-22T10:15:00+07:00',
      paidAt: '2026-08-23T11:15:00+07:00',
    },
    {
      id: 'pay-web-005',
      registrationId: 'reg-web-005',
      userId: 'usr-mhs-005',
      amount: 150000,
      status: 'PENDING',
      method: 'VIRTUAL_ACCOUNT',
      vaBank: 'BNI',
      vaNumber: '8808002310511005',
      midtransOrderId: 'SIPRAM-WEB-005',
      createdAt: '2026-08-22T10:30:00+07:00',
      expiresAt: '2026-12-30T23:59:59+07:00',
    },
    {
      id: 'pay-db-001',
      registrationId: 'reg-db-001',
      userId: 'usr-mhs-001',
      amount: 125000,
      status: 'SUCCESS',
      method: 'VIRTUAL_ACCOUNT',
      vaBank: 'BNI',
      vaNumber: '8808002310511001',
      midtransOrderId: 'SIPRAM-DB-001',
      createdAt: '2026-08-22T10:35:00+07:00',
      paidAt: '2026-08-23T11:15:00+07:00',
    },
  ];

  const attendanceQRs: MockAttendanceQR[] = [
    {
      id: 'aqr-web-3',
      practicumId: 'prk-web',
      sessionId: 'ses-web-3',
      token: 'SIPRAM-ABSEN-WEB3',
      expiresAt: '2027-01-01T00:00:00+07:00',
      createdBy: 'usr-asisten-1',
      createdAt: '2026-09-21T07:50:00+07:00',
    },
  ];

  const attendanceRecords: MockAttendanceRecord[] = [
    {
      id: 'att-web-001-1',
      sessionId: 'ses-web-1',
      practicumId: 'prk-web',
      registrationId: 'reg-web-001',
      userId: 'usr-mhs-001',
      status: 'PRESENT',
      scannedAt: '2026-09-07T08:04:00+07:00',
    },
    {
      id: 'att-web-001-2',
      sessionId: 'ses-web-2',
      practicumId: 'prk-web',
      registrationId: 'reg-web-001',
      userId: 'usr-mhs-001',
      status: 'PRESENT',
      scannedAt: '2026-09-14T08:02:00+07:00',
    },
    {
      id: 'att-web-001-3',
      sessionId: 'ses-web-3',
      practicumId: 'prk-web',
      registrationId: 'reg-web-001',
      userId: 'usr-mhs-001',
      status: 'PRESENT',
      scannedAt: '2026-09-21T08:05:00+07:00',
    },
  ];

  const grades: MockGrade[] = [
    {
      id: 'grd-web-001',
      registrationId: 'reg-web-001',
      practicumId: 'prk-web',
      userId: 'usr-mhs-001',
      giverId: 'usr-dosen-1',
      pretestScore: 88,
      reportScore: 90,
      examScore: 90,
      finalScore: 89.6,
      letterGrade: 'A',
      isPassed: true,
      status: 'DEKANAT_VERIFIED',
      feedbackNote: 'Implementasi REST API rapi dan memenuhi seluruh spesifikasi modul.',
      kalabVerifiedBy: 'usr-kepala-lab',
      kalabVerifiedAt: '2026-09-22T14:00:00+07:00',
      dekanatVerifiedBy: 'usr-dekanat',
      dekanatVerifiedAt: '2026-09-23T09:00:00+07:00',
      updatedAt: '2026-09-23T09:00:00+07:00',
    },
    {
      id: 'grd-web-002',
      registrationId: 'reg-web-002',
      practicumId: 'prk-web',
      userId: 'usr-mhs-002',
      giverId: 'usr-dosen-1',
      pretestScore: 78,
      reportScore: 82,
      examScore: 80,
      finalScore: 80.4,
      letterGrade: 'A-',
      isPassed: true,
      status: 'DEKANAT_VERIFIED',
      kalabVerifiedBy: 'usr-kepala-lab',
      kalabVerifiedAt: '2026-09-22T14:15:00+07:00',
      dekanatVerifiedBy: 'usr-dekanat',
      dekanatVerifiedAt: '2026-09-23T09:10:00+07:00',
      updatedAt: '2026-09-23T09:10:00+07:00',
    },
    {
      id: 'grd-web-003',
      registrationId: 'reg-web-003',
      practicumId: 'prk-web',
      userId: 'usr-mhs-003',
      giverId: 'usr-dosen-1',
      pretestScore: 82,
      reportScore: 85,
      examScore: 84,
      finalScore: 84.1,
      letterGrade: 'A-',
      isPassed: true,
      status: 'KALAB_VERIFIED',
      feedbackNote: 'Menunggu pengesahan akhir Dekanat.',
      kalabVerifiedBy: 'usr-kepala-lab',
      kalabVerifiedAt: '2026-09-24T11:00:00+07:00',
      updatedAt: '2026-09-24T11:00:00+07:00',
    },
    {
      id: 'grd-db-001',
      registrationId: 'reg-db-001',
      practicumId: 'prk-db',
      userId: 'usr-mhs-001',
      giverId: 'usr-dosen-2',
      pretestScore: 90,
      reportScore: 92,
      examScore: 91,
      finalScore: 91.2,
      letterGrade: 'A',
      isPassed: true,
      status: 'DEKANAT_VERIFIED',
      kalabVerifiedBy: 'usr-kepala-lab',
      kalabVerifiedAt: '2026-09-23T14:00:00+07:00',
      dekanatVerifiedBy: 'usr-dekanat',
      dekanatVerifiedAt: '2026-09-24T09:30:00+07:00',
      updatedAt: '2026-09-24T09:30:00+07:00',
    },
  ];

  const baseCertificates: Array<{
    id: string;
    practicumId: string;
    userId: string;
    tokenId: string;
    finalScore: number;
    letterGrade: string;
    issuedAt: string;
    status: 'VALID' | 'REVOKED';
    metadataIpfsHash: string;
    metadataUrl: string;
    sbtTxHash: string;
  }> = [
    {
      id: 'cert-web-001',
      practicumId: 'prk-web',
      userId: 'usr-mhs-001',
      tokenId: '1001',
      finalScore: 89.6,
      letterGrade: 'A',
      issuedAt: '2026-09-23T10:00:00+07:00',
      status: 'VALID',
      metadataIpfsHash: 'QmCertificatecertweb001',
      metadataUrl: 'https://gateway.pinata.cloud/ipfs/QmCertificatecertweb001',
      sbtTxHash: `0x${sha3Hex('sbt-tx-cert-web-001')}`,
    },
    {
      id: 'cert-web-002',
      practicumId: 'prk-web',
      userId: 'usr-mhs-002',
      tokenId: '1002',
      finalScore: 80.4,
      letterGrade: 'A-',
      issuedAt: '2026-09-23T10:00:00+07:00',
      status: 'VALID',
      metadataIpfsHash: 'QmCertificatecertweb002',
      metadataUrl: 'https://gateway.pinata.cloud/ipfs/QmCertificatecertweb002',
      sbtTxHash: `0x${sha3Hex('sbt-tx-cert-web-002')}`,
    },
    {
      id: 'cert-db-001',
      practicumId: 'prk-db',
      userId: 'usr-mhs-001',
      tokenId: '1003',
      finalScore: 91.2,
      letterGrade: 'A',
      issuedAt: '2026-09-24T10:00:00+07:00',
      status: 'VALID',
      metadataIpfsHash: 'QmCertificatecertdb001',
      metadataUrl: 'https://gateway.pinata.cloud/ipfs/QmCertificatecertdb001',
      sbtTxHash: `0x${sha3Hex('sbt-tx-cert-db-001')}`,
    },
  ];

  const certificates: MockCertificate[] = baseCertificates.map((raw) => {
    const user = users.find((u) => u.id === raw.userId)!;
    const practicum = practicums.find((p) => p.id === raw.practicumId)!;
    const docHash = sha3Hex(`SIPRAM-DOC:${raw.id}:${raw.tokenId}:${user.nim}:${practicum.code}`);
    return signCertificateRecord(
      {
        ...raw,
        documentSha3Hash: docHash,
        documentFileName: `${raw.id}-${user.nim}.pdf`,
        documentMimeType: 'application/pdf',
        sbtContractAddress: SBT_CONTRACT_ADDRESS,
        sbtChainId: SBT_CHAIN_ID,
      },
      user,
      practicum,
    );
  });

  const auditLogs: MockAuditLog[] = [
    {
      id: 'aud-001',
      userId: 'usr-dekanat',
      actorName: 'Prof. Dr. Ir. Hendra Wijaya, M.T.',
      actorRole: 'DEKANAT',
      action: 'ISSUE_CERTIFICATE_PQC_SBT',
      entityType: 'Certificate',
      entityId: 'cert-web-001',
      details: 'Diterbitkan dengan tanda tangan ML-DSA-87 dan jangkar SBT #1001',
      createdAt: '2026-09-23T10:00:00+07:00',
    },
  ];

  return {
    users,
    practicums,
    lecturers,
    assistants,
    sessions,
    modules,
    registrations,
    payments,
    attendanceQRs,
    attendanceRecords,
    grades,
    certificates,
    auditLogs,
    siweNonces: [],
    notifications: [
      {
        id: 'notif-001',
        userId: 'usr-mhs-1',
        title: 'Sertifikat & PQC Diterbitkan',
        message: 'Sertifikat Praktikum Pemrograman Web (cert-web-001) telah disahkan Dekanat dan ditandatangani ML-DSA-87.',
        category: 'CERTIFICATE',
        link: '/verify/cert-web-001',
        read: false,
        createdAt: '2026-09-23T10:05:00+07:00',
      },
    ],
    passwordResetRequests: [],
  };
}

function getStorageFilePath(): string {
  const baseDir = path.resolve(process.cwd(), '.sipram-data');
  const filePath = path.resolve(baseDir, 'db.json');
  if (!filePath.startsWith(baseDir + path.sep)) {
    throw new Error('Invalid storage path boundary');
  }
  return filePath;
}

const globalForMock = globalThis as unknown as { __sipramMockDb?: MockDatabase };

function reSignSeededCertificatesIfEphemeral(db: MockDatabase) {
  db.certificates = db.certificates.map((cert) => {
    const user = db.users.find((u) => u.id === cert.userId);
    const practicum = db.practicums.find((p) => p.id === cert.practicumId);
    if (!user || !practicum) return cert;
    // Ensure signatures match the current runtime issuer key if ephemeral runtime key is active
    if (!process.env.PQC_SIGNING_SEED) {
      return signCertificateRecord(cert, user, practicum);
    }
    return cert;
  });
}

export function getDb(): MockDatabase {
  if (!globalForMock.__sipramMockDb) {
    try {
      const storagePath = getStorageFilePath();
      if (fs.existsSync(storagePath)) {
        const raw = fs.readFileSync(storagePath, 'utf8');
        const parsed = JSON.parse(raw) as MockDatabase;
        if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.certificates)) {
          if (!Array.isArray(parsed.notifications)) parsed.notifications = [];
          if (!Array.isArray(parsed.passwordResetRequests)) parsed.passwordResetRequests = [];
          if (!Array.isArray(parsed.siweNonces)) parsed.siweNonces = [];
          reSignSeededCertificatesIfEphemeral(parsed);
          globalForMock.__sipramMockDb = parsed;
          return globalForMock.__sipramMockDb;
        }
      }
    } catch {
      // Fallback to seeded database if disk cache is unreadable
    }
    globalForMock.__sipramMockDb = createSeededDb();
    saveDb(globalForMock.__sipramMockDb);
  }
  return globalForMock.__sipramMockDb;
}

function getUploadsBaseDir(): string {
  const uploadsDir = path.resolve(process.cwd(), '.sipram-data', 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  return uploadsDir;
}

export function saveUploadedFileSafe(buffer: Buffer, rawExt: string): string {
  const safeExt = rawExt.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8) || 'bin';
  const storageKey = `${crypto.randomUUID()}.${safeExt}`;
  const uploadsDir = getUploadsBaseDir();
  const targetPath = path.resolve(uploadsDir, storageKey);
  if (!targetPath.startsWith(uploadsDir + path.sep)) {
    throw new Error('Invalid upload path boundary');
  }
  fs.writeFileSync(targetPath, buffer);
  return storageKey;
}

export function readUploadedFileSafe(storageKey?: string): Buffer | null {
  if (!storageKey || !/^[a-f0-9-]{36}\.[a-z0-9]{1,8}$/.test(storageKey)) {
    return null;
  }
  const uploadsDir = getUploadsBaseDir();
  const targetPath = path.resolve(uploadsDir, storageKey);
  if (!targetPath.startsWith(uploadsDir + path.sep) || !fs.existsSync(targetPath)) {
    return null;
  }
  return fs.readFileSync(targetPath);
}

export function notifyUser(
  userId: string,
  title: string,
  message: string,
  category: MockNotification['category'],
  link?: string,
) {
  const db = getDb();
  if (!Array.isArray(db.notifications)) {
    db.notifications = [];
  }
  db.notifications.unshift({
    id: `notif-${crypto.randomUUID().slice(0, 8)}`,
    userId,
    title,
    message,
    category,
    link,
    read: false,
    createdAt: new Date().toISOString(),
  });
  if (db.notifications.length > 300) {
    db.notifications.length = 300;
  }
}

export function saveDb(db?: MockDatabase) {
  const target = db || globalForMock.__sipramMockDb;
  if (!target) return;
  try {
    const storagePath = getStorageFilePath();
    const dir = path.dirname(storagePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(storagePath, JSON.stringify(target, null, 2), 'utf8');
  } catch {
    // Non-fatal in read-only filesystem environments
  }
}

export function recordAudit(
  actor: MockUser,
  action: string,
  entityType: string,
  entityId: string,
  details: string,
) {
  const db = getDb();
  db.auditLogs.unshift({
    id: `aud-${crypto.randomUUID()}`,
    userId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action,
    entityType,
    entityId,
    details,
    createdAt: new Date().toISOString(),
  });
  if (db.auditLogs.length > 200) {
    db.auditLogs.length = 200;
  }
}

export function settlePaymentRecord(
  paymentId: string,
  actor?: MockUser,
): { payment: MockPayment; registration: MockRegistration } | null {
  const db = getDb();
  const payment = db.payments.find((p) => p.id === paymentId);
  if (!payment) return null;
  const registration = db.registrations.find((r) => r.id === payment.registrationId);
  if (!registration) return null;

  const practicum = db.practicums.find((p) => p.id === registration.practicumId);
  const student = db.users.find((u) => u.id === registration.userId);

  if (payment.status !== 'SUCCESS') {
    payment.status = 'SUCCESS';
    payment.paidAt = new Date().toISOString();
    registration.status = 'ACTIVE';
    registration.paidAt = payment.paidAt;
    if (!registration.cardNumber) {
      const seq = String(
        db.registrations.filter(
          (r) => r.practicumId === registration.practicumId && r.cardNumber,
        ).length + 1,
      ).padStart(3, '0');
      registration.cardNumber = `KP-${new Date().getFullYear()}-${practicum?.code || 'FT'}-${seq}`;
    }

    const actorUser = actor || student;
    if (actorUser) {
      recordAudit(
        actorUser,
        'MIDTRANS_PAYMENT_SETTLED',
        'Payment',
        payment.id,
        `Pembayaran ${payment.method} (${payment.midtransOrderId}) Rp ${payment.amount.toLocaleString('id-ID')} lunas untuk ${student?.nim || payment.userId}. Kartu ${registration.cardNumber} diterbitkan.`,
      );
    }
    notifyUser(
      payment.userId,
      'Pembayaran Lunas & Kartu Aktif',
      `Pembayaran Rp ${payment.amount.toLocaleString('id-ID')} untuk ${practicum?.name || 'Praktikum'} telah lunas. Nomor Kartu Praktikum: ${registration.cardNumber}.`,
      'PAYMENT',
      '/cek-status',
    );
    saveDb(db);
  }

  return { payment, registration };
}

export function issueOrUpdateCertificate(
  practicumId: string,
  userId: string,
  finalScore: number,
  letterGrade: string,
  docMeta?: {
    sha3Hash?: string;
    fileName?: string;
    mimeType?: string;
    metadataIpfsHash?: string;
    metadataUrl?: string;
    sbtTxHash?: string;
    tokenId?: string;
  },
): MockCertificate {
  const db = getDb();
  const user = db.users.find((u) => u.id === userId)!;
  const practicum = db.practicums.find((p) => p.id === practicumId)!;
  const existing = db.certificates.find(
    (c) => c.practicumId === practicumId && c.userId === userId,
  );

  const id = existing?.id || `cert-${practicum.code.toLowerCase()}-${user.nim || userId.slice(-4)}`;
  const tokenId = docMeta?.tokenId || existing?.tokenId || String(1001 + db.certificates.length);
  const issuedAt = existing?.issuedAt || new Date().toISOString();
  const documentSha3Hash =
    docMeta?.sha3Hash ||
    existing?.documentSha3Hash ||
    sha3Hex(`SIPRAM-DOC:${id}:${tokenId}:${user.nim || user.id}:${practicum.code}:${finalScore}`);

  const signed = signCertificateRecord(
    {
      id,
      practicumId,
      userId,
      tokenId,
      finalScore,
      letterGrade,
      issuedAt,
      status: 'VALID',
      metadataIpfsHash:
        docMeta?.metadataIpfsHash || existing?.metadataIpfsHash || `QmCert${sha3Hex(id).slice(0, 20)}`,
      metadataUrl:
        docMeta?.metadataUrl ||
        existing?.metadataUrl ||
        `https://gateway.pinata.cloud/ipfs/QmCert${sha3Hex(id).slice(0, 20)}`,
      documentSha3Hash,
      documentFileName: docMeta?.fileName || existing?.documentFileName || `${id}.pdf`,
      documentMimeType: docMeta?.mimeType || existing?.documentMimeType || 'application/pdf',
      sbtContractAddress: SBT_CONTRACT_ADDRESS,
      sbtChainId: SBT_CHAIN_ID,
      sbtTxHash: docMeta?.sbtTxHash || existing?.sbtTxHash || `0x${sha3Hex(`tx:${id}:${issuedAt}`)}`,
    },
    user,
    practicum,
  );

  if (existing) {
    const idx = db.certificates.findIndex((c) => c.id === existing.id);
    db.certificates[idx] = signed;
  } else {
    db.certificates.unshift(signed);
  }
  notifyUser(
    userId,
    'Sertifikat Praktikum Terbit',
    `Sertifikat ${practicum.name} (${id}) dengan nilai ${finalScore} (${letterGrade}) telah diterbitkan dan ditandatangani PQC ML-DSA-87.`,
    'CERTIFICATE',
    `/verify/${id}`,
  );
  saveDb(db);
  return signed;
}

function base64UrlEncode(input: string): string {
  return Buffer.from(input, 'utf8').toString('base64url');
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, 'base64url').toString('utf8');
}

export function signToken(
  payload: Record<string, unknown>,
  expiresInSeconds = 7 * 24 * 3600,
): string {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64UrlEncode(
    JSON.stringify({
      ...payload,
      exp: Math.floor(Date.now() / 1000) + expiresInSeconds,
    }),
  );
  const sig = crypto
    .createHmac('sha256', getTokenSecret())
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${sig}`;
}

export function verifyToken(token: string): { sub: string; role: Role } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', getTokenSecret())
      .update(`${header}.${body}`)
      .digest('base64url');
    if (sig.length !== expectedSig.length) return null;
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) return null;
    const parsed = JSON.parse(base64UrlDecode(body)) as {
      sub?: string;
      role?: Role;
      exp?: number;
    };
    if (!parsed.sub || !parsed.role) return null;
    if (parsed.exp && Date.now() / 1000 > parsed.exp) return null;
    return { sub: parsed.sub, role: parsed.role };
  } catch {
    return null;
  }
}

function extractCookieToken(request: Request): string | null {
  const cookieHeader = request.headers.get('cookie');
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const eq = pair.indexOf('=');
    if (eq === -1) continue;
    const key = pair.slice(0, eq).trim();
    if (key === SESSION_COOKIE_NAME) {
      return decodeURIComponent(pair.slice(eq + 1).trim());
    }
  }
  return null;
}

export function getAuthUser(request: Request): MockUser | null {
  const auth = request.headers.get('authorization');
  const bearerToken = auth?.startsWith('Bearer ') ? auth.slice(7).trim() : null;
  const token = bearerToken || extractCookieToken(request);
  if (!token) return null;

  const payload = verifyToken(token);
  if (!payload) return null;
  const user = getDb().users.find((u) => u.id === payload.sub && u.isActive);
  return user ?? null;
}

export function assertCsrfSafe(request: Request): boolean {
  const auth = request.headers.get('authorization');
  if (auth?.startsWith('Bearer ')) return true;
  if (request.headers.get('x-requested-with') === 'SIPRAM-Portal') return true;
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      return originHost === host;
    } catch {
      return false;
    }
  }
  return false;
}

export function attachSessionCookie(response: NextResponse, token: string): NextResponse {
  response.headers.append(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; Max-Age=${7 * 24 * 3600}; HttpOnly; Secure; SameSite=None; Partitioned`,
  );
  return response;
}

export function clearSessionCookie(response: NextResponse): NextResponse {
  response.headers.append(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned`,
  );
  return response;
}

export function sanitizeUser(user: MockUser) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    nim: user.nim,
    nip: user.nip,
    phoneNumber: user.phoneNumber,
    walletAddress: user.walletAddress,
    role: user.role,
    isActive: user.isActive,
  };
}
