'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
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
      className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden"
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
                active ? 'text-[#e53b27]' : 'text-slate-600 hover:text-[#08243a]'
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
