import Link from 'next/link';
import { ArrowLeft, Compass, Search } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="portal-subpage flex min-h-[65vh] items-center justify-center">
      <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F1F5F9] text-[#08243a]">
          <Compass size={26} aria-hidden="true" />
        </div>
        <p className="mono-num mt-4 text-xs font-bold tracking-[0.2em] text-[#e53b27]">
          ERROR 404
        </p>
        <h1 className="mt-2 font-display text-2xl font-extrabold text-[#08243a]">
          Halaman Tidak Ditemukan
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Tautan yang Anda buka tidak tersedia atau sudah dipindahkan. Gunakan pintasan di bawah
          untuk melanjutkan ke layanan SIPRAM.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/" className="button button-primary min-h-[42px]">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Kembali ke Beranda</span>
          </Link>
          <Link href="/sertifikat" className="button button-secondary min-h-[42px]">
            <Search size={15} aria-hidden="true" />
            <span>Cek Sertifikat</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
