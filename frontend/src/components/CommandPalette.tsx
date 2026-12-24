'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  LayoutDashboard,
  Search,
  User,
  X,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from './AuthProvider';

type SearchResult = {
  kind: 'page' | 'practicum' | 'certificate' | 'student';
  title: string;
  subtitle: string;
  href: string;
};

export function CommandPalette() {
  const router = useRouter();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [remote, setRemote] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    const onOpenEvent = () => setOpen(true);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('sipram:open-search', onOpenEvent);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('sipram:open-search', onOpenEvent);
    };
  }, []);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 20);
    } else {
      setQuery('');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await apiFetch(`/search?q=${encodeURIComponent(query.trim())}`);
        if (res.ok && active) {
          const data = (await res.json()) as { results?: SearchResult[] };
          setRemote(data.results || []);
        }
      } catch {
        // Ignore transient search errors
      } finally {
        if (active) setLoading(false);
      }
    }, 180);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [open, query]);

  const quickPages = useMemo<SearchResult[]>(() => {
    const base: SearchResult[] = [
      { kind: 'page', title: 'Beranda SIPRAM', subtitle: 'Ringkasan layanan laboratorium', href: '/' },
      { kind: 'page', title: 'Registrasi Praktikum', subtitle: 'Pilih mata praktikum & kuota', href: '/registrasi' },
      { kind: 'page', title: 'Jadwal & Presensi QR', subtitle: 'Lihat sesi & kumpul laporan', href: '/jadwal' },
      { kind: 'page', title: 'Cek & Verifikasi Sertifikat', subtitle: 'ID, upload PDF, atau scan QR', href: '/sertifikat' },
      { kind: 'page', title: 'Panduan Lengkap', subtitle: 'Alur daftar, Midtrans & verifikasi', href: '/panduan' },
    ];
    if (user?.role === 'MAHASISWA') {
      base.splice(1, 0, {
        kind: 'page',
        title: 'Status, Pembayaran & Banding',
        subtitle: 'Tagihan Midtrans, Kartu Praktikum & tiket',
        href: '/cek-status',
      });
    } else if (user) {
      base.splice(1, 0,
        { kind: 'page', title: 'Portal Kerja Staf', subtitle: 'Ringkasan & analitik laboratorium', href: '/portal' },
        { kind: 'page', title: 'Laporan, Izin & Tiket', subtitle: 'Review laporan & keluhan mahasiswa', href: '/portal?tab=services' },
        { kind: 'page', title: 'Penilaian & Sertifikat PQC', subtitle: 'Input nilai, CSV & pengesahan massal', href: '/portal?tab=grading' },
      );
    }
    const q = query.trim().toLowerCase();
    return q ? base.filter((p) => p.title.toLowerCase().includes(q) || p.subtitle.toLowerCase().includes(q)) : base;
  }, [user, query]);

  const items = [...quickPages, ...remote];

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  function go(href: string) {
    setOpen(false);
    router.push(href);
  }

  function renderIcon(kind: SearchResult['kind']) {
    if (kind === 'practicum') return <BookOpen size={15} className="text-[#e53b27]" aria-hidden="true" />;
    if (kind === 'certificate') return <Award size={15} className="text-[#1f5c43]" aria-hidden="true" />;
    if (kind === 'student') return <User size={15} className="text-[#08243a]" aria-hidden="true" />;
    if (kind === 'page') return <LayoutDashboard size={15} className="text-slate-500" aria-hidden="true" />;
    return <CalendarDays size={15} className="text-slate-500" aria-hidden="true" />;
  }

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pencarian cepat SIPRAM"
      className="fixed inset-0 z-[80] flex items-start justify-center bg-slate-950/60 px-4 pt-[12vh] backdrop-blur-sm"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--ln)] bg-[var(--surface-elevated)] text-[var(--ink)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[var(--ln)] px-4 py-3">
          <Search size={18} className="shrink-0 text-slate-400" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((prev) => (items.length ? (prev + 1) % items.length : 0));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((prev) =>
                  items.length ? (prev - 1 + items.length) % items.length : 0,
                );
              } else if (e.key === 'Enter' && items[activeIndex]) {
                e.preventDefault();
                go(items[activeIndex].href);
              }
            }}
            placeholder="Cari praktikum, ID sertifikat, NIM, atau halaman…"
            className="w-full bg-transparent text-sm text-[var(--ink)] outline-none placeholder:text-[var(--mut)]"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Tutup pencarian"
            className="rounded-md p-1 text-[var(--mut)] hover:bg-[var(--chip-hover)] hover:text-[var(--ink)]"
          >
            <X size={16} />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2" role="listbox">
          {loading && items.length === 0 && (
            <p className="px-3 py-6 text-center text-xs text-slate-500">Mencari…</p>
          )}
          {!loading && items.length === 0 && (
            <p className="px-3 py-6 text-center text-xs text-slate-500">
              Tidak ditemukan hasil untuk &ldquo;{query}&rdquo;.
            </p>
          )}
          {items.map((item, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <button
                key={`${item.kind}-${item.href}-${idx}`}
                type="button"
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => go(item.href)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                  isSelected ? 'bg-[var(--chip-hover)]' : 'hover:bg-[var(--chip-bg)]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--ln)] bg-[var(--surface-warm)]">
                    {renderIcon(item.kind)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--ink)]">{item.title}</p>
                    <p className="truncate text-xs text-[var(--mut)]">{item.subtitle}</p>
                  </div>
                </div>
                <ArrowRight
                  size={14}
                  className={`shrink-0 ${isSelected ? 'text-[var(--ac-text)]' : 'text-[var(--mut)]'}`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--ln)] bg-[var(--chip-bg)] px-4 py-2 text-[11px] text-[var(--mut)]">
          <span className="inline-flex items-center gap-1.5">
            <ClipboardCheck size={12} aria-hidden="true" />
            Pintasan cepat lintas modul SIPRAM
          </span>
          <span className="mono-num">ESC untuk tutup</span>
        </div>
      </div>
    </div>
  );
}
