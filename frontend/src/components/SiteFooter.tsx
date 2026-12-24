'use client';

import Link from 'next/link';
import { useAuth } from './AuthProvider';

export function SiteFooter() {
  const { user } = useAuth();
  const isStaff = Boolean(user && user.role !== 'MAHASISWA');

  return (
    <footer className="border-t border-white/10 bg-[#0E2247] px-5 py-12 text-[#DCE4EE] md:px-8">
      <div className="mx-auto max-w-[1200px]">
        <div className="flex flex-col justify-between gap-8 border-b border-white/12 pb-8 md:flex-row md:items-start">
          <div className="max-w-sm">
            <div className="flex items-center gap-3">
              <span className="keep-white-well inline-flex items-center justify-center rounded-[4px] bg-white px-2 py-1">
                <img
                  src="/assets/sipram/LOGO_LAB_FT_640x480.png"
                  alt="Logo Laboratorium Fakultas Teknik UNKRIS"
                  className="h-7 w-auto object-contain"
                  referrerPolicy="no-referrer"
                />
              </span>
              <span className="jp-heading text-[20px] font-bold tracking-tight text-[#F5F3EE]">
                SIPRAM
              </span>
            </div>
            <p className="mt-4 text-[15px] leading-relaxed text-[#E2E6EC]">
              Fakultas Teknik · Universitas Krisnadwipayana
            </p>
            <p className="mt-1 text-[14px] text-[#B8C4D4]">
              Telepon:{' '}
              <a
                href="tel:0218479973"
                className="font-medium text-[#F5F3EE] underline-offset-4 hover:text-[#E0A526] hover:underline"
              >
                (021) 8479973
              </a>
              {' · '}
              <a
                href="mailto:labft@unkris.ac.id"
                className="underline-offset-4 hover:text-[#E0A526] hover:underline"
              >
                labft@unkris.ac.id
              </a>
            </p>
          </div>

          <nav
            aria-label="Tautan bawah"
            className="grid grid-cols-2 gap-x-10 gap-y-2 text-[15px] font-medium text-[#E2E6EC] sm:grid-cols-3"
          >
            <Link href="/" className="inline-flex min-h-[44px] items-center hover:text-[#E0A526]">
              Beranda
            </Link>
            <Link href="/panduan" className="inline-flex min-h-[44px] items-center hover:text-[#E0A526]">
              Panduan
            </Link>
            <Link href="/jadwal" className="inline-flex min-h-[44px] items-center hover:text-[#E0A526]">
              Jadwal
            </Link>
            <Link href="/#laboratorium-elits" className="inline-flex min-h-[44px] items-center hover:text-[#E0A526]">
              Laboratorium
            </Link>
            <Link href="/#galeri" className="inline-flex min-h-[44px] items-center hover:text-[#E0A526]">
              Galeri
            </Link>
            <Link href="/cek-status" className="inline-flex min-h-[44px] items-center hover:text-[#E0A526]">
              Cek Status
            </Link>
            <Link href="/registrasi" className="inline-flex min-h-[44px] items-center hover:text-[#E0A526]">
              Registrasi
            </Link>
            <Link href="/sertifikat" className="inline-flex min-h-[44px] items-center hover:text-[#E0A526]">
              Sertifikat
            </Link>
            {isStaff ? (
              <Link href="/portal" className="inline-flex min-h-[44px] items-center hover:text-[#E0A526]">
                Portal Kerja
              </Link>
            ) : !user ? (
              <Link href="/login" className="inline-flex min-h-[44px] items-center hover:text-[#E0A526]">
                Masuk
              </Link>
            ) : null}
          </nav>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-[13px] text-[#B8C4D4]">
          <p>© 2026 SIPRAM · Fakultas Teknik UNKRIS</p>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event('sipram:open-cs'))}
            className="inline-flex min-h-[40px] items-center rounded-[4px] border border-[#E0A526]/50 px-4 text-[13px] font-semibold text-[#E0A526] transition-colors hover:bg-[#E0A526] hover:text-[#0E2247]"
          >
            Bantuan CS
          </button>
        </div>
      </div>
    </footer>
  );
}
