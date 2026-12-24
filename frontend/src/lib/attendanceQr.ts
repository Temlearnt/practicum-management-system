import crypto from 'crypto';

// Time-rotating QR token helper for anti-screenshot / anti-proxy lab attendance.
// Generates deterministic HMAC codes that rotate every 30 seconds while accepting
// the current and previous window to allow natural camera focus delay.

export const ROTATION_WINDOW_SECONDS = 30;

export function deriveRotatingToken(
  practicumCode: string,
  sessionNumber: number,
  rotatingSecret: string,
  windowIndex: number,
): string {
  const sig = crypto
    .createHmac('sha256', rotatingSecret)
    .update(`${practicumCode}:S${sessionNumber}:${windowIndex}`)
    .digest('hex')
    .slice(0, 6)
    .toUpperCase();
  return `SIPRAM-${practicumCode}-S${sessionNumber}-${sig}`;
}

export function getCurrentWindowInfo(nowMs = Date.now()): {
  windowIndex: number;
  secondsRemaining: number;
} {
  const windowMs = ROTATION_WINDOW_SECONDS * 1000;
  const windowIndex = Math.floor(nowMs / windowMs);
  const elapsedInWindow = Math.floor((nowMs % windowMs) / 1000);
  return {
    windowIndex,
    secondsRemaining: ROTATION_WINDOW_SECONDS - elapsedInWindow,
  };
}

export function verifyRotatingToken(
  candidate: string,
  practicumCode: string,
  sessionNumber: number,
  rotatingSecret: string,
  nowMs = Date.now(),
): boolean {
  const { windowIndex } = getCurrentWindowInfo(nowMs);
  const clean = candidate.trim().toUpperCase();
  // Allow current window + 1 previous window (up to ~60s grace for slow focus)
  for (const idx of [windowIndex, windowIndex - 1]) {
    const expected = deriveRotatingToken(practicumCode, sessionNumber, rotatingSecret, idx);
    if (clean === expected.toUpperCase()) return true;
  }
  return false;
}
