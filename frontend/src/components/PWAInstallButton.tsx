'use client';

import { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  async function handleInstall() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
    }
  }

  if (isInstalled) return null;

  if (deferredPrompt) {
    return (
      <button
        type="button"
        onClick={() => void handleInstall()}
        className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#08243a]/20 bg-[#F8FAFC] font-semibold text-[#08243a] transition-colors hover:border-[#08243a] hover:bg-white ${
          compact ? 'min-h-[34px] px-2.5 text-xs' : 'min-h-[38px] px-3 text-xs'
        }`}
      >
        <Download size={14} aria-hidden="true" />
        <span>Pasang Aplikasi</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#08243a]/20 bg-[#F8FAFC] font-semibold text-[#08243a] transition-colors hover:border-[#08243a] hover:bg-white ${
            compact ? 'min-h-[34px] px-2.5 text-xs' : 'min-h-[38px] px-3 text-xs'
          }`}
        >
          <Download size={14} aria-hidden="true" />
          <span>Pasang iOS</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Panduan pemasangan SIPRAM di iPhone atau iPad"
            className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
          >
            <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-[#08243a]">
                  Pasang SIPRAM di iPhone / iPad
                </h2>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Tutup panduan"
                  className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
                >
                  <X size={18} />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-sm text-slate-700">
                <li className="flex items-start gap-2">
                  <span className="mono-num font-bold text-[#e53b27]">1.</span>
                  <span>
                    Ketuk ikon <strong className="inline-flex items-center gap-1">Share <Share size={13} /></strong> di toolbar Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mono-num font-bold text-[#e53b27]">2.</span>
                  <span>
                    Pilih menu <strong>Add to Home Screen</strong> (Tambahkan ke Layar Utama).
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mono-num font-bold text-[#e53b27]">3.</span>
                  <span>Ketuk <strong>Add</strong> untuk akses cepat jadwal & Kartu Praktikum.</span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="button button-primary mt-5 w-full justify-center"
              >
                Mengerti
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
