import crypto from 'crypto';
import QRCode from 'qrcode';
import { NextResponse } from 'next/server';
import {
  assertCsrfSafe,
  getAuthUser,
  getDb,
  MockPayment,
  notifyUser,
  recordAudit,
  saveDb,
  settlePaymentRecord,
} from '@/lib/mockDb';
import {
  chargeMidtransCoreApi,
  createMidtransSnapTransaction,
  getMidtransPublicConfig,
  getMidtransTransactionStatus,
  isMidtransConfigured,
  mapMidtransStatus,
  refundMidtransTransaction,
} from '@/lib/midtrans';

export async function GET(request: Request) {
  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const db = getDb();
  const now = Date.now();
  let updated = false;
  for (const p of db.payments) {
    if (p.status === 'PENDING' && p.expiresAt && new Date(p.expiresAt).getTime() < now) {
      p.status = 'EXPIRED';
      updated = true;
    }
  }
  if (updated) saveDb(db);

  const payments = db.payments
    .filter((p) => (user.role === 'MAHASISWA' ? p.userId === user.id : true))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return NextResponse.json({
    midtrans: getMidtransPublicConfig(),
    payments,
  });
}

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
    method?: 'MIDTRANS_SNAP' | 'VIRTUAL_ACCOUNT' | 'QRIS';
    vaBank?: string;
    confirmPaymentId?: string;
    syncOrderId?: string;
    refundPaymentId?: string;
    refundReason?: string;
  } | null;

  const db = getDb();

  // 0. Refund settled payment (KEPALA_LAB / DEKANAT)
  if (body?.refundPaymentId) {
    if (user.role !== 'KEPALA_LAB' && user.role !== 'DEKANAT') {
      return NextResponse.json(
        { message: 'Hanya Kepala Lab atau Dekanat yang dapat memproses refund' },
        { status: 403 },
      );
    }
    const payment = db.payments.find((p) => p.id === body.refundPaymentId);
    if (!payment) {
      return NextResponse.json({ message: 'Transaksi pembayaran tidak ditemukan' }, { status: 404 });
    }
    if (payment.status !== 'SUCCESS') {
      return NextResponse.json(
        { message: 'Hanya pembayaran berstatus lunas yang dapat di-refund' },
        { status: 400 },
      );
    }
    const reason = body.refundReason?.trim() || 'Pembatalan atau pengembalian biaya praktikum';
    let liveRefund = false;
    if (payment.provider === 'MIDTRANS' && isMidtransConfigured()) {
      try {
        await refundMidtransTransaction(payment.midtransOrderId, payment.amount, reason);
        liveRefund = true;
      } catch (err) {
        return NextResponse.json(
          {
            message:
              err instanceof Error
                ? err.message
                : 'Gagal mengajukan refund ke Midtrans API',
          },
          { status: 502 },
        );
      }
    }

    payment.status = 'REFUNDED';
    payment.refundReason = reason;
    payment.refundedAt = new Date().toISOString();

    const registration = db.registrations.find((r) => r.id === payment.registrationId);
    if (registration && registration.status !== 'COMPLETED') {
      registration.status = 'REFUNDED';
    }

    notifyUser(
      payment.userId,
      'Refund Pembayaran Diproses',
      `Pengembalian dana Rp ${payment.amount.toLocaleString('id-ID')} (${payment.midtransOrderId}) telah diproses. Alasan: ${reason}`,
      'PAYMENT',
      '/cek-status',
    );
    recordAudit(
      user,
      'REFUND_MIDTRANS_PAYMENT',
      'Payment',
      payment.id,
      `Refund ${payment.midtransOrderId} Rp ${payment.amount.toLocaleString('id-ID')} (${liveRefund ? 'Midtrans Live' : 'Sandbox'}) — ${reason}`,
    );
    saveDb(db);

    return NextResponse.json({ payment, registration, liveRefund });
  }

  // 1. Sync live transaction status from Midtrans API
  if (body?.syncOrderId) {
    const payment = db.payments.find((p) => p.midtransOrderId === body.syncOrderId);
    if (!payment) {
      return NextResponse.json({ message: 'Order Midtrans tidak ditemukan' }, { status: 404 });
    }
    if (payment.userId !== user.id && user.role !== 'KEPALA_LAB' && user.role !== 'DEKANAT') {
      return NextResponse.json({ message: 'Akses pembayaran ditolak' }, { status: 403 });
    }
    if (!isMidtransConfigured()) {
      return NextResponse.json(
        { message: 'MIDTRANS_SERVER_KEY belum dikonfigurasi pada server' },
        { status: 400 },
      );
    }

    const mtStatus = await getMidtransTransactionStatus(payment.midtransOrderId);
    const mapped = mapMidtransStatus(mtStatus.transactionStatus, mtStatus.fraudStatus);
    if (mapped === 'SUCCESS') {
      const settled = settlePaymentRecord(payment.id, user);
      return NextResponse.json({
        syncedStatus: mapped,
        transactionStatus: mtStatus.transactionStatus,
        payment: settled?.payment || payment,
        registration: settled?.registration,
      });
    }

    if (mapped === 'FAILED' || mapped === 'EXPIRED' || mapped === 'REFUNDED') {
      payment.status = mapped;
      saveDb(db);
    }

    return NextResponse.json({
      syncedStatus: mapped,
      transactionStatus: mtStatus.transactionStatus,
      payment,
    });
  }

  // 2. Sandbox Preview settlement (only allowed when running without live Midtrans payment provider)
  if (body?.confirmPaymentId) {
    const payment = db.payments.find((p) => p.id === body.confirmPaymentId);
    if (!payment) {
      return NextResponse.json({ message: 'Tagihan pembayaran tidak ditemukan' }, { status: 404 });
    }
    if (payment.userId !== user.id && user.role !== 'KEPALA_LAB' && user.role !== 'DEKANAT') {
      return NextResponse.json({ message: 'Akses pembayaran ditolak' }, { status: 403 });
    }
    if (payment.provider === 'MIDTRANS' && isMidtransConfigured()) {
      return NextResponse.json(
        {
          message:
            'Pembayaran Midtrans live harus diselesaikan melalui pop-up Snap/QRIS atau verifikasi status Midtrans.',
        },
        { status: 400 },
      );
    }
    const settled = settlePaymentRecord(payment.id, user);
    if (!settled) {
      return NextResponse.json({ message: 'Pendaftaran tidak ditemukan' }, { status: 404 });
    }
    return NextResponse.json(settled);
  }

  // 3. Create new Midtrans Snap / VA / QRIS invoice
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

  const practicum = db.practicums.find((p) => p.id === registration.practicumId);
  const student = db.users.find((u) => u.id === registration.userId) || user;

  const method: MockPayment['method'] =
    body?.method === 'MIDTRANS_SNAP' || body?.method === 'QRIS'
      ? body.method
      : 'VIRTUAL_ACCOUNT';
  const requestedBank = body?.vaBank || 'BNI';

  const nowMs = Date.now();
  for (const p of db.payments) {
    if (p.status === 'PENDING' && p.expiresAt && new Date(p.expiresAt).getTime() < nowMs) {
      p.status = 'EXPIRED';
    }
  }

  const existingPending = db.payments.find(
    (p) =>
      p.registrationId === registrationId &&
      p.status === 'PENDING' &&
      p.method === method,
  );
  if (existingPending) {
    return NextResponse.json({
      ...existingPending,
      midtrans: getMidtransPublicConfig(),
    });
  }

  const amount = practicum?.fee || 150000;
  const orderId = `SIPRAM-${practicum?.code || 'PRK'}-${Date.now().toString().slice(-6)}-${crypto
    .randomBytes(2)
    .toString('hex')
    .toUpperCase()}`;

  const payment: MockPayment = {
    id: `pay-${crypto.randomUUID().slice(0, 8)}`,
    registrationId,
    userId: registration.userId,
    amount,
    status: 'PENDING',
    method,
    provider: isMidtransConfigured() ? 'MIDTRANS' : 'SANDBOX_PREVIEW',
    vaBank: method === 'VIRTUAL_ACCOUNT' ? requestedBank : undefined,
    midtransOrderId: orderId,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
  };

  if (isMidtransConfigured()) {
    try {
      if (method === 'MIDTRANS_SNAP') {
        const snap = await createMidtransSnapTransaction({
          orderId,
          amount,
          practicumId: practicum?.id || registration.practicumId,
          practicumName: practicum?.name || 'Praktikum FT UNKRIS',
          customerName: student.name,
          customerEmail: student.email,
          customerPhone: student.phoneNumber,
        });
        payment.snapToken = snap.token;
        payment.snapRedirectUrl = snap.redirectUrl;
      } else {
        const core = await chargeMidtransCoreApi({
          orderId,
          amount,
          method,
          bank: requestedBank,
          practicumId: practicum?.id || registration.practicumId,
          practicumName: practicum?.name || 'Praktikum FT UNKRIS',
          customerName: student.name,
          customerEmail: student.email,
          customerPhone: student.phoneNumber,
        });
        payment.midtransTransactionId = core.transactionId;
        payment.vaBank = core.vaBank;
        payment.vaNumber = core.vaNumber;
        payment.qrisUrl = core.qrisUrl;
        payment.qrisString = core.qrisString;
      }
    } catch (err) {
      return NextResponse.json(
        {
          message:
            err instanceof Error
              ? err.message
              : 'Gagal membuat transaksi ke Midtrans API',
        },
        { status: 502 },
      );
    }
  } else {
    // Sandbox preview fallback when MIDTRANS_SERVER_KEY has not yet been provided
    if (method === 'VIRTUAL_ACCOUNT') {
      const studentNim = student.nim || '2310511000';
      payment.vaNumber = `8808${studentNim.slice(-8).padStart(8, '0')}${String(
        Math.floor(1000 + Math.random() * 8999),
      )}`;
    } else if (method === 'QRIS') {
      const qrisPayload = `00020101021226620014ID.CO.MIDTRANS.WWW01189360091430000000000215${orderId}53033605406${amount}5802ID5915LAB FT UNKRIS6007JAKARTA6304`;
      payment.qrisString = qrisPayload;
      payment.qrisUrl = await QRCode.toDataURL(qrisPayload, {
        width: 220,
        margin: 1,
        color: { dark: '#08243a', light: '#ffffff' },
      });
    } else {
      payment.snapToken = `sandbox-snap-${crypto.randomBytes(8).toString('hex')}`;
    }
  }

  db.payments.unshift(payment);
  recordAudit(
    user,
    'CREATE_MIDTRANS_PAYMENT',
    'Payment',
    payment.id,
    `Membuat tagihan ${payment.provider} ${method} (${orderId}) Rp ${amount.toLocaleString('id-ID')}`,
  );
  saveDb(db);

  return NextResponse.json(
    {
      ...payment,
      midtrans: getMidtransPublicConfig(),
    },
    { status: 201 },
  );
}
