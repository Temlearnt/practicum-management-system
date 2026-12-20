'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('SIPRAM runtime boundary:', error);
  }, [error]);

  return (
    <div className="portal-subpage flex min-h-[65vh] items-center justify-center">
      <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-[#b02a37]">
          <AlertTriangle size={26} aria-hidden="true" />
        </div>
        <h1 className="mt-5 font-display text-2xl font-extrabold text-[#08243a]">
          Terjadi Kendala Sementara
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Halaman ini mengalami gangguan saat memuat data. Anda dapat mencoba memuat ulang atau
          kembali ke beranda SIPRAM.
        </p>
        {error.digest && (
          <p className="mono-num mt-3 text-[11px] text-slate-400">Ref: {error.digest}</p>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="button button-primary min-h-[42px]"
          >
            <RefreshCw size={15} aria-hidden="true" />
            <span>Coba Lagi</span>
          </button>
          <Link href="/" className="button button-secondary min-h-[42px]">
            <Home size={15} aria-hidden="true" />
            <span>Ke Beranda</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
