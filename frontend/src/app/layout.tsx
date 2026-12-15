import './globals.css';
import { SiteHeader } from '@/components/SiteHeader';
import { PagePreloader } from '@/components/PagePreloader';
import { Providers } from '@/components/Providers';
import Link from 'next/link';

export const metadata = {
  title: 'SIPRAM · Sistem Informasi Praktikum Fakultas Teknik UNKRIS',
  description:
    'Registrasi, jadwal, pembayaran, presensi QR, penilaian berjenjang, dan sertifikasi PQC + Blockchain Fakultas Teknik Universitas Krisnadwipayana.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700;800&family=IBM+Plex+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="antialiased">
        <Providers>
          <PagePreloader />
          <a className="skip-link" href="#layanan">
            Lewati ke konten
          </a>
          <SiteHeader />
          <main>{children}</main>
          <footer className="border-t border-slate-200 bg-[#F8FAFC] px-6 py-8 text-xs text-slate-500">
            <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-6">
              <div className="flex flex-wrap items-center gap-3">
                <img
                  src="/assets/sipram/LOGO_LAB_FT_640x480.png"
                  alt="Logo Laboratorium Fakultas Teknik UNKRIS"
                  className="h-7 w-auto object-contain"
                  referrerPolicy="no-referrer"
                />
                <span className="font-display text-sm font-bold text-[#08243a]">SIPRAM</span>
                <span aria-hidden="true">·</span>
                <span>
                  © {new Date().getFullYear()} Sistem Informasi Praktikum Fakultas Teknik UNKRIS
                </span>
              </div>
              <nav
                aria-label="Tautan bawah"
                className="flex flex-wrap items-center gap-5 font-medium text-slate-600"
              >
                <Link href="/panduan" className="transition-colors hover:text-[#08243a]">
                  Panduan
                </Link>
                <Link href="/registrasi" className="transition-colors hover:text-[#08243a]">
                  Registrasi
                </Link>
                <Link href="/jadwal" className="transition-colors hover:text-[#08243a]">
                  Jadwal
                </Link>
                <Link href="/cek-status" className="transition-colors hover:text-[#08243a]">
                  Cek Status
                </Link>
                <Link href="/sertifikat" className="transition-colors hover:text-[#08243a]">
                  Sertifikat
                </Link>
                <Link href="/portal" className="transition-colors hover:text-[#08243a]">
                  Portal Kerja
                </Link>
                <Link
                  href="/login"
                  className="font-semibold text-[#08243a] transition-colors hover:text-[#e53b27]"
                >
                  Masuk
                </Link>
              </nav>
            </div>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
