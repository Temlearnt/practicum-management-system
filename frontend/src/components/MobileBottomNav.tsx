'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowRight,
  Award,
  CalendarDays,
  ClipboardCheck,
  Home,
  LayoutDashboard,
  QrCode,
} from 'lucide-react';
import { useAuth } from './AuthProvider';

export function MobileBottomNav() {
  const pathname = usePathname();
  const { user } = useAuth();

  if (pathname === '/login') return null;

  // On the landing page for guests/students, pin a clean single Registrasi CTA at bottom on mobile
  if (pathname === '/' && (!user || user.role === 'MAHASISWA')) {
    return (
      <div
        className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-white/15 bg-[#0E2247]/95 px-4 py-2.5 backdrop-blur-md md:hidden"
        style={{ paddingBottom: 'calc(0.625rem + env(safe-area-inset-bottom))' }}
      >
        <Link
          href="/registrasi"
          className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[4px] bg-[#E0A526] px-5 text-[15px] font-semibold text-[#0E2247] transition-colors hover:bg-[#c9921d]"
        >
          <span>Registrasi Praktikum</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    );
  }

  const isStaff = user && user.role !== 'MAHASISWA';
  const items = isStaff
    ? [
        { label: 'Beranda', href: '/', icon: Home },
        { label: 'Portal', href: '/portal', icon: LayoutDashboard },
        { label: 'Presensi', href: '/portal?tab=attendance', icon: QrCode },
        { label: 'Sertifikat', href: '/sertifikat', icon: Award },
      ]
    : user?.role === 'MAHASISWA'
      ? [
          { label: 'Beranda', href: '/', icon: Home },
          { label: 'Status', href: '/cek-status', icon: ClipboardCheck },
          { label: 'Jadwal', href: '/jadwal', icon: CalendarDays },
          { label: 'Sertifikat', href: '/sertifikat', icon: Award },
        ]
      : [
          { label: 'Beranda', href: '/', icon: Home },
          { label: 'Daftar', href: '/registrasi', icon: ClipboardCheck },
          { label: 'Jadwal', href: '/jadwal', icon: CalendarDays },
          { label: 'Sertifikat', href: '/sertifikat', icon: Award },
        ];

  return (
    <nav
      aria-label="Navigasi cepat seluler"
      className="no-print theme-bottom-nav fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-md md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="grid grid-cols-4">
        {items.map((item) => {
          const Icon = item.icon;
          const baseHref = item.href.split('?')[0];
          const active =
            item.href === '/'
              ? pathname === '/'
              : pathname === baseHref && !item.href.includes('?');
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 text-[11px] font-semibold transition-colors ${
                active ? 'text-[var(--ac-text)]' : 'text-[var(--mut)] hover:text-[var(--ink)]'
              }`}
            >
              <Icon size={19} aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
