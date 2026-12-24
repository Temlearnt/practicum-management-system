import QRCode from 'qrcode';
import { getAuthUser, getDb } from '@/lib/mockDb';
import {
  ROTATION_WINDOW_SECONDS,
  deriveRotatingToken,
  getCurrentWindowInfo,
} from '@/lib/attendanceQr';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const user = getAuthUser(request);
  if (!user || user.role === 'MAHASISWA') {
    return new Response('Unauthorized', { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const sessionId = searchParams.get('sessionId') || '';
  if (!sessionId) {
    return new Response('sessionId required', { status: 400 });
  }

  const encoder = new TextEncoder();
  let timer: ReturnType<typeof setInterval> | null = null;
  let lastWindowSent = -1;
  let lastCountSent = -1;

  const stream = new ReadableStream({
    async start(controller) {
      const pushSnapshot = async (force = false) => {
        try {
          const db = getDb();
          const session = db.sessions.find((s) => s.id === sessionId);
          if (!session) return;
          const practicum = db.practicums.find((p) => p.id === session.practicumId);
          const enrolledCount = db.registrations.filter(
            (r) =>
              r.practicumId === session.practicumId &&
              ['ACTIVE', 'PAID', 'COMPLETED'].includes(r.status),
          ).length;
          const presentRecords = db.attendanceRecords.filter((a) => a.sessionId === sessionId);
          const presentCount = presentRecords.filter((a) => a.status === 'PRESENT').length;
          const lateCount = presentRecords.filter((a) => a.status === 'LATE').length;
          const qr = db.attendanceQRs.find((q) => q.sessionId === sessionId);
          const { windowIndex, secondsRemaining } = getCurrentWindowInfo();

          let token: string | null = null;
          let qrDataUrl: string | null = null;
          const expired = qr ? new Date(qr.expiresAt).getTime() < Date.now() : true;

          if (qr && !expired && practicum) {
            token = qr.rotatingSecret
              ? deriveRotatingToken(practicum.code, session.sessionNumber, qr.rotatingSecret, windowIndex)
              : qr.token;
            if (force || windowIndex !== lastWindowSent) {
              qrDataUrl = await QRCode.toDataURL(token, {
                width: 240,
                margin: 2,
                color: { dark: '#08243a', light: '#ffffff' },
              });
              lastWindowSent = windowIndex;
            }
          }

          const latestAttendees = presentRecords.slice(0, 5).map((r) => {
            const stu = db.users.find((u) => u.id === r.userId);
            return {
              id: r.id,
              name: stu?.name || r.userId,
              nim: stu?.nim || '-',
              status: r.status,
              scannedAt: r.scannedAt,
            };
          });

          const totalMarked = presentRecords.length;
          const payload = {
            sessionId,
            practicumCode: practicum?.code || '',
            sessionNumber: session.sessionNumber,
            enrolledCount,
            presentCount,
            lateCount,
            totalMarked,
            latestAttendees,
            token,
            qrDataUrl,
            rotating: Boolean(qr?.rotatingSecret),
            rotationSeconds: ROTATION_WINDOW_SECONDS,
            secondsRemaining,
            expired,
            ts: new Date().toISOString(),
          };
          lastCountSent = totalMarked;
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        } catch {
          // Stream may have been closed by client
        }
      };

      await pushSnapshot(true);
      timer = setInterval(() => {
        void pushSnapshot(false);
      }, 2500);

      request.signal.addEventListener('abort', () => {
        if (timer) clearInterval(timer);
        try {
          controller.close();
        } catch {
          // Already closed
        }
      });
    },
    cancel() {
      if (timer) clearInterval(timer);
    },
  });

  // Reference to suppress unused var lint
  void lastCountSent;

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
