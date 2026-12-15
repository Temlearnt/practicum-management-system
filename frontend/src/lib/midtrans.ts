import crypto from 'crypto';

function isPlaceholderKey(value: string): boolean {
  const lower = value.toLowerCase();
  return (
    !lower ||
    lower.includes('your-key') ||
    lower.includes('placeholder') ||
    lower.includes('changeme') ||
    lower.includes('xxxx')
  );
}

function getMidtransServerKey(): string {
  const raw = (process.env.MIDTRANS_SERVER_KEY || '').trim();
  return isPlaceholderKey(raw) ? '' : raw;
}

function getMidtransClientKey(): string {
  const raw = (
    process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY ||
    process.env.MIDTRANS_CLIENT_KEY ||
    ''
  ).trim();
  return isPlaceholderKey(raw) ? '' : raw;
}

export function isMidtransProduction(): boolean {
  return process.env.MIDTRANS_IS_PRODUCTION === 'true';
}

export function isMidtransConfigured(): boolean {
  return getMidtransServerKey().length > 0;
}

export function getMidtransPublicConfig() {
  const prod = isMidtransProduction();
  return {
    configured: isMidtransConfigured(),
    isProduction: prod,
    clientKey: getMidtransClientKey(),
    snapScriptUrl: prod
      ? 'https://app.midtrans.com/snap/snap.js'
      : 'https://app.sandbox.midtrans.com/snap/snap.js',
  };
}

function getSnapBaseUrl(): string {
  return isMidtransProduction()
    ? 'https://app.midtrans.com/snap/v1'
    : 'https://app.sandbox.midtrans.com/snap/v1';
}

function getCoreApiBaseUrl(): string {
  return isMidtransProduction()
    ? 'https://api.midtrans.com/v2'
    : 'https://api.sandbox.midtrans.com/v2';
}

function getBasicAuthHeader(): string {
  const key = getMidtransServerKey();
  return `Basic ${Buffer.from(`${key}:`, 'utf8').toString('base64')}`;
}

export function verifyMidtransWebhookSignature(params: {
  order_id?: string;
  status_code?: string;
  gross_amount?: string;
  signature_key?: string;
}): boolean {
  const serverKey = getMidtransServerKey();
  if (!serverKey) return false;
  const { order_id, status_code, gross_amount, signature_key } = params;
  if (!order_id || !status_code || !gross_amount || !signature_key) return false;

  const expected = crypto
    .createHash('sha512')
    .update(`${order_id}${status_code}${gross_amount}${serverKey}`)
    .digest('hex');

  try {
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(signature_key.trim().toLowerCase(), 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function mapMidtransStatus(
  transactionStatus?: string,
  fraudStatus?: string,
): 'PENDING' | 'SUCCESS' | 'FAILED' | 'EXPIRED' | 'REFUNDED' {
  if (transactionStatus === 'capture' || transactionStatus === 'settlement') {
    if (!fraudStatus || fraudStatus === 'accept') return 'SUCCESS';
    return 'PENDING';
  }
  if (transactionStatus === 'refund' || transactionStatus === 'partial_refund') {
    return 'REFUNDED';
  }
  if (transactionStatus === 'expire') return 'EXPIRED';
  if (transactionStatus === 'deny' || transactionStatus === 'cancel' || transactionStatus === 'failure') {
    return 'FAILED';
  }
  return 'PENDING';
}

export async function createMidtransSnapTransaction(input: {
  orderId: string;
  amount: number;
  practicumId: string;
  practicumName: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
}): Promise<{ token: string; redirectUrl: string }> {
  const response = await fetch(`${getSnapBaseUrl()}/transactions`, {
    method: 'POST',
    headers: {
      Authorization: getBasicAuthHeader(),
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      transaction_details: {
        order_id: input.orderId,
        gross_amount: Math.round(input.amount),
      },
      item_details: [
        {
          id: input.practicumId,
          price: Math.round(input.amount),
          quantity: 1,
          name: `Praktikum ${input.practicumName}`.slice(0, 50),
        },
      ],
      customer_details: {
        first_name: input.customerName.slice(0, 40),
        email: input.customerEmail,
        ...(input.customerPhone ? { phone: input.customerPhone } : {}),
      },
      enabled_payments: ['bni_va', 'bca_va', 'bri_va', 'permata_va', 'other_qris', 'gopay'],
    }),
  });

  const data = (await response.json().catch(() => null)) as {
    token?: string;
    redirect_url?: string;
    error_messages?: string[];
  } | null;

  if (!response.ok || !data?.token || !data?.redirect_url) {
    throw new Error(
      data?.error_messages?.join(', ') || `Midtrans Snap gagal (${response.status})`,
    );
  }

  return { token: data.token, redirectUrl: data.redirect_url };
}

export async function chargeMidtransCoreApi(input: {
  orderId: string;
  amount: number;
  method: 'VIRTUAL_ACCOUNT' | 'QRIS';
  bank?: string;
  practicumId: string;
  practicumName: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
}): Promise<{
  transactionId?: string;
  vaBank?: string;
  vaNumber?: string;
  qrisUrl?: string;
  qrisString?: string;
}> {
  const bank = (input.bank || 'bni').toLowerCase();
  const payload =
    input.method === 'VIRTUAL_ACCOUNT'
      ? {
          payment_type: 'bank_transfer',
          transaction_details: {
            order_id: input.orderId,
            gross_amount: Math.round(input.amount),
          },
          bank_transfer: { bank },
          customer_details: {
            first_name: input.customerName.slice(0, 40),
            email: input.customerEmail,
            ...(input.customerPhone ? { phone: input.customerPhone } : {}),
          },
          item_details: [
            {
              id: input.practicumId,
              price: Math.round(input.amount),
              quantity: 1,
              name: `Praktikum ${input.practicumName}`.slice(0, 50),
            },
          ],
        }
      : {
          payment_type: 'qris',
          transaction_details: {
            order_id: input.orderId,
            gross_amount: Math.round(input.amount),
          },
          customer_details: {
            first_name: input.customerName.slice(0, 40),
            email: input.customerEmail,
          },
          item_details: [
            {
              id: input.practicumId,
              price: Math.round(input.amount),
              quantity: 1,
              name: `Praktikum ${input.practicumName}`.slice(0, 50),
            },
          ],
        };

  const response = await fetch(`${getCoreApiBaseUrl()}/charge`, {
    method: 'POST',
    headers: {
      Authorization: getBasicAuthHeader(),
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => null)) as {
    status_code?: string;
    status_message?: string;
    transaction_id?: string;
    va_numbers?: Array<{ bank?: string; va_number?: string }>;
    permata_va_number?: string;
    qr_string?: string;
    actions?: Array<{ name?: string; url?: string }>;
  } | null;

  if (!response.ok || (data?.status_code && !['200', '201'].includes(data.status_code))) {
    throw new Error(data?.status_message || `Midtrans Core API gagal (${response.status})`);
  }

  const va = data?.va_numbers?.[0];
  const qrisUrl = data?.actions?.find((a) => a.name === 'generate-qr-code')?.url;

  return {
    transactionId: data?.transaction_id,
    vaBank: va?.bank?.toUpperCase() || (input.method === 'VIRTUAL_ACCOUNT' ? bank.toUpperCase() : undefined),
    vaNumber: va?.va_number || data?.permata_va_number,
    qrisUrl,
    qrisString: data?.qr_string,
  };
}

export async function getMidtransTransactionStatus(orderId: string): Promise<{
  transactionStatus?: string;
  fraudStatus?: string;
  paymentType?: string;
  statusCode?: string;
}> {
  const response = await fetch(
    `${getCoreApiBaseUrl()}/${encodeURIComponent(orderId)}/status`,
    {
      method: 'GET',
      headers: {
        Authorization: getBasicAuthHeader(),
        Accept: 'application/json',
      },
      cache: 'no-store',
    },
  );

  const data = (await response.json().catch(() => null)) as {
    status_code?: string;
    status_message?: string;
    transaction_status?: string;
    fraud_status?: string;
    payment_type?: string;
  } | null;

  if (!response.ok) {
    throw new Error(data?.status_message || `Status Midtrans tidak tersedia (${response.status})`);
  }

  return {
    transactionStatus: data?.transaction_status,
    fraudStatus: data?.fraud_status,
    paymentType: data?.payment_type,
    statusCode: data?.status_code,
  };
}

export async function refundMidtransTransaction(
  orderId: string,
  amount: number,
  reason: string,
): Promise<{ statusMessage?: string; refundKey?: string }> {
  const response = await fetch(
    `${getCoreApiBaseUrl()}/${encodeURIComponent(orderId)}/refund`,
    {
      method: 'POST',
      headers: {
        Authorization: getBasicAuthHeader(),
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        refund_key: `refund-${orderId}-${Date.now()}`,
        amount: Math.round(amount),
        reason: reason.slice(0, 120),
      }),
    },
  );

  const data = (await response.json().catch(() => null)) as {
    status_code?: string;
    status_message?: string;
    refund_key?: string;
  } | null;

  if (!response.ok || (data?.status_code && data.status_code !== '200')) {
    throw new Error(data?.status_message || `Refund Midtrans gagal (${response.status})`);
  }

  return {
    statusMessage: data?.status_message,
    refundKey: data?.refund_key,
  };
}
