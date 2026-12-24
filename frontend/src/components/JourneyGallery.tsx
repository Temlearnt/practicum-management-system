'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { Expand, X } from 'lucide-react';
import { MOTION, registerMotionPlugins } from '@/lib/motion';
import { useFocusTrap } from '@/lib/useFocusTrap';

interface GalleryPhoto {
  id: string;
  src: string;
  title: string;
  caption: string;
  cluster: string;
  accent: string;
  depth: 'far' | 'mid' | 'near';
  cropBars?: boolean;
  objectPosition?: string;
}

const realLabPhotos: GalleryPhoto[] = [
  {
    id: 'prak-mes',
    src: '/assets/sipram/PrakMes.png',
    title: 'Praktikum Teknik Mesin',
    caption: 'Pengoperasian mesin frais dengan perlengkapan K3 lengkap di Laboratorium Teknik Mesin.',
    cluster: 'MENTRI',
    accent: '#B8861E',
    depth: 'near',
    objectPosition: 'center 25%',
  },
  {
    id: 'prak-ti',
    src: '/assets/sipram/PrakTi.jpg',
    title: 'Praktikum Pemrograman Web',
    caption: 'Pelaksanaan modul pemrograman web pada laboratorium komputer Teknik Informatika.',
    cluster: 'ELITS',
    accent: '#B91C2C',
    depth: 'far',
    cropBars: true,
    objectPosition: 'center 42%',
  },
  {
    id: 'prak-pwk',
    src: '/assets/sipram/Prapwk.jpg',
    title: 'Studio Perencanaan Wilayah & Kota',
    caption: 'Sesi analisis dan pemetaan tata ruang di studio Program Studi PWK.',
    cluster: 'ARSIP',
    accent: '#0E8F7B',
    depth: 'mid',
    objectPosition: 'center 45%',
  },
  {
    id: 'prak-indus',
    src: '/assets/sipram/Prakindus.png',
    title: 'Workshop Teknik Industri',
    caption: 'Kolaborasi mahasiswa pada sesi praktikum sistem kerja dan proses manufaktur.',
    cluster: 'MENTRI',
    accent: '#B8861E',
    depth: 'mid',
    objectPosition: 'center 30%',
  },
  {
    id: 'prak-ele2',
    src: '/assets/sipram/PrakEle2.jpg',
    title: 'Praktikum Teknik Elektro',
    caption: 'Pemaparan materi dan simulasi rangkaian pada laboratorium Teknik Elektro.',
    cluster: 'ELITS',
    accent: '#B91C2C',
    depth: 'near',
    cropBars: true,
    objectPosition: 'center 45%',
  },
  {
    id: 'prak-emi',
    src: '/assets/sipram/PrakEmi.jpg',
    title: 'Pelatihan & Pengabdian Masyarakat',
    caption: 'Pelatihan perangkat lunak Fakultas Teknik UNKRIS bersama mitra EMI.',
    cluster: 'FT UNKRIS',
    accent: '#0E2247',
    depth: 'far',
    objectPosition: 'center 35%',
  },
];

export function JourneyGallery() {
  const [selected, setSelected] = useState<GalleryPhoto | null>(null);
  const flipStateRef = useRef<Flip.FlipState | null>(null);
  const lightboxFrameRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const sourceRectRef = useRef<DOMRect | null>(null);

  const close = useCallback(() => {
    const prefersReduced =
      typeof window !== 'undefined' && window.matchMedia(MOTION.media.reduced).matches;
    if (prefersReduced || !lightboxFrameRef.current || !backdropRef.current) {
      setSelected(null);
      return;
    }
    const targetRect = sourceRectRef.current;
    const frameEl = lightboxFrameRef.current;
    const backdropEl = backdropRef.current;
    const tl = gsap.timeline({
      onComplete: () => {
        setSelected(null);
        sourceRectRef.current = null;
      },
    });
    if (targetRect) {
      const current = frameEl.getBoundingClientRect();
      const dx = targetRect.left + targetRect.width / 2 - (current.left + current.width / 2);
      const dy = targetRect.top + targetRect.height / 2 - (current.top + current.height / 2);
      const sx = Math.max(0.25, targetRect.width / current.width);
      const sy = Math.max(0.25, targetRect.height / current.height);
      tl.to(frameEl, { x: dx, y: dy, scaleX: sx, scaleY: sy, opacity: 0.25, duration: MOTION.dur.ui, ease: MOTION.ease.move }, 0);
    } else {
      tl.to(frameEl, { opacity: 0, scale: 0.96, duration: MOTION.dur.micro, ease: MOTION.ease.move }, 0);
    }
    tl.to(backdropEl, { opacity: 0, duration: MOTION.dur.ui, ease: MOTION.ease.move }, 0);
  }, []);

  const modalRef = useFocusTrap<HTMLDivElement>(Boolean(selected), close);

  const handleOpen = useCallback((photo: GalleryPhoto, triggerBtn: HTMLButtonElement) => {
    registerMotionPlugins();
    const imgWrap = triggerBtn.querySelector<HTMLElement>('[data-gallery-img-wrap]') || triggerBtn;
    sourceRectRef.current = imgWrap.getBoundingClientRect();
    flipStateRef.current = Flip.getState(imgWrap);
    setSelected(photo);
  }, []);

  useLayoutEffect(() => {
    if (!selected) return;
    registerMotionPlugins();
    const prefersReduced =
      typeof window !== 'undefined' && window.matchMedia(MOTION.media.reduced).matches;
    const frameEl = lightboxFrameRef.current;
    const backdropEl = backdropRef.current;
    if (!frameEl || !backdropEl) return;

    if (prefersReduced) {
      gsap.set([frameEl, backdropEl], { opacity: 1, x: 0, y: 0, scale: 1 });
      flipStateRef.current = null;
      return;
    }

    gsap.fromTo(
      backdropEl,
      { opacity: 0 },
      { opacity: 1, duration: MOTION.dur.ui, ease: MOTION.ease.enter },
    );

    if (flipStateRef.current) {
      Flip.from(flipStateRef.current, {
        targets: frameEl,
        duration: MOTION.dur.ui,
        ease: MOTION.ease.move,
        absolute: false,
        simple: true,
        clearProps: 'transform',
      });
      flipStateRef.current = null;
    } else {
      gsap.fromTo(
        frameEl,
        { opacity: 0, scale: 0.94 },
        { opacity: 1, scale: 1, duration: MOTION.dur.ui, ease: MOTION.ease.enter },
      );
    }
  }, [selected]);

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected, close]);

  return (
    <>
      <div className="jp-gallery-field grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-12 lg:gap-6">
        {realLabPhotos.map((photo, index) => {
          const spanClass =
            index === 0
              ? 'lg:col-span-5 lg:mt-0'
              : index === 1
                ? 'lg:col-span-4 lg:mt-14'
                : index === 2
                  ? 'lg:col-span-3 lg:mt-4'
                  : index === 3
                    ? 'lg:col-span-4 lg:-mt-2'
                    : index === 4
                      ? 'lg:col-span-5 lg:mt-10'
                      : 'lg:col-span-3 lg:mt-2';

          return (
            <figure
              key={photo.id}
              data-gallery-card={photo.depth}
              data-gallery-idx={index}
              className={`jp-gallery-item ${spanClass}`}
            >
              <button
                type="button"
                onClick={(e) => handleOpen(photo, e.currentTarget)}
                aria-label={`Perbesar foto: ${photo.title}`}
                className="group relative block w-full overflow-hidden rounded-[6px] border border-[#0E2247]/12 bg-[#FFFFFF] text-left transition-colors hover:border-[#0E2247]/45 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E0A526]"
              >
                <div
                  data-gallery-img-wrap
                  data-flip-id={`gallery-${photo.id}`}
                  className="relative aspect-[4/3] w-full overflow-hidden bg-[#0E2247]"
                >
                  <img
                    src={photo.src}
                    alt={photo.caption}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    style={{ objectPosition: photo.objectPosition || 'center' }}
                    className={`h-full w-full object-cover transition-transform duration-500 ease-out ${
                      photo.cropBars
                        ? 'scale-[1.18] group-hover:scale-[1.22]'
                        : 'group-hover:scale-[1.04]'
                    }`}
                  />
                  <span
                    aria-hidden="true"
                    className="keep-white-well absolute right-2.5 top-2.5 inline-flex h-9 w-9 items-center justify-center rounded-[4px] border border-[#0E2247]/15 bg-white/95 text-[#0E2247] opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                  >
                    <Expand size={15} />
                  </span>
                </div>
                <figcaption className="flex items-start justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p
                      className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em]"
                      style={{ color: photo.accent }}
                    >
                      {photo.cluster}
                    </p>
                    <h3 className="jp-heading mt-0.5 truncate text-[15px] font-semibold text-[#14171C]">
                      {photo.title}
                    </h3>
                  </div>
                </figcaption>
              </button>
            </figure>
          );
        })}
      </div>

      {selected && (
        <div
          ref={backdropRef}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#0E2247]/90 p-4 md:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={`Foto lengkap: ${selected.title}`}
          onClick={close}
        >
          <div
            ref={modalRef}
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[860px] overflow-hidden rounded-[8px] border border-white/15 bg-[#F5F3EE] text-[#14171C]"
          >
            <div
              ref={lightboxFrameRef}
              data-flip-id={`gallery-${selected.id}`}
              className="relative aspect-[4/3] w-full overflow-hidden bg-[#0E2247]"
            >
              <img
                src={selected.src}
                alt={selected.caption}
                referrerPolicy="no-referrer"
                style={{ objectPosition: selected.objectPosition || 'center' }}
                className={`h-full w-full object-cover ${selected.cropBars ? 'scale-[1.18]' : ''}`}
              />
              <button
                type="button"
                onClick={close}
                aria-label="Tutup pratinjau foto"
                className="keep-white-well absolute right-3 top-3 inline-flex h-11 w-11 items-center justify-center rounded-[4px] border border-[#0E2247]/20 bg-white text-[#14171C] hover:bg-[#F5F3EE]"
              >
                <X size={20} />
              </button>
            </div>
            <div className="flex flex-wrap items-start justify-between gap-4 px-5 py-4">
              <div>
                <p
                  className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em]"
                  style={{ color: selected.accent }}
                >
                  {selected.cluster}
                </p>
                <h3 className="jp-heading mt-1 text-[20px] font-bold text-[#0E2247]">
                  {selected.title}
                </h3>
                <p className="mt-1.5 max-w-[60ch] text-[15px] leading-relaxed text-[#14171C]/80">
                  {selected.caption}
                </p>
              </div>
              <button
                type="button"
                onClick={close}
                className="inline-flex min-h-[44px] items-center rounded-[4px] border border-[#0E2247]/25 px-4 text-[14px] font-medium text-[#0E2247] hover:bg-[#0E2247] hover:text-white"
              >
                Tutup (Esc)
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
