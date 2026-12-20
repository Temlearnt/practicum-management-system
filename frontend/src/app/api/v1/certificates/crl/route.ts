import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mockDb';
import { getPqcPublicBundle } from '@/lib/pqc';

// Public Certificate Revocation List (CRL) & Issuer DID / Key Metadata
export async function GET() {
  const db = getDb();
  const pqc = getPqcPublicBundle();
  const revokedCertificates = db.certificates
    .filter((c) => c.status === 'REVOKED')
    .map((c) => ({
      id: c.id,
      tokenId: c.tokenId,
      status: c.status,
      revokeReason: c.revokeReason || 'Dicabut oleh Dekanat',
      issuedAt: c.issuedAt,
      pqcKeyId: c.pqcKeyId || pqc.keyId,
    }));

  return NextResponse.json(
    {
      schema: 'SIPRAM-CRL-DID-1.0',
      issuerDid: pqc.issuerDid,
      issuerName: pqc.issuer,
      updatedAt: new Date().toISOString(),
      verificationMethods: [
        {
          id: pqc.keyId,
          type: 'ML-DSA-87-FIPS-204',
          fingerprint: pqc.dsaFingerprint,
          publicKeyBase64Url: pqc.dsaPublicKey,
          keySource: pqc.keySource,
        },
        {
          id: `${pqc.issuerDid}#ed25519-2026-v1`,
          type: 'Ed25519VerificationKey2020',
          fingerprint: pqc.ed25519Fingerprint,
          publicKeySpkiBase64Url: pqc.ed25519PublicKey,
          publicKeyPem: pqc.ed25519PublicKeyPem,
        },
      ],
      revokedCount: revokedCertificates.length,
      revokedCertificates,
    },
    {
      headers: {
        'Cache-Control': 'no-store',
      },
    },
  );
}
