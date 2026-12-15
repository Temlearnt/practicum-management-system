import { NextResponse } from 'next/server';
import { getPqcPublicBundle, openWithMlKem1024, sealWithMlKem1024 } from '@/lib/pqc';

export async function GET() {
  return NextResponse.json(getPqcPublicBundle());
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { payload?: string } | null;
  const sample = body?.payload || JSON.stringify({ check: 'SIPRAM-ML-KEM-1024', ts: new Date().toISOString() });
  const sealed = sealWithMlKem1024(sample);
  const opened = openWithMlKem1024(sealed);
  return NextResponse.json({
    bundle: getPqcPublicBundle(),
    kemRoundTripVerified: opened === sample,
    sealedEnvelopePreview: {
      algorithm: sealed.algorithm,
      kemFingerprint: sealed.kemFingerprint,
      cipherTextBytes: Buffer.from(sealed.cipherText, 'base64url').length,
    },
  });
}
