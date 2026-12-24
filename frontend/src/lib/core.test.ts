import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { computeBackupChecksum, verifyBackupChecksum } from './backupChecksum';
import { pdfEscape } from './pdfCertificate';
import {
  deriveRotatingToken,
  getCurrentWindowInfo,
  ROTATION_WINDOW_SECONDS,
  verifyRotatingToken,
} from './attendanceQr';

describe('backupChecksum', () => {
  it('verifies matching SHA-256 checksum deterministically', () => {
    const payload = { users: [{ id: 'u1', name: 'Budi' }], certificates: [] };
    const checksum = computeBackupChecksum(payload);
    assert.equal(checksum.length, 64);
    assert.equal(verifyBackupChecksum(payload, checksum), true);
  });

  it('rejects tampered payloads or invalid checksum strings', () => {
    const original = { grades: [{ id: 'g1', score: 85 }] };
    const checksum = computeBackupChecksum(original);
    const tampered = { grades: [{ id: 'g1', score: 99 }] };
    assert.equal(verifyBackupChecksum(tampered, checksum), false);
    assert.equal(verifyBackupChecksum(original, ''), false);
    assert.equal(verifyBackupChecksum(original, 'not-hex'), false);
  });
});

describe('pdfEscape (WinAnsiEncoding)', () => {
  it('preserves Latin-1 accented characters as WinAnsi octal escapes', () => {
    assert.equal(pdfEscape('José Müller'), 'Jos\\351 M\\374ller');
    assert.equal(pdfEscape('Nadia Peña'), 'Nadia Pe\\361a');
  });

  it('escapes PDF string delimiters and normalizes smart punctuation', () => {
    assert.equal(pdfEscape('A (B) \\ C'), 'A \\(B\\) \\\\ C');
    assert.equal(pdfEscape('2025–2026 · “SIPRAM”'), '2025-2026 \\267 "SIPRAM"');
  });
});

describe('attendanceQr (30s rotating HMAC tokens)', () => {
  const secret = 'test-rotating-secret-123';
  const baseMs = 1_760_000_000_000;

  it('accepts current window and immediately preceding window', () => {
    const { windowIndex } = getCurrentWindowInfo(baseMs);
    const current = deriveRotatingToken('IF201', 1, secret, windowIndex);
    const previous = deriveRotatingToken('IF201', 1, secret, windowIndex - 1);
    assert.equal(verifyRotatingToken(current, 'IF201', 1, secret, baseMs), true);
    assert.equal(verifyRotatingToken(previous, 'IF201', 1, secret, baseMs), true);
  });

  it('rejects expired tokens and wrong session codes', () => {
    const { windowIndex } = getCurrentWindowInfo(baseMs);
    const expired = deriveRotatingToken('IF201', 1, secret, windowIndex - 2);
    const future = deriveRotatingToken('IF201', 1, secret, windowIndex + 1);
    const current = deriveRotatingToken('IF201', 1, secret, windowIndex);

    assert.equal(verifyRotatingToken(expired, 'IF201', 1, secret, baseMs), false);
    assert.equal(verifyRotatingToken(future, 'IF201', 1, secret, baseMs), false);
    assert.equal(verifyRotatingToken(current, 'IF201', 2, secret, baseMs), false);
    assert.equal(
      verifyRotatingToken(current, 'IF201', 1, secret, baseMs + ROTATION_WINDOW_SECONDS * 3000),
      false,
    );
  });
});
