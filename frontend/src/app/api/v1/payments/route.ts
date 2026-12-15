import crypto from 'crypto';
import { NextResponse } from 'next/server';
import {
  assertCsrfSafe,
  getAuthUser,
  getDb,
  recordAudit,
  saveDb,
} from '@/lib/mockDb';

export async function POST(request: Request) {
  if (!assertCsrfSafe(request)) {
    return NextResponse.json({ message: 'Permintaan lintas origin ditolak' }, { status: 403 });
  }

  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    registrationId?: string;
    method?: 'VIRTUAL_ACCOUNT' | 'QRIS';
    vaBank?: string;
    confirmPaymentId?: string;
  } | null;

  const db = getDb();

  // Confirm a pending VA/QRIS payment (settlement simulation for sandbox / preview)
  if (body?.confirmPaymentId) {
    const payment = db.payments.find((p) => p.id === body.confirmPaymentId);
    if (!payment) {
      return NextResponse.json({ message: 'Tagihan pembayaran tidak ditemukan' }, { status: 404 });
    }
    if (payment.userId !== user.id && user.role !== 'KEPALA_LAB' && user.role !== 'DEKANAT') {
      return NextResponse.json({ message: 'Akses pembayaran ditolak' }, { status: 403 });
    }
    const registration = db.registrations.find((r) => r.id === payment.registrationId);
    if (!registration) {
      return NextResponse.json({ message: 'Pendaftaran tidak ditemukan' }, { status: 404 });
    }
    const practicum = db.practicums.find((p) => p.id === registration.practicumId);
    const student = db.users.find((u) => u.id === registration.userId);

    payment.status = 'SUCCESS';
    payment.paidAt = new Date().toISOString();
    registration.status = 'ACTIVE';
    registration.paidAt = payment.paidAt;
    if (!registration.cardNumber) {
      const seq = String(
        db.registrations.filter((r) => r.practicumId === registration.practicumId && r.cardNumber).length + 1,
      ).padStart(3, '0');
      registration.cardNumber = `KP-${new Date().getFullYear()}-${practicum?.code || 'FT'}-${seq}`;
    }

    recordAudit(
      user,
      'PAYMENT_SETTLED',
      'Payment',
      payment.id,
      `Pembayaran ${payment.method} Rp ${payment.amount.toLocaleString('id-ID')} lunas untuk ${student?.nim || payment.userId}. Kartu ${registration.cardNumber} diterbitkan.`,
    );
    saveDb(db);
    return NextResponse.json({ payment, registration });
  }

  // Create a new VA BNI / QRIS payment invoice
  const registrationId = body?.registrationId?.trim();
  if (!registrationId) {
    return NextResponse.json({ message: 'registrationId wajib diisi' }, { status: 400 });
  }

  const registration = db.registrations.find((r) => r.id === registrationId);
  if (!registration) {
    return NextResponse.json({ message: 'Pendaftaran tidak ditemukan' }, { status: 404 });
  }
  if (registration.userId !== user.id && user.role !== 'KEPALA_LAB') {
    return NextResponse.json({ message: 'Akses ditolak' }, { status: 403 });
  }
  if (registration.status !== 'APPROVED') {
    return NextResponse.json(
      { message: 'Pembayaran hanya dapat dibuat setelah pendaftaran disetujui Kepala Lab' },
      { status: 400 },
    );
  }

  const existingPending = db.payments.find(
    (p) => p.registrationId === registrationId && p.status === 'PENDING',
  );
  if (existingPending) {
    return NextResponse.json(existingPending);
  }

  const practicum = db.practicums.find((p) => p.id === registration.practicumId);
  const method: 'VIRTUAL_ACCOUNT' | 'QRIS' = body?.method === 'QRIS' ? 'QRIS' : 'VIRTUAL_ACCOUNT';
  const vaBank = method === 'VIRTUAL_ACCOUNT' ? body?.vaBank || 'BNI' : undefined;
  const studentNim = user.nim || '2310511000';
  const vaNumber =
    method === 'VIRTUAL_ACCOUNT'
      ? `8808${studentNim.slice(-8).padStart(8, '0')}${String(Math.floor(1000 + Math.random() * 8999))}`
      : undefined;

  const payment = {
    id: `pay-${crypto.randomUUID().slice(0, 8)}`,
    registrationId,
    userId: registration.userId,
    amount: practicum?.fee || 150000,
    status: 'PENDING' as const,
    method,
    vaBank,
    vaNumber,
    midtransOrderId: `SIPRAM-${practicum?.code || 'PRK'}-${Date.now().toString().slice(-6)}`,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
  };

  db.payments.unshift(payment);
  recordAudit(
    user,
    'CREATE_PAYMENT',
    'Payment',
    payment.id,
    `Membuat tagihan ${method} ${vaBank || ''} (${payment.midtransOrderId})`,
  );
  saveDb(db);

  return NextResponse.json(payment, { status: 201 });
}
