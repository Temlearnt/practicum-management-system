'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowRight, Bell, CheckCheck, LogOut, Menu, Search, UserCheck, X } from 'lucide-react';
import { useAuth } from './AuthProvider';
import { apiFetch } from '@/lib/api';
import { PWAInstallButton } from './PWAInstallButton';
import { ThemeToggle } from './ThemeToggle';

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
  ['Jadwal', '/jadwal'],
  ['Laboratorium', '/#laboratorium-elits'],
  ['Galeri', '/#galeri'],
  ['Cek Status', '/cek-status'],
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
  const [scrolled, setScrolled] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<HeaderNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const bellRef = useRef<HTMLDivElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const [navIndicator, setNavIndicator] = useState<{ left: number; width: number; visible: boolean }>({
    left: 0,
    width: 0,
    visible: false,
  });
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems = !user
    ? publicNavItems
    : user.role === 'MAHASISWA'
      ? studentNavItems
      : staffNavItems;

  const moveIndicatorToEl = useCallback((el: HTMLElement | null) => {
    if (!el || !navRef.current) {
      setNavIndicator((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }
    const navRect = navRef.current.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    setNavIndicator({
      left: elRect.left - navRect.left,
      width: elRect.width,
      visible: true,
    });
  }, []);

  const syncActiveNavIndicator = useCallback(() => {
    if (!navRef.current) return;
    const activeLink = navRef.current.querySelector<HTMLElement>('[aria-current="page"]');
    moveIndicatorToEl(activeLink);
  }, [moveIndicatorToEl]);

  useEffect(() => {
    syncActiveNavIndicator();
    window.addEventListener('resize', syncActiveNavIndicator);
    return () => window.removeEventListener('resize', syncActiveNavIndicator);
  }, [pathname, user, syncActiveNavIndicator]);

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
      <header
        className={`sticky top-0 z-50 border-b border-white/12 bg-[#0E2247]/95 text-white backdrop-blur-md transition-all duration-200 ${
          scrolled ? 'shadow-sm' : ''
        }`}
      >
        <div
          className={`mx-auto flex max-w-[1200px] items-center justify-between gap-2 px-5 transition-all duration-200 md:gap-4 md:px-6 ${
            scrolled ? 'h-14' : 'h-[70px]'
          }`}
        >
          <Link
            href="/"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E0A526]"
            onClick={() => setOpen(false)}
          >
            <span className="keep-white-well inline-flex items-center justify-center rounded-[4px] bg-white px-1.5 py-0.5">
              <img
                src="/assets/sipram/LOGO_LAB_FT_640x480.png"
                alt="Logo Laboratorium Fakultas Teknik UNKRIS"
                className={`w-auto object-contain transition-all duration-200 ${scrolled ? 'h-5' : 'h-6 sm:h-7'}`}
                referrerPolicy="no-referrer"
              />
            </span>
            <span className="jp-heading text-[18px] font-bold tracking-tight text-white sm:text-[20px]">
              SIPRAM
            </span>
          </Link>

          <nav
            ref={navRef}
            aria-label="Navigasi utama"
            onMouseLeave={syncActiveNavIndicator}
            className="relative hidden items-center gap-3 text-[14px] font-medium text-[#E3ECF2] lg:flex lg:gap-5"
          >
            {navItems.map(([label, href]) => {
              const isHash = href.includes('#');
              const isActive = isHash
                ? false
                : href === '/'
                  ? pathname === '/'
                  : pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={isActive ? 'page' : undefined}
                  onMouseEnter={(e) => moveIndicatorToEl(e.currentTarget)}
                  onFocus={(e) => moveIndicatorToEl(e.currentTarget)}
                  className={`shrink-0 whitespace-nowrap py-1.5 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E0A526] ${
                    isActive ? 'font-semibold text-white' : 'hover:text-[#E0A526]'
                  }`}
                >
                  {label}
                </Link>
              );
            })}
            <span
              aria-hidden="true"
              className="jp-nav-indicator pointer-events-none absolute bottom-0 left-0 h-[2px] bg-[#E0A526]"
              style={{
                width: `${navIndicator.width}px`,
                transform: `translate3d(${navIndicator.left}px, 0, 0)`,
                opacity: navIndicator.visible ? 1 : 0,
              }}
            />
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event('sipram:open-search'))}
              aria-label="Cari cepat (Ctrl+K)"
              title="Cari cepat (Ctrl+K)"
              className="theme-header-btn hidden h-10 items-center gap-2 rounded-[4px] border px-2.5 text-xs font-medium transition-colors sm:inline-flex"
            >
              <Search size={15} aria-hidden="true" />
              <span className="hidden lg:inline">Cari…</span>
              <kbd className="mono-num hidden rounded border border-white/25 bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-white/90 lg:inline">
                ⌘K
              </kbd>
            </button>
            <div className="hidden xl:block">
              <PWAInstallButton compact />
            </div>
            <ThemeToggle />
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
                    className="theme-header-btn relative inline-flex h-10 w-10 items-center justify-center rounded-lg border transition-colors"
                  >
                    <Bell size={16} aria-hidden="true" />
                    {unreadCount > 0 && (
                      <span className="mono-num absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-md bg-[#C92F26] px-1 text-[10px] font-bold leading-none text-white">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div
                      role="region"
                      aria-label="Daftar notifikasi"
                      className="fixed inset-x-4 top-[72px] z-[60] rounded-xl border border-[var(--ln)] bg-[var(--surface-elevated)] text-[var(--ink)] shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-80"
                    >
                      <div className="flex items-center justify-between border-b border-[var(--ln)] px-4 py-3">
                        <span className="text-xs font-bold uppercase tracking-wider text-[var(--ink-heading)]">
                          Notifikasi
                        </span>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={() => void markAllRead()}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--ac-text)] hover:underline"
                          >
                            <CheckCheck size={13} aria-hidden="true" />
                            <span>Tandai dibaca</span>
                          </button>
                        )}
                      </div>
                      <div className="max-h-80 divide-y divide-[var(--ln)] overflow-y-auto">
                        {notifications.length === 0 ? (
                          <p className="px-4 py-6 text-center text-xs text-[var(--mut)]">
                            Belum ada notifikasi baru.
                          </p>
                        ) : (
                          notifications.slice(0, 8).map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => void markOneRead(item)}
                              className={`block w-full px-4 py-3 text-left transition-colors hover:bg-[var(--chip-hover)] ${
                                item.read ? 'bg-[var(--surface-elevated)]' : 'bg-[var(--chip-bg)]'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <p
                                  className={`text-xs ${
                                    item.read
                                      ? 'font-medium text-[var(--ink-soft)]'
                                      : 'font-bold text-[var(--ink)]'
                                  }`}
                                >
                                  {item.title}
                                </p>
                                {!item.read && (
                                  <span
                                    aria-label="Belum dibaca"
                                    className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#EC3E33]"
                                  />
                                )}
                              </div>
                              <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[var(--mut)]">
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
                  className="theme-header-btn hidden max-w-[160px] items-center gap-1.5 truncate whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-semibold transition-colors lg:inline-flex"
                  title={`${user.name} (${roleLabel[user.role] || user.role})`}
                >
                  <UserCheck size={14} className="shrink-0 text-[#FF8A82]" aria-hidden="true" />
                  <span className="truncate">{roleLabel[user.role] || user.role}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#C92F26] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#A8241C]"
                >
                  <LogOut size={13} aria-hidden="true" />
                  <span className="hidden sm:inline">Keluar</span>
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="hidden min-h-[40px] shrink-0 items-center whitespace-nowrap rounded-[4px] px-2.5 text-[14px] font-medium text-[#E3ECF2] transition-colors hover:text-white lg:inline-flex"
                >
                  Masuk
                </Link>
                <Link
                  href="/registrasi"
                  className="jp-btn inline-flex min-h-[42px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[4px] bg-[#E0A526] px-4 py-2 text-[14px] font-semibold text-[#0E2247] transition-colors duration-150 hover:bg-[#c9921d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5F3EE]"
                >
                  <span>Registrasi</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
            )}

            <button
              type="button"
              className="theme-header-btn inline-flex h-11 w-11 items-center justify-center rounded-[4px] border lg:hidden"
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
          className="fixed inset-x-0 top-16 z-40 border-b border-[var(--ln)] bg-[var(--surface-elevated)] px-5 py-4 text-[var(--ink)] lg:hidden"
        >
          <div className="flex flex-col divide-y divide-[var(--ln)]">
            {navItems.map(([label, href]) => {
              const isActive =
                href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setOpen(false)}
                  className={`flex min-h-[44px] items-center justify-between py-2.5 text-sm ${
                    isActive
                      ? 'font-bold text-[var(--ac-text)]'
                      : 'font-semibold text-[var(--ink)]'
                  }`}
                >
                  <span>{label}</span>
                  <ArrowRight size={14} className="text-[var(--mut)]" aria-hidden="true" />
                </Link>
              );
            })}
            {!user && (
              <Link
                href="/cek-status"
                onClick={() => setOpen(false)}
                className="flex min-h-[44px] items-center justify-between py-2.5 text-sm font-semibold text-[var(--ink)]"
              >
                <span>Cek Status</span>
                <ArrowRight size={14} className="text-[var(--mut)]" aria-hidden="true" />
              </Link>
            )}
            {user && (
              <div className="flex items-center justify-between gap-2 pt-3 text-xs text-[var(--mut)]">
                <span>
                  <strong className="text-[var(--ink)]">{user.name}</strong> (
                  {roleLabel[user.role] || user.role})
                </span>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="font-semibold text-[var(--ac-text)]"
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
