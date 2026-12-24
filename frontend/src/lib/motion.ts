'use client';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Flip } from 'gsap/Flip';
import { useGSAP } from '@gsap/react';
import Lenis from 'lenis';

/**
 * Satu-satunya sumber token gerak untuk landing page 2.5D SIPRAM.
 * Dilarang menulis nilai easing, durasi, stagger, scrub, depth, atau tilt acak di luar objek ini.
 */
export const MOTION = {
  ease: {
    enter: 'expo.out',
    move: 'power3.inOut',
    scrub: 'none',
  },
  dur: {
    micro: 0.18,
    ui: 0.4,
    reveal: 0.9,
  },
  stagger: {
    text: 0.07,
    gallery: 0.08,
  },
  scrub: 1,
  depth: {
    back: 24,
    frame: 48,
    photo: 80,
    overlay: 110,
  },
  tilt: {
    max: 4,
    cardMax: 6,
  },
  gallery: {
    maxParallax: 60,
  },
  intro: {
    maxDuration: 1.6,
  },
  media: {
    desktop: '(min-width: 1024px) and (prefers-reduced-motion: no-preference)',
    tablet: '(min-width: 768px) and (max-width: 1023px) and (prefers-reduced-motion: no-preference)',
    mobile: '(max-width: 767px) and (prefers-reduced-motion: no-preference)',
    reduced: '(prefers-reduced-motion: reduce)',
    finePointer: '(pointer: fine)',
  },
} as const;

let pluginsRegistered = false;

export function registerMotionPlugins() {
  if (pluginsRegistered || typeof window === 'undefined') return;
  gsap.registerPlugin(ScrollTrigger, Flip, useGSAP);
  pluginsRegistered = true;
}

/**
 * Aktifkan will-change hanya ketika adegan aktif di viewport agar memori GPU hemat.
 */
export function setSceneWillChange(elements: ArrayLike<Element | null | undefined>, active: boolean) {
  const value = active ? 'transform, opacity' : 'auto';
  for (let i = 0; i < elements.length; i += 1) {
    const el = elements[i];
    if (el instanceof HTMLElement) {
      el.style.willChange = value;
    }
  }
}

export interface LenisController {
  lenis: Lenis;
  scrollToElement: (el: HTMLElement | null) => void;
  destroy: () => void;
}

let activeLenis: Lenis | null = null;

export function getActiveLenis(): Lenis | null {
  return activeLenis;
}

const sceneScrollTargets = new Map<string, () => number>();

export function registerSceneScrollTarget(id: string, getY: () => number) {
  sceneScrollTargets.set(id, getY);
}

export function unregisterSceneScrollTarget(id: string) {
  sceneScrollTargets.delete(id);
}

export function getSceneScrollTarget(id: string): number | null {
  const fn = sceneScrollTargets.get(id);
  return fn ? fn() : null;
}

/**
 * Satu instance Lenis tersinkron penuh ke ScrollTrigger & gsap.ticker.
 * Tanpa scroll-jacking paksa / snap paksa.
 */
export function createLenisController(): LenisController {
  const lenis = new Lenis({
    lerp: 0.1,
    smoothWheel: true,
    wheelMultiplier: 1,
    touchMultiplier: 1.2,
  });

  activeLenis = lenis;

  const onLenisScroll = () => {
    ScrollTrigger.update();
  };
  lenis.on('scroll', onLenisScroll);

  const tickerFn = (time: number) => {
    lenis.raf(time * 1000);
  };
  gsap.ticker.add(tickerFn);
  gsap.ticker.lagSmoothing(0);

  return {
    lenis,
    scrollToElement: (el: HTMLElement | null) => {
      if (!el) return;
      lenis.scrollTo(el, { duration: MOTION.dur.reveal });
    },
    destroy: () => {
      lenis.off('scroll', onLenisScroll);
      gsap.ticker.remove(tickerFn);
      lenis.destroy();
      if (activeLenis === lenis) {
        activeLenis = null;
      }
    },
  };
}
