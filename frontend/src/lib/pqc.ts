import crypto from 'crypto';
import { ml_dsa87 } from '@noble/post-quantum/ml-dsa.js';
import { ml_kem1024 } from '@noble/post-quantum/ml-kem.js';

const PQC_CONTEXT = Buffer.from('SIPRAM-FT-UNKRIS-PQC-CERT-V1', 'utf8');
const ISSUER_KEY_ID = process.env.PQC_KEY_ID?.trim() || 'did:web:sipram.ft-unkris.ac.id#key-2026-v1';

interface PqcRuntimeKeys {
  keyId: string;
  dsaPublicKey: Uint8Array;
  dsaSecretKey: Uint8Array;
  dsaFingerprint: string;
  kemPublicKey: Uint8Array;
  kemSecretKey: Uint8Array;
  kemFingerprint: string;
  edPublicKeyPem: string;
  edPrivateKey: crypto.KeyObject;
  edPublicKey: crypto.KeyObject;
  edPublicKeyDerBase64Url: string;
  edFingerprint: string;
  source: 'env' | 'ephemeral-runtime';
}

const globalForPqc = globalThis as unknown as { __sipramPqcKeys?: PqcRuntimeKeys };

function deriveSeed(envValue: string | undefined, targetLength: number, infoLabel: string): {
  seed: Uint8Array;
  fromEnv: boolean;
} {
  if (envValue && envValue.trim().length > 0) {
    const ikm = Buffer.from(envValue.trim(), 'utf8');
    const derived = crypto.hkdfSync(
      'sha512',
      ikm,
      Buffer.from('sipram-unkris-pqc-salt-v1', 'utf8'),
      Buffer.from(infoLabel, 'utf8'),
      targetLength,
    );
    return { seed: new Uint8Array(derived), fromEnv: true };
  }
  return { seed: new Uint8Array(crypto.randomBytes(targetLength)), fromEnv: false };
}

function buildEd25519KeyPair(seed32: Uint8Array): {
  privateKey: crypto.KeyObject;
  publicKey: crypto.KeyObject;
  publicKeyPem: string;
  publicKeyDerBase64Url: string;
  fingerprint: string;
} {
  // Wrap raw 32-byte seed into PKCS#8 DER for Ed25519
  const pkcs8Prefix = Buffer.from('302e020100300506032b657004220420', 'hex');
  const pkcs8Der = Buffer.concat([pkcs8Prefix, Buffer.from(seed32)]);
  const privateKey = crypto.createPrivateKey({ key: pkcs8Der, format: 'der', type: 'pkcs8' });
  const publicKey = crypto.createPublicKey(privateKey);
  const publicKeyDer = publicKey.export({ format: 'der', type: 'spki' });
  const publicKeyPem = publicKey.export({ format: 'pem', type: 'spki' }).toString();
  const fingerprint = crypto.createHash('sha3-256').update(publicKeyDer).digest('hex').slice(0, 32);
  return {
    privateKey,
    publicKey,
    publicKeyPem,
    publicKeyDerBase64Url: publicKeyDer.toString('base64url'),
    fingerprint,
  };
}

function getRuntimeKeys(): PqcRuntimeKeys {
  if (globalForPqc.__sipramPqcKeys && globalForPqc.__sipramPqcKeys.edPublicKey) {
    return globalForPqc.__sipramPqcKeys;
  }

  const dsaSeedLen = ml_dsa87.lengths.seed ?? 32;
  const kemSeedLen = ml_kem1024.lengths.seed ?? 64;

  const dsaSeed = deriveSeed(process.env.PQC_SIGNING_SEED, dsaSeedLen, 'ml-dsa-87-issuer');
  const kemSeed = deriveSeed(
    process.env.PQC_KEM_SEED || process.env.PQC_SIGNING_SEED,
    kemSeedLen,
    'ml-kem-1024-transport',
  );
  const edSeed = deriveSeed(process.env.PQC_SIGNING_SEED, 32, 'ed25519-hybrid-issuer');

  const dsaKeys = ml_dsa87.keygen(dsaSeed.seed);
  const kemKeys = ml_kem1024.keygen(kemSeed.seed);
  const edKeys = buildEd25519KeyPair(edSeed.seed);

  const dsaFingerprint = crypto
    .createHash('sha3-256')
    .update(dsaKeys.publicKey)
    .digest('hex')
    .slice(0, 32);
  const kemFingerprint = crypto
    .createHash('sha3-256')
    .update(kemKeys.publicKey)
    .digest('hex')
    .slice(0, 32);

  globalForPqc.__sipramPqcKeys = {
    keyId: ISSUER_KEY_ID,
    dsaPublicKey: dsaKeys.publicKey,
    dsaSecretKey: dsaKeys.secretKey,
    dsaFingerprint,
    kemPublicKey: kemKeys.publicKey,
    kemSecretKey: kemKeys.secretKey,
    kemFingerprint,
    edPublicKeyPem: edKeys.publicKeyPem,
    edPrivateKey: edKeys.privateKey,
    edPublicKey: edKeys.publicKey,
    edPublicKeyDerBase64Url: edKeys.publicKeyDerBase64Url,
    edFingerprint: edKeys.fingerprint,
    source: dsaSeed.fromEnv ? 'env' : 'ephemeral-runtime',
  };

  return globalForPqc.__sipramPqcKeys;
}

export function sha3Hex(input: Buffer | Uint8Array | string): string {
  return crypto.createHash('sha3-256').update(input).digest('hex');
}

export function getPqcPublicBundle() {
  const keys = getRuntimeKeys();
  return {
    issuer: 'Fakultas Teknik Universitas Krisnadwipayana (SIPRAM)',
    issuerDid: 'did:web:sipram.ft-unkris.ac.id',
    keyId: keys.keyId,
    signatureAlgorithm: 'ML-DSA-87 (NIST FIPS 204)',
    hybridAlgorithm: 'Hybrid Ed25519 + ML-DSA-87 (FIPS 204)',
    kemAlgorithm: 'ML-KEM-1024 (NIST FIPS 203)',
    hashAlgorithm: 'SHA3-256',
    securityLevelBits: 256,
    dsaPublicKey: Buffer.from(keys.dsaPublicKey).toString('base64url'),
    dsaFingerprint: keys.dsaFingerprint,
    ed25519PublicKey: keys.edPublicKeyDerBase64Url,
    ed25519PublicKeyPem: keys.edPublicKeyPem,
    ed25519Fingerprint: keys.edFingerprint,
    kemPublicKey: Buffer.from(keys.kemPublicKey).toString('base64url'),
    kemFingerprint: keys.kemFingerprint,
    keySource: keys.source,
  };
}

export interface CanonicalCertificateInput {
  id: string;
  tokenId: string;
  practicumCode: string;
  practicumName: string;
  studentName: string;
  nim: string;
  finalScore: number;
  letterGrade: string;
  issuedAt: string;
  status: string;
  documentSha3Hash?: string;
  sbtContractAddress?: string;
  sbtChainId?: number;
}

export function buildCanonicalCertificatePayload(input: CanonicalCertificateInput): string {
  const normalized = {
    schema: 'SIPRAM-VC-PQC-1.0',
    issuer: 'FT-UNKRIS',
    id: input.id,
    tokenId: input.tokenId,
    practicumCode: input.practicumCode,
    practicumName: input.practicumName,
    studentName: input.studentName,
    nim: input.nim,
    finalScore: Number(input.finalScore.toFixed(2)),
    letterGrade: input.letterGrade,
    issuedAt: input.issuedAt,
    status: input.status,
    documentSha3Hash: input.documentSha3Hash || '',
    sbtContractAddress: input.sbtContractAddress || '',
    sbtChainId: input.sbtChainId || 80002,
  };
  return JSON.stringify(normalized);
}

export function signCertificatePqc(canonicalPayload: string): {
  algorithm: string;
  keyId: string;
  digestSha3Hex: string;
  signature: string;
  publicKeyFingerprint: string;
  ed25519Signature: string;
  ed25519Fingerprint: string;
} {
  const keys = getRuntimeKeys();
  const digestHex = sha3Hex(canonicalPayload);
  const digestBytes = new Uint8Array(Buffer.from(digestHex, 'hex'));
  const signatureBytes = ml_dsa87.sign(digestBytes, keys.dsaSecretKey, {
    context: PQC_CONTEXT,
  });
  const edSignature = crypto.sign(null, Buffer.from(digestBytes), keys.edPrivateKey);

  return {
    algorithm: 'ML-DSA-87 (FIPS 204)',
    keyId: keys.keyId,
    digestSha3Hex: digestHex,
    signature: Buffer.from(signatureBytes).toString('base64url'),
    publicKeyFingerprint: keys.dsaFingerprint,
    ed25519Signature: edSignature.toString('base64url'),
    ed25519Fingerprint: keys.edFingerprint,
  };
}

export function signClassicalEd25519(digestHex: string): string {
  const keys = getRuntimeKeys();
  const digestBytes = Buffer.from(digestHex, 'hex');
  return crypto.sign(null, digestBytes, keys.edPrivateKey).toString('base64url');
}

export function verifyClassicalEd25519(
  digestHex: string,
  edSignatureBase64Url: string,
  edPublicKeyDerBase64Url?: string,
): boolean {
  try {
    const keys = getRuntimeKeys();
    const pubKey = edPublicKeyDerBase64Url
      ? crypto.createPublicKey({
          key: Buffer.from(edPublicKeyDerBase64Url, 'base64url'),
          format: 'der',
          type: 'spki',
        })
      : keys.edPublicKey;
    return crypto.verify(
      null,
      Buffer.from(digestHex, 'hex'),
      pubKey,
      Buffer.from(edSignatureBase64Url, 'base64url'),
    );
  } catch {
    return false;
  }
}

export function verifyCertificatePqc(
  canonicalPayload: string,
  signatureBase64Url: string,
  publicKeyBase64Url?: string,
): { valid: boolean; digestSha3Hex: string; fingerprint: string; keyId: string } {
  const keys = getRuntimeKeys();
  const digestHex = sha3Hex(canonicalPayload);
  try {
    const digestBytes = new Uint8Array(Buffer.from(digestHex, 'hex'));
    const sigBytes = new Uint8Array(Buffer.from(signatureBase64Url, 'base64url'));
    const pubBytes = publicKeyBase64Url
      ? new Uint8Array(Buffer.from(publicKeyBase64Url, 'base64url'))
      : keys.dsaPublicKey;

    const valid = ml_dsa87.verify(sigBytes, digestBytes, pubBytes, {
      context: PQC_CONTEXT,
    });

    const fingerprint = crypto
      .createHash('sha3-256')
      .update(pubBytes)
      .digest('hex')
      .slice(0, 32);

    return { valid, digestSha3Hex: digestHex, fingerprint, keyId: keys.keyId };
  } catch {
    return {
      valid: false,
      digestSha3Hex: digestHex,
      fingerprint: keys.dsaFingerprint,
      keyId: keys.keyId,
    };
  }
}

export interface KemSealedEnvelope {
  algorithm: 'ML-KEM-1024+AES-256-GCM';
  cipherText: string;
  iv: string;
  authTag: string;
  encryptedData: string;
  kemFingerprint: string;
}

export function sealWithMlKem1024(plaintext: string): KemSealedEnvelope {
  const keys = getRuntimeKeys();
  const { cipherText, sharedSecret } = ml_kem1024.encapsulate(keys.kemPublicKey);
  const aesKey = Buffer.from(
    crypto.hkdfSync(
      'sha256',
      Buffer.from(sharedSecret),
      Buffer.from('sipram-kem-aes', 'utf8'),
      Buffer.from('credential-envelope', 'utf8'),
      32,
    ),
  );
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', aesKey, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    algorithm: 'ML-KEM-1024+AES-256-GCM',
    cipherText: Buffer.from(cipherText).toString('base64url'),
    iv: iv.toString('base64url'),
    authTag: authTag.toString('base64url'),
    encryptedData: encrypted.toString('base64url'),
    kemFingerprint: keys.kemFingerprint,
  };
}

export function openWithMlKem1024(envelope: KemSealedEnvelope): string | null {
  try {
    const keys = getRuntimeKeys();
    const cipherText = new Uint8Array(Buffer.from(envelope.cipherText, 'base64url'));
    const sharedSecret = ml_kem1024.decapsulate(cipherText, keys.kemSecretKey);
    const aesKey = Buffer.from(
      crypto.hkdfSync(
        'sha256',
        Buffer.from(sharedSecret),
        Buffer.from('sipram-kem-aes', 'utf8'),
        Buffer.from('credential-envelope', 'utf8'),
        32,
      ),
    );
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      aesKey,
      Buffer.from(envelope.iv, 'base64url'),
    );
    decipher.setAuthTag(Buffer.from(envelope.authTag, 'base64url'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(envelope.encryptedData, 'base64url')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  } catch {
    return null;
  }
}
