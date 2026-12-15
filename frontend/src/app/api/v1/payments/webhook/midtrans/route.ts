import { NextResponse } from 'next/server';
import { getDb, recordAudit, saveDb, settlePaymentRecord } from '@/lib/mockDb';
import {
  mapMidtransStatus,
  verifyMidtransWebhookSignature,
} from '@/lib/midtrans';

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      order_id?: string;
      status_code?: string;
      gross_amount?: string;
      signature_key?: string;
      transaction_status?: string;
      fraud_status?: string;
      payment_type?: string;
      transaction_id?: string;
    } | null;

    if (!body?.order_id || !body?.status_code || !body?.gross_amount || !body?.signature_key) {
      return NextResponse.json({ message: 'Payload webhook Midtrans tidak lengkap' }, { status: 400 });
    }

    const validSignature = verifyMidtransWebhookSignature({
      order_id: body.order_id,
      status_code: body.status_code,
      gross_amount: body.gross_amount,
      signature_key: body.signature_key,
    });

    if (!validSignature) {
      return NextResponse.json({ message: 'Signature webhook Midtrans tidak valid' }, { status: 401 });
    }

    const db = getDb();
    const payment = db.payments.find((p) => p.midtransOrderId === body.order_id);
    if (!payment) {
      return NextResponse.json({ status: 'ignored', message: 'Order ID tidak ditemukan' }, { status: 200 });
    }

    if (payment.status === 'SUCCESS') {
      return NextResponse.json({ status: 'already_processed' }, { status: 200 });
    }

    const nextStatus = mapMidtransStatus(body.transaction_status, body.fraud_status);
    if (body.transaction_id) {
      payment.midtransTransactionId = body.transaction_id;
    }

    if (nextStatus === 'SUCCESS') {
      settlePaymentRecord(payment.id);
      return NextResponse.json({ status: 'processed', paymentStatus: 'SUCCESS' });
    }

    payment.status = nextStatus;
    const owner = db.users.find((u) => u.id === payment.userId);
    if (owner) {
      recordAudit(
        owner,
        'MIDTRANS_WEBHOOK_UPDATE',
        'Payment',
        payment.id,
        `Webhook Midtrans ${body.order_id}: ${body.transaction_status} -> ${nextStatus}`,
      );
    }
    saveDb(db);

    return NextResponse.json({ status: 'processed', paymentStatus: nextStatus });
  } catch {
    return NextResponse.json({ message: 'Gagal memproses webhook Midtrans' }, { status: 500 });
  }
}
