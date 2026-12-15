'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowRight, LogOut, Menu, UserCheck, X } from 'lucide-react';
import { useAuth } from './AuthProvider';

const publicNavItems = [
  ['Beranda', '/'],
  ['Panduan', '/panduan'],
  ['Registrasi', '/registrasi'],
  ['Jadwal', '/jadwal'],
  ['Sertifikat', '/sertifikat'],
] as const;

const studentNavItems = [
  ['Registrasi', '/registrasi'],
  ['Cek Status', '/cek-status'],
  ['Jadwal', '/jadwal'],
  ['Panduan', '/panduan'],
  ['Sertifikat', '/sertifikat'],
] as const;

const staffNavItems = [
  ['Portal Kerja', '/portal'],
  ['Jadwal Lab', '/jadwal'],
  ['Sertifikat', '/sertifikat'],
  ['Panduan', '/panduan'],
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
  const pathname = usePathname();
  const router = useRouter();

  const navItems = !user
    ? publicNavItems
    : user.role === 'MAHASISWA'
      ? studentNavItems
      : staffNavItems;

  async function handleLogout() {
    await logout();
    setOpen(false);
    router.push('/');
  }

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-6">
          <Link
            href="/"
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
            {navItems.map(([label, href]) => {
              const isActive =
                href === '/'
                  ? pathname === '/'
                  : pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={isActive ? 'page' : undefined}
                  className={`shrink-0 whitespace-nowrap py-1 underline-offset-8 transition-colors ${
                    isActive
                      ? 'font-semibold text-[#08243a] underline decoration-[#e53b27] decoration-2'
                      : 'hover:text-[#08243a] hover:underline'
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-3">
            {user ? (
              <>
                <Link
                  href={user.role === 'MAHASISWA' ? '/cek-status' : '/portal'}
                  className="hidden max-w-[190px] items-center gap-1.5 truncate whitespace-nowrap rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#08243a] transition-colors hover:border-slate-300 sm:inline-flex"
                  title={`${user.name} (${roleLabel[user.role] || user.role})`}
                >
                  <UserCheck size={14} className="shrink-0 text-[#e53b27]" aria-hidden="true" />
                  <span className="truncate">{roleLabel[user.role] || user.role}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#08243a] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#e53b27]"
                >
                  <LogOut size={13} aria-hidden="true" />
                  <span>Keluar</span>
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#e53b27] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#c82e1c]"
              >
                <span>Masuk</span>
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            )}

            <button
              type="button"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 text-[#08243a] md:hidden"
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
            {navItems.map(([label, href]) => {
              const isActive =
                href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setOpen(false)}
                  className={`flex min-h-[44px] items-center justify-between py-2.5 text-sm ${
                    isActive ? 'font-bold text-[#e53b27]' : 'font-semibold text-[#08243a]'
                  }`}
                >
                  <span>{label}</span>
                  <ArrowRight size={14} className="text-slate-400" aria-hidden="true" />
                </Link>
              );
            })}
            {!user && (
              <Link
                href="/cek-status"
                onClick={() => setOpen(false)}
                className="flex min-h-[44px] items-center justify-between py-2.5 text-sm font-semibold text-[#08243a]"
              >
                <span>Cek Status</span>
                <ArrowRight size={14} className="text-slate-400" aria-hidden="true" />
              </Link>
            )}
            {user && (
              <div className="pt-3 text-xs text-slate-500">
                Masuk sebagai <strong className="text-[#08243a]">{user.name}</strong> (
                {roleLabel[user.role] || user.role})
              </div>
            )}
          </div>
        </nav>
      )}
    </>
  );
}
