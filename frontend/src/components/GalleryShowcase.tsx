'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Expand, X } from 'lucide-react';
import { useFocusTrap } from '@/lib/useFocusTrap';

type GalleryCategory = 'Semua' | 'ELITS' | 'ARSIP' | 'MENTRI' | 'Pengabdian';

interface GalleryItem {
  id: string;
  src: string;
  title: string;
  caption: string;
  category: Exclude<GalleryCategory, 'Semua'>;
  cropBars?: boolean;
  objectPosition?: string;
}

const galleryItems: GalleryItem[] = [
  {
    id: 'prak-mes',
    src: '/assets/sipram/PrakMes.png',
    title: 'Praktikum Teknik Mesin',
    caption: 'Pengoperasian mesin frais dengan perlengkapan K3 lengkap di Laboratorium Teknik Mesin.',
    category: 'MENTRI',
    objectPosition: 'center 25%',
  },
  {
    id: 'prak-indus',
    src: '/assets/sipram/Prakindus.png',
    title: 'Workshop Teknik Industri',
    caption: 'Kolaborasi mahasiswa pada sesi praktikum sistem kerja dan proses manufaktur.',
    category: 'MENTRI',
    objectPosition: 'center 30%',
  },
  {
    id: 'prak-pwk',
    src: '/assets/sipram/Prapwk.jpg',
    title: 'Studio Perencanaan Wilayah & Kota',
    caption: 'Sesi analisis dan pemetaan tata ruang di studio Program Studi PWK.',
    category: 'ARSIP',
    objectPosition: 'center 45%',
  },
  {
    id: 'prak-ti',
    src: '/assets/sipram/PrakTi.jpg',
    title: 'Praktikum Pemrograman Web',
    caption: 'Pelaksanaan modul pemrograman web pada laboratorium komputer Teknik Informatika.',
    category: 'ELITS',
    cropBars: true,
    objectPosition: 'center 42%',
  },
  {
    id: 'prak-ele2',
    src: '/assets/sipram/PrakEle2.jpg',
    title: 'Praktikum Teknik Elektro',
    caption: 'Pemaparan materi dan simulasi rangkaian pada laboratorium Teknik Elektro.',
    category: 'ELITS',
    cropBars: true,
    objectPosition: 'center 45%',
  },
  {
    id: 'prak-emi',
    src: '/assets/sipram/PrakEmi.jpg',
    title: 'Pelatihan & Pengabdian Masyarakat',
    caption: 'Pelatihan perangkat lunak perkantoran Fakultas Teknik UNKRIS bersama mitra EMI.',
    category: 'Pengabdian',
    objectPosition: 'center 35%',
  },
];

const categories: GalleryCategory[] = ['Semua', 'ELITS', 'ARSIP', 'MENTRI', 'Pengabdian'];

interface GalleryShowcaseProps {
  surface?: 'auto' | 'light' | 'dark';
}

export function GalleryShowcase({ surface = 'auto' }: GalleryShowcaseProps) {
  const [active, setActive] = useState<GalleryCategory>('Semua');
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);
  const [isClosing, setIsClosing] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const openLightbox = useCallback((item: GalleryItem) => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setIsClosing(false);
    setLightboxItem(item);
  }, []);

  const closeLightbox = useCallback(() => {
    if (!lightboxItem || isClosing) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setLightboxItem(null);
      setIsClosing(false);
      return;
    }

    setIsClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      setLightboxItem(null);
      setIsClosing(false);
      closeTimerRef.current = null;
    }, 180);
  }, [lightboxItem, isClosing]);

  const lightboxRef = useFocusTrap<HTMLDivElement>(Boolean(lightboxItem), closeLightbox);

  const visible = (
    active === 'Semua'
      ? galleryItems
      : galleryItems.filter((item) => item.category === active)
  ).slice(0, 6);

  const isForcedDark = surface === 'dark';

  return (
    <div>
      <div
        className={`mb-8 flex flex-wrap gap-2 border-b pb-4 ${
          isForcedDark ? 'border-white/15' : 'border-[var(--ln)]'
        }`}
        role="tablist"
        aria-label="Filter galeri laboratorium"
      >
        {categories.map((cat) => {
          const isActive = active === cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActive(cat)}
              className={`home-tab home-btn-text min-h-[44px] rounded-[4px] px-4 ${
                isForcedDark
                  ? isActive
                    ? 'bg-[#00385D] text-white'
                    : 'border border-white/20 text-[#dce6e9] hover:border-white/50 hover:text-white'
                  : isActive
                    ? 'bg-[#00385D] text-white'
                    : 'border border-[var(--ln)] bg-[var(--bg)] text-[var(--ink)] hover:border-[#00385D]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Kartu hanya untuk galeri: 3 kolom desktop, 1 kolom HP, rasio 4:3, radius 4px, tanpa bayangan */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {visible.map((item) => (
          <figure
            key={item.id}
            data-tilt-3d
            data-tilt-deg="3.5"
            data-io="galeri-card"
            className={`tilt-3d-card home-press group flex flex-col overflow-hidden rounded-[4px] border ${
              isForcedDark
                ? 'border-white/15 bg-[#0e252c] hover:border-white/35'
                : 'border-[var(--ln)] bg-[var(--bg)] hover:border-[#00385D]'
            }`}
          >
            <span className="tilt-3d-sheen" aria-hidden="true" />
            <button
              type="button"
              onClick={() => openLightbox(item)}
              aria-label={`Perbesar foto: ${item.title}`}
              className="relative aspect-[4/3] w-full overflow-hidden bg-[#00385D] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00385D]"
            >
              <img
                src={item.src}
                alt={item.caption}
                loading="lazy"
                referrerPolicy="no-referrer"
                style={{ objectPosition: item.objectPosition || 'center' }}
                className={`h-full w-full object-cover transition-transform duration-500 ease-out ${
                  item.cropBars
                    ? 'scale-[1.18] group-hover:scale-[1.22]'
                    : 'group-hover:scale-[1.04]'
                }`}
              />
              <span
                aria-hidden="true"
                className="keep-white-well home-gallery-expand absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-[#D9DEE2] bg-white text-[#211F20] opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
              >
                <Expand size={14} className="text-[#211F20]" />
              </span>
            </button>

            <figcaption className="flex flex-1 flex-col p-4">
              <p className="home-caption text-[var(--mut)]">{item.category}</p>
              <h3 className="mt-2 text-[var(--ink-heading)]">{item.title}</h3>
              <p className="home-caption mt-2 text-[var(--mut)]">{item.caption}</p>
            </figcaption>
          </figure>
        ))}
      </div>

      {lightboxItem && (
        <div
          className={`home-modal-backdrop fixed inset-0 z-[80] flex items-center justify-center bg-[#00385D]/85 p-4 md:p-8 ${
            isClosing ? 'is-closing' : ''
          }`}
          role="dialog"
          aria-modal="true"
          aria-label={`Foto lengkap: ${lightboxItem.title}`}
          onClick={closeLightbox}
        >
          <div
            ref={lightboxRef}
            tabIndex={-1}
            className={`home-modal-dialog w-full max-w-[800px] overflow-hidden rounded-[4px] border border-[var(--ln)] bg-[var(--surface-elevated)] text-[var(--ink)] ${
              isClosing ? 'is-closing' : ''
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#00385D]">
              <img
                src={lightboxItem.src}
                alt={lightboxItem.caption}
                referrerPolicy="no-referrer"
                style={{ objectPosition: lightboxItem.objectPosition || 'center' }}
                className={`h-full w-full object-cover ${
                  lightboxItem.cropBars ? 'scale-[1.18]' : ''
                }`}
              />
              <button
                type="button"
                onClick={closeLightbox}
                aria-label="Tutup pratinjau foto"
                className="keep-white-well home-press absolute right-4 top-4 inline-flex h-11 w-11 items-center justify-center rounded-[4px] border border-[#D9DEE2] bg-white text-[#211F20] hover:bg-[#F2F4F5]"
              >
                <X size={18} />
              </button>
            </div>
            <div className="px-6 py-4">
              <p className="home-caption text-[var(--mut)]">{lightboxItem.category}</p>
              <h3 className="mt-2 text-[var(--ink-heading)]">{lightboxItem.title}</h3>
              <p className="mt-2 text-[var(--ink)]">{lightboxItem.caption}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
