'use client';

import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

export function SectionTransitions() {
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const counters = Array.from(document.querySelectorAll<HTMLElement>('[data-n]'));

    if (prefersReduced) {
      counters.forEach((el) => {
        const target = el.dataset.n;
        if (target && el.firstChild) {
          el.firstChild.textContent = target;
        }
      });
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    const lenis = new Lenis({ lerp: 0.09 });
    lenis.on('scroll', ScrollTrigger.update);

    const onTicker = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTicker);
    gsap.ticker.lagSmoothing(0);

    const anchorCleanups: Array<() => void> = [];
    document.querySelectorAll<HTMLAnchorElement>('a[href^="#"], a[href^="/#"]').forEach((anchor) => {
      const handler = (e: MouseEvent) => {
        const href = anchor.getAttribute('href') || '';
        const hash = href.startsWith('/#') ? href.slice(1) : href;
        if (!hash || hash === '#') return;
        const target = document.querySelector(hash);
        if (!target) return;
        e.preventDefault();
        lenis.scrollTo(target as HTMLElement, { offset: -72, duration: 1.1 });
      };
      anchor.addEventListener('click', handler);
      anchorCleanups.push(() => anchor.removeEventListener('click', handler));
    });

    function animateCounter(el: HTMLElement) {
      const target = Number(el.dataset.n || 0);
      if (target <= 0) return;
      const startVal = Math.max(1, Math.floor(target * 0.65));
      const start = performance.now();
      const node = el.firstChild;
      if (!node) return;
      const step = (now: number) => {
        const progress = Math.min(1, (now - start) / 700);
        const eased = 1 - Math.pow(1 - progress, 3);
        node.textContent = String(Math.round(startVal + (target - startVal) * eased));
        if (progress < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }

    let heroPlayed = false;
    let onLoaded: (() => void) | null = null;

    const ctx = gsap.context(() => {
      // Hero 3D depth settle — never hides opacity at 0 so content is always visible
      const playHero = () => {
        if (heroPlayed) return;
        heroPlayed = true;
        gsap.fromTo(
          '.hero-intro > *',
          { y: 18 },
          {
            y: 0,
            stagger: 0.07,
            duration: 0.75,
            ease: 'expo.out',
            clearProps: 'transform',
          },
        );
      };

      if (window.__sipramPreloaded) {
        playHero();
      } else {
        onLoaded = () => ctx.add(() => playHero());
        window.addEventListener('sipram:loaded', onLoaded, { once: true });
      }

      // Section 1: Sticky Feature Cards (3D tilt forward)
      gsap.utils.toArray<HTMLElement>('.feature-card-3d').forEach((card, i) => {
        gsap.fromTo(
          card,
          { y: 28, rotateX: -8, opacity: 0.45 },
          {
            y: 0,
            rotateX: 0,
            opacity: 1,
            transformOrigin: '50% 100%',
            duration: 0.8,
            delay: i * 0.05,
            ease: 'expo.out',
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: card, start: 'top 90%', once: true },
          },
        );
      });

      // Section 2: Role switcher block (subtle depth rise)
      gsap.fromTo(
        '.roles-3d-shell',
        { y: 24, rotateX: 4, opacity: 0.5 },
        {
          y: 0,
          rotateX: 0,
          opacity: 1,
          duration: 0.85,
          ease: 'expo.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: '.roles-3d-shell', start: 'top 90%', once: true },
        },
      );

      // Section 3: 4 Rumpun Lab cards (opposing subtle 3D Y-plane settle)
      gsap.utils.toArray<HTMLElement>('.lab-card-3d').forEach((card, i) => {
        gsap.fromTo(
          card,
          { y: 26, rotateY: i % 2 === 0 ? -6 : 6, opacity: 0.45 },
          {
            y: 0,
            rotateY: 0,
            opacity: 1,
            duration: 0.8,
            delay: (i % 2) * 0.08,
            ease: 'expo.out',
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: card, start: 'top 90%', once: true },
          },
        );
      });

      // Section 4: 3-Step Workflow (hinged top-edge unfold)
      gsap.utils.toArray<HTMLElement>('.step-card-3d').forEach((step, i) => {
        gsap.fromTo(
          step,
          { y: 26, rotateX: -10, opacity: 0.45 },
          {
            y: 0,
            rotateX: 0,
            opacity: 1,
            transformOrigin: '50% 0%',
            duration: 0.8,
            delay: i * 0.08,
            ease: 'expo.out',
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: step, start: 'top 90%', once: true },
          },
        );
      });

      // Section 5: Dark UNKRIS Architecture layers
      gsap.utils.toArray<HTMLElement>('.arch-layer-3d').forEach((layer, i) => {
        gsap.fromTo(
          layer,
          { x: 24, rotateY: -6, opacity: 0.45 },
          {
            x: 0,
            rotateY: 0,
            opacity: 1,
            duration: 0.8,
            delay: i * 0.08,
            ease: 'expo.out',
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: layer, start: 'top 90%', once: true },
          },
        );
      });

      // Gallery figures subtle Z-depth aperture settle
      gsap.utils.toArray<HTMLElement>('.gallery-figure').forEach((fig, i) => {
        gsap.fromTo(
          fig,
          { y: 20, scale: 0.97, rotateX: 3, opacity: 0.5 },
          {
            y: 0,
            scale: 1,
            rotateX: 0,
            opacity: 1,
            duration: 0.8,
            delay: (i % 3) * 0.07,
            ease: 'expo.out',
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: fig, start: 'top 92%', once: true },
          },
        );
      });

      // Counters
      counters.forEach((el) => {
        ScrollTrigger.create({
          trigger: el,
          start: 'top 90%',
          once: true,
          onEnter: () => animateCounter(el),
        });
      });

      ScrollTrigger.refresh();
    });

    return () => {
      if (onLoaded) {
        window.removeEventListener('sipram:loaded', onLoaded);
      }
      ctx.revert();
      lenis.destroy();
      gsap.ticker.remove(onTicker);
      anchorCleanups.forEach((fn) => fn());
    };
  }, []);

  return null;
}
