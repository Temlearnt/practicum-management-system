'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, LogOut, Menu, UserCheck, X } from 'lucide-react';
import { useAuth } from './AuthProvider';

const navItems = [
  ['Layanan', '/#layanan'],
  ['Syarat', '/#syarat'],
  ['Rumpun Lab', '/#laboratorium'],
  ['Panduan', '/panduan'],
  ['Galeri', '/#galeri'],
  ['Sertifikat', '/sertifikat'],
] as const;

const roleLabel: Record<string, string> = {
  MAHASISWA: 'Mahasiswa',
  ASISTEN_LAB: 'Asisten Lab',
  DOSEN: 'Dosen',
  KEPALA_LAB: 'Kepala Lab',
  DEKANAT: 'Dekanat',
};

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const router = useRouter();

  async function handleLogout() {
    await logout();
    setOpen(false);
    router.push('/');
  }

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1160px] items-center justify-between gap-6 px-6">
          <Link
            href="/#top"
            className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e53b27]"
            onClick={() => setOpen(false)}
          >
            <img
              src="/assets/sipram/LOGO_LAB_FT_640x480.png"
              alt="Logo Laboratorium Fakultas Teknik UNKRIS"
              className="h-8 w-auto object-contain"
              referrerPolicy="no-referrer"
            />
            <span className="font-display text-lg font-bold tracking-tight text-[#08243a]">
              SIPRAM
            </span>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex"
          >
            {navItems.map(([label, href]) => (
              <Link
                key={label}
                href={href}
                className="shrink-0 whitespace-nowrap underline-offset-4 transition-colors hover:text-[#08243a] hover:underline"
              >
                {label}
              </Link>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2.5">
            {user ? (
              <>
                <Link
                  href="/portal"
                  className="hidden items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#08243a] transition-colors hover:border-slate-300 sm:inline-flex"
                >
                  <UserCheck size={14} className="text-[#e53b27]" aria-hidden="true" />
                  <span>{roleLabel[user.role] || user.role}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#08243a] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#e53b27]"
                >
                  <LogOut size={13} aria-hidden="true" />
                  <span>Keluar</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/cek-status"
                  className="hidden whitespace-nowrap rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#08243a] transition-colors hover:border-slate-300 sm:inline-flex"
                >
                  Cek Status
                </Link>
                <Link
                  href="/login"
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#e53b27] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#c82e1c]"
                >
                  <span>Masuk</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </>
            )}

            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-[#08243a] md:hidden"
              aria-label={open ? 'Tutup menu' : 'Buka menu'}
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
      </header>

      {open && (
        <nav
          aria-label="Navigasi seluler"
          className="fixed inset-x-0 top-16 z-40 border-b border-slate-200 bg-white px-6 py-4 shadow-lg md:hidden"
        >
          <div className="flex flex-col divide-y divide-slate-100">
            {navItems.map(([label, href]) => (
              <Link
                key={label}
                href={href}
                onClick={() => setOpen(false)}
                className="py-3 text-sm font-semibold text-[#08243a]"
              >
                {label}
              </Link>
            ))}
            <Link
              href="/cek-status"
              onClick={() => setOpen(false)}
              className="py-3 text-sm font-semibold text-[#08243a]"
            >
              Cek Status
            </Link>
            <Link
              href="/registrasi"
              onClick={() => setOpen(false)}
              className="py-3 text-sm font-semibold text-[#e53b27]"
            >
              Registrasi Praktikum
            </Link>
            {user && (
              <Link
                href="/portal"
                onClick={() => setOpen(false)}
                className="py-3 text-sm font-semibold text-[#08243a]"
              >
                Portal Kerja ({roleLabel[user.role] || user.role})
              </Link>
            )}
          </div>
        </nav>
      )}
    </>
  );
}
