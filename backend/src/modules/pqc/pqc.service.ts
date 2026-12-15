import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

const PQC_CONTEXT = Buffer.from('SIPRAM-FT-UNKRIS-PQC-CERT-V1', 'utf8');

@Injectable()
export class PqcService implements OnModuleInit {
  private mlDsa87Module: Awaited<typeof import('@noble/post-quantum/ml-dsa.js')>['ml_dsa87'] | null =
    null;
  private dsaPublicKey!: Uint8Array;
  private dsaSecretKey!: Uint8Array;
  private dsaFingerprint = '';

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit() {
    await this.ensureInitialized();
  }

  private async ensureInitialized() {
    if (this.mlDsa87Module && this.dsaPublicKey) return;

    const { ml_dsa87 } = await import('@noble/post-quantum/ml-dsa.js');
    this.mlDsa87Module = ml_dsa87;

    const seedLen = ml_dsa87.lengths.seed ?? 32;
    const envSeed = this.configService.get<string>('PQC_SIGNING_SEED')?.trim();
    const seed = envSeed
      ? new Uint8Array(
          crypto.hkdfSync(
            'sha512',
            Buffer.from(envSeed, 'utf8'),
            Buffer.from('sipram-unkris-pqc-salt-v1', 'utf8'),
            Buffer.from('ml-dsa-87-issuer', 'utf8'),
            seedLen,
          ),
        )
      : new Uint8Array(crypto.randomBytes(seedLen));

    const keys = ml_dsa87.keygen(seed);
    this.dsaPublicKey = keys.publicKey;
    this.dsaSecretKey = keys.secretKey;
    this.dsaFingerprint = crypto
      .createHash('sha3-256')
      .update(keys.publicKey)
      .digest('hex')
      .slice(0, 32);
  }

  sha3Hex(input: Buffer | Uint8Array | string): string {
    return crypto.createHash('sha3-256').update(input).digest('hex');
  }

  async signPayload(canonicalPayload: string) {
    await this.ensureInitialized();
    const digestHex = this.sha3Hex(canonicalPayload);
    const digestBytes = new Uint8Array(Buffer.from(digestHex, 'hex'));
    const sigBytes = this.mlDsa87Module!.sign(digestBytes, this.dsaSecretKey, {
      context: PQC_CONTEXT,
    });
    return {
      algorithm: 'ML-DSA-87 (FIPS 204)',
      digestSha3Hex: digestHex,
      signature: Buffer.from(sigBytes).toString('base64url'),
      publicKeyFingerprint: this.dsaFingerprint,
    };
  }

  async verifyPayload(canonicalPayload: string, signatureBase64Url: string) {
    await this.ensureInitialized();
    const digestHex = this.sha3Hex(canonicalPayload);
    try {
      const digestBytes = new Uint8Array(Buffer.from(digestHex, 'hex'));
      const sigBytes = new Uint8Array(Buffer.from(signatureBase64Url, 'base64url'));
      const valid = this.mlDsa87Module!.verify(sigBytes, digestBytes, this.dsaPublicKey, {
        context: PQC_CONTEXT,
      });
      return {
        valid,
        digestSha3Hex: digestHex,
        publicKeyFingerprint: this.dsaFingerprint,
      };
    } catch {
      return {
        valid: false,
        digestSha3Hex: digestHex,
        publicKeyFingerprint: this.dsaFingerprint,
      };
    }
  }
}
