'use client';

import { MOTION, getActiveLenis, getSceneScrollTarget } from '@/lib/motion';

export interface RailItem {
  id: string;
  label: string;
}

export const journeyScenes: RailItem[] = [
  { id: 'gerbang', label: 'Gerbang' },
  { id: 'tentang', label: 'SIPRAM' },
  { id: 'laboratorium-elits', label: 'ELITS' },
  { id: 'laboratorium-mentri', label: 'MENTRI' },
  { id: 'laboratorium-arsip', label: 'ARSIP' },
  { id: 'laboratorium-fiskal', label: 'FISKAL' },
  { id: 'alur-registrasi', label: 'Alur' },
  { id: 'galeri', label: 'Galeri' },
  { id: 'penutup', label: 'Penutup' },
];

/**
 * Perbarui indikator rail secara langsung di DOM agar tidak memicu React re-render per frame scroll.
 */
export function setRailActiveScene(activeId: string) {
  if (typeof document === 'undefined') return;
  document.querySelectorAll<HTMLButtonElement>('[data-rail-scene]').forEach((btn) => {
    const isActive = btn.dataset.railScene === activeId;
    btn.dataset.active = isActive ? 'true' : 'false';
    if (isActive) {
      btn.setAttribute('aria-current', 'location');
    } else {
      btn.removeAttribute('aria-current');
    }
  });
}

export function JourneyRail() {
  const handleJump = (id: string) => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia(MOTION.media.reduced).matches;
    const lenis = getActiveLenis();
    const mappedY = getSceneScrollTarget(id);

    if (mappedY !== null) {
      if (!prefersReduced && lenis) {
        lenis.scrollTo(mappedY, { duration: MOTION.dur.reveal });
      } else {
        window.scrollTo({ top: mappedY, behavior: prefersReduced ? 'auto' : 'smooth' });
      }
      return;
    }

    const el = document.getElementById(id);
    if (!el) return;
    if (!prefersReduced && lenis) {
      lenis.scrollTo(el, { duration: MOTION.dur.reveal });
    } else {
      el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
    }
  };

  return (
    <nav
      aria-label="Penunjuk adegan halaman"
      className="jp-rail fixed right-4 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-1 lg:flex"
    >
      <div className="mb-2 h-8 w-[1px] bg-[#0E2247]/20" aria-hidden="true" />
      {journeyScenes.map((scene, idx) => (
        <button
          key={scene.id}
          type="button"
          data-rail-scene={scene.id}
          data-active={idx === 0 ? 'true' : 'false'}
          aria-current={idx === 0 ? 'location' : undefined}
          onClick={() => handleJump(scene.id)}
          className="jp-rail-btn group flex min-h-[28px] items-center gap-2.5 rounded px-2 py-1 text-right text-[11px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#E0A526]"
        >
          <span className="jp-rail-label rounded-[3px] px-1.5 py-0.5 transition-opacity">
            {scene.label}
          </span>
          <span className="jp-rail-bar block h-[2px] transition-all" aria-hidden="true" />
        </button>
      ))}
      <div className="mt-2 h-8 w-[1px] bg-[#0E2247]/20" aria-hidden="true" />
    </nav>
  );
}
