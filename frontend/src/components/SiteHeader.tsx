'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowRight, Bell, CheckCheck, LogOut, Menu, Search, UserCheck, X } from 'lucide-react';
import { useAuth } from './AuthProvider';
import { apiFetch } from '@/lib/api';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderNotification {
  id: string;
  title: string;
  message: string;
  category: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

const publicNavItems = [
  ['Beranda', '/'],
  ['Panduan', '/panduan'],
  ['Registrasi', '/registrasi'],
  ['Jadwal', '/jadwal'],
  ['Sertifikat', '/sertifikat'],
] as const;

const studentNavItems = [
  ['Beranda', '/'],
  ['Registrasi', '/registrasi'],
  ['Cek Status', '/cek-status'],
  ['Jadwal', '/jadwal'],
  ['Sertifikat', '/sertifikat'],
] as const;

const staffNavItems = [
  ['Beranda', '/'],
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
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<HeaderNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const bellRef = useRef<HTMLDivElement | null>(null);
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const navItems = !user
    ? publicNavItems
    : user.role === 'MAHASISWA'
      ? studentNavItems
      : staffNavItems;

  const loadNotifications = useCallback(async () => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    try {
      const res = await apiFetch('/notifications');
      if (!res.ok) return;
      const data = (await res.json()) as {
        unreadCount?: number;
        notifications?: HeaderNotification[];
      };
      setNotifications(Array.isArray(data.notifications) ? data.notifications : []);
      setUnreadCount(typeof data.unreadCount === 'number' ? data.unreadCount : 0);
    } catch {
      // Non-fatal header polling error
    }
  }, [user]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications, pathname]);

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      if (bellRef.current && !bellRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
    }
    if (notifOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [notifOpen]);

  async function markAllRead() {
    const res = await apiFetch('/notifications', {
      method: 'PATCH',
      body: JSON.stringify({ markAllRead: true }),
    });
    if (res.ok) {
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    }
  }

  async function markOneRead(item: HeaderNotification) {
    if (!item.read) {
      await apiFetch('/notifications', {
        method: 'PATCH',
        body: JSON.stringify({ id: item.id }),
      });
      setNotifications((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, read: true } : n)),
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    }
    setNotifOpen(false);
    if (item.link) router.push(item.link);
  }

  async function handleLogout() {
    await logout();
    setOpen(false);
    setNotifOpen(false);
    router.push('/');
  }

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-6 px-6">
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
            className="hidden items-center gap-5 text-sm font-medium text-slate-600 md:flex"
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

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event('sipram:open-search'))}
              aria-label="Cari cepat (Ctrl+K)"
              title="Cari cepat (Ctrl+K)"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 text-xs font-medium text-slate-600 transition-colors hover:border-slate-300 hover:text-[#08243a]"
            >
              <Search size={15} aria-hidden="true" />
              <span className="hidden lg:inline">Cari…</span>
              <kbd className="mono-num hidden rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 lg:inline">
                ⌘K
              </kbd>
            </button>
            <div className="hidden sm:block">
              <PWAInstallButton compact />
            </div>
            {user ? (
              <>
                <div className="relative" ref={bellRef}>
                  <button
                    type="button"
                    aria-label={`Notifikasi${unreadCount > 0 ? ` (${unreadCount} belum dibaca)` : ''}`}
                    aria-expanded={notifOpen}
                    onClick={() => {
                      const next = !notifOpen;
                      setNotifOpen(next);
                      if (next) void loadNotifications();
                    }}
                    className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-[#F8FAFC] text-[#08243a] transition-colors hover:border-slate-300"
                  >
                    <Bell size={16} aria-hidden="true" />
                    {unreadCount > 0 && (
                      <span className="mono-num absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-md bg-[#e53b27] px-1 text-[10px] font-bold leading-none text-white">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div
                      role="region"
                      aria-label="Daftar notifikasi"
                      className="fixed inset-x-4 top-[72px] z-[60] rounded-xl border border-slate-200 bg-white shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-80"
                    >
                      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#08243a]">
                          Notifikasi
                        </span>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={() => void markAllRead()}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#e53b27] hover:underline"
                          >
                            <CheckCheck size={13} aria-hidden="true" />
                            <span>Tandai dibaca</span>
                          </button>
                        )}
                      </div>
                      <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <p className="px-4 py-6 text-center text-xs text-slate-500">
                            Belum ada notifikasi baru.
                          </p>
                        ) : (
                          notifications.slice(0, 8).map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => void markOneRead(item)}
                              className={`block w-full px-4 py-3 text-left transition-colors hover:bg-slate-50 ${
                                item.read ? 'bg-white' : 'bg-[#F8FAFC]'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <p
                                  className={`text-xs ${
                                    item.read ? 'font-medium text-slate-700' : 'font-bold text-[#08243a]'
                                  }`}
                                >
                                  {item.title}
                                </p>
                                {!item.read && (
                                  <span
                                    aria-label="Belum dibaca"
                                    className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#e53b27]"
                                  />
                                )}
                              </div>
                              <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-600">
                                {item.message}
                              </p>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <Link
                  href={user.role === 'MAHASISWA' ? '/cek-status' : '/portal'}
                  className="hidden max-w-[160px] items-center gap-1.5 truncate whitespace-nowrap rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#08243a] transition-colors hover:border-slate-300 lg:inline-flex"
                  title={`${user.name} (${roleLabel[user.role] || user.role})`}
                >
                  <UserCheck size={14} className="shrink-0 text-[#e53b27]" aria-hidden="true" />
                  <span className="truncate">{roleLabel[user.role] || user.role}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#08243a] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#e53b27]"
                >
                  <LogOut size={13} aria-hidden="true" />
                  <span className="hidden sm:inline">Keluar</span>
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
              <div className="flex items-center justify-between gap-2 pt-3 text-xs text-slate-500">
                <span>
                  <strong className="text-[#08243a]">{user.name}</strong> (
                  {roleLabel[user.role] || user.role})
                </span>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="font-semibold text-[#e53b27]"
                >
                  Keluar
                </button>
              </div>
            )}
          </div>
        </nav>
      )}
    </>
  );
}
