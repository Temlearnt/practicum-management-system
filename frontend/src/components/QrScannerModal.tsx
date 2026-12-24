'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, X } from 'lucide-react';
import { useFocusTrap } from '@/lib/useFocusTrap';

interface BarcodeDetectorLike {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
}

export function QrScannerModal({
  open,
  title = 'Pindai Kode QR',
  description = 'Arahkan kamera ke kode QR. Mendukung Chrome, Android, Firefox, dan iPhone/Safari.',
  onDetected,
  onClose,
}: {
  open: boolean;
  title?: string;
  description?: string;
  onDetected: (value: string) => void;
  onClose: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const detectedRef = useRef(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [engineLabel, setEngineLabel] = useState<'BarcodeDetector + jsQR' | 'jsQR'>('jsQR');

  const stopStream = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const handleClose = useCallback(() => {
    stopStream();
    onClose();
  }, [stopStream, onClose]);

  const dialogRef = useFocusTrap<HTMLDivElement>(open, handleClose);

  useEffect(() => {
    if (!open) {
      stopStream();
      return;
    }

    detectedRef.current = false;
    setErrorMsg('');

    let cancelled = false;
    async function boot() {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setErrorMsg(
          'Browser atau jendela ini tidak mengizinkan akses kamera. Pastikan izin kamera aktif atau gunakan input manual.',
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;

        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play().catch(() => undefined);
        }

        const DetectorCtor = (
          window as unknown as {
            BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike;
          }
        ).BarcodeDetector;
        let nativeDetector: BarcodeDetectorLike | null = null;
        if (DetectorCtor) {
          try {
            nativeDetector = new DetectorCtor({ formats: ['qr_code'] });
            setEngineLabel('BarcodeDetector + jsQR');
          } catch {
            nativeDetector = null;
          }
        } else {
          setEngineLabel('jsQR');
        }

        let lastTick = 0;
        const scan = async (ts: number) => {
          if (cancelled || !streamRef.current || detectedRef.current) return;
          // Throttle decode to ~6 fps to save mobile battery & CPU
          if (ts - lastTick >= 150) {
            lastTick = ts;
            const v = videoRef.current;
            if (v && v.readyState >= 2 && v.videoWidth > 0 && v.videoHeight > 0) {
              let value = '';

              if (nativeDetector) {
                try {
                  const found = await nativeDetector.detect(v);
                  value = found.find((b) => b.rawValue)?.rawValue?.trim() || '';
                } catch {
                  // Fall back to jsQR below
                }
              }

              if (!value) {
                const canvas = canvasRef.current;
                if (canvas) {
                  const scale = Math.min(1, 640 / v.videoWidth);
                  const w = Math.max(160, Math.round(v.videoWidth * scale));
                  const h = Math.max(120, Math.round(v.videoHeight * scale));
                  if (canvas.width !== w) canvas.width = w;
                  if (canvas.height !== h) canvas.height = h;
                  const ctx = canvas.getContext('2d', { willReadFrequently: true });
                  if (ctx) {
                    ctx.drawImage(v, 0, 0, w, h);
                    const img = ctx.getImageData(0, 0, w, h);
                    const code = jsQR(img.data, w, h, { inversionAttempts: 'attemptBoth' });
                    if (code?.data) value = code.data.trim();
                  }
                }
              }

              if (value && !detectedRef.current) {
                detectedRef.current = true;
                stopStream();
                onDetected(value);
                return;
              }
            }
          }
          rafRef.current = requestAnimationFrame((nextTs) => {
            void scan(nextTs);
          });
        };

        rafRef.current = requestAnimationFrame((ts) => {
          void scan(ts);
        });
      } catch {
        if (!cancelled) {
          stopStream();
          setErrorMsg(
            'Izin kamera ditolak atau kamera tidak tersedia. Aktifkan izin kamera pada browser Anda lalu coba kembali.',
          );
        }
      }
    }

    void boot();
    return () => {
      cancelled = true;
      stopStream();
    };
  }, [open, onDetected, stopStream]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="inline-flex items-center gap-2 font-display text-base font-bold text-[#08243a]">
              <Camera size={17} className="text-[#e53b27]" aria-hidden="true" />
              {title}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">{description}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              stopStream();
              onClose();
            }}
            aria-label="Tutup pemindai QR"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#08243a]"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5">
          {errorMsg ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs leading-relaxed text-red-800">
              {errorMsg}
            </div>
          ) : (
            <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
              <video
                ref={videoRef}
                muted
                playsInline
                autoPlay
                className="aspect-[4/3] w-full object-cover"
              />
              {/* Precision scan target frame */}
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-44 w-44 rounded-xl border-2 border-[#e53b27] shadow-[0_0_0_999px_rgba(8,36,58,0.35)]" />
              </div>
              <canvas ref={canvasRef} className="hidden" aria-hidden="true" />
            </div>
          )}
          <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
            <span className="mono-num">Engine: {engineLabel}</span>
            <button
              type="button"
              onClick={() => {
                stopStream();
                onClose();
              }}
              className="font-semibold text-[#08243a] hover:underline"
            >
              Batal
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
