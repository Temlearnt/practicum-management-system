import crypto from 'crypto';

/**
 * Computes a deterministic SHA-256 hex digest over a JSON-serializable backup payload.
 */
export function computeBackupChecksum(data: unknown): string {
  const canonical = JSON.stringify(data);
  return crypto.createHash('sha256').update(canonical, 'utf8').digest('hex');
}

export function verifyBackupChecksum(data: unknown, expectedHex: string): boolean {
  if (!expectedHex || typeof expectedHex !== 'string') return false;
  const actual = computeBackupChecksum(data);
  const a = Buffer.from(actual, 'hex');
  const b = Buffer.from(expectedHex.trim().toLowerCase(), 'hex');
  if (a.length === 0 || a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
