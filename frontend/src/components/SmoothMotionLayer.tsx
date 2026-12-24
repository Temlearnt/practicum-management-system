'use client';

import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

// Silky-smooth MotionSites-style 3D motion layer with distinct IN & OUT transitions
// on every homepage section. Uses compositor-safe transforms (zero blocky 3D meshes),
// keeps content legible if animations fail, and respects prefers-reduced-motion.
export function SmoothMotionLayer() {
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    gsap.registerPlugin(ScrollTrigger);

    // 1. Lenis inertial smooth scrolling
    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.5,
    });

    const onLenisScroll = () => ScrollTrigger.update();
    lenis.on('scroll', onLenisScroll);

    const tickerFn = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerFn);
    gsap.ticker.lagSmoothing(0);

    // 2. Hero subtle 3D pointer-parallax depth (only on fine pointers)
    const isFinePointer = window.matchMedia('(pointer: fine)').matches;
    const heroDepth = document.querySelector<HTMLElement>('[data-hero-depth]');
    const heroPlane = document.querySelector<HTMLElement>('[data-hero-plane]');

    let heroMoveHandler: ((e: PointerEvent) => void) | null = null;
    let heroLeaveHandler: (() => void) | null = null;

    if (isFinePointer && (heroDepth || heroPlane)) {
      const bgX = heroDepth
        ? gsap.quickTo(heroDepth, 'x', { duration: 0.9, ease: 'power3.out' })
        : null;
      const bgY = heroDepth
        ? gsap.quickTo(heroDepth, 'y', { duration: 0.9, ease: 'power3.out' })
        : null;
      const planeRx = heroPlane
        ? gsap.quickTo(heroPlane, 'rotationX', { duration: 0.75, ease: 'power3.out' })
        : null;
      const planeRy = heroPlane
        ? gsap.quickTo(heroPlane, 'rotationY', { duration: 0.75, ease: 'power3.out' })
        : null;

      heroMoveHandler = (e: PointerEvent) => {
        const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
        const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
        bgX?.(-nx * 14);
        bgY?.(-ny * 10);
        planeRx?.(-ny * 1.15);
        planeRy?.(nx * 1.15);
      };

      heroLeaveHandler = () => {
        bgX?.(0);
        bgY?.(0);
        planeRx?.(0);
        planeRy?.(0);
      };

      window.addEventListener('pointermove', heroMoveHandler, { passive: true });
      document.addEventListener('pointerleave', heroLeaveHandler);
    }

    // 3. Distinct smooth IN & OUT choreography for EVERY section
    const ctx = gsap.context(() => {
      // --- SECTION 1: HERO (IN on load settle + OUT scrubbed 3D recede) ---
      const playHeroIn = () => {
        const targets = document.querySelectorAll('[data-io="hero-in"]');
        if (targets.length === 0) return;
        gsap.fromTo(
          targets,
          { y: 18, rotateX: 3, transformPerspective: 1200 },
          {
            y: 0,
            rotateX: 0,
            duration: 0.75,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform',
          },
        );
      };

      if (window.__sipramPreloaded) {
        playHeroIn();
      } else {
        window.addEventListener('sipram:loaded', playHeroIn, { once: true });
      }

      if (heroDepth) {
        gsap.fromTo(
          heroDepth,
          { scale: 1.045, yPercent: 0 },
          {
            scale: 1.12,
            yPercent: 11,
            ease: 'none',
            scrollTrigger: {
              trigger: '[data-section-io="hero"]',
              start: 'top top',
              end: 'bottom top',
              scrub: 0.65,
            },
          },
        );
      }

      if (heroPlane) {
        gsap.fromTo(
          heroPlane,
          { y: 0, opacity: 1 },
          {
            y: -36,
            opacity: 0.45,
            ease: 'none',
            scrollTrigger: {
              trigger: '[data-section-io="hero"]',
              start: 'top top',
              end: 'bottom 15%',
              scrub: 0.65,
            },
          },
        );
      }

      // --- SECTION 2: RINGKASAN & TENTANG (Opposing horizontal 3D split IN / OUT) ---
      const aboutSection = document.querySelector('[data-section-io="about"]');
      if (aboutSection) {
        const aboutTl = gsap.timeline({
          scrollTrigger: {
            trigger: aboutSection,
            start: 'top 86%',
            end: 'bottom 12%',
            toggleActions: 'play reverse play reverse',
          },
        });
        aboutTl
          .fromTo(
            '[data-io="about-left"]',
            { x: -28, y: 12, rotateY: 2.5, transformPerspective: 1100, opacity: 0.25 },
            {
              x: 0,
              y: 0,
              rotateY: 0,
              opacity: 1,
              duration: 0.68,
              ease: 'power3.out',
            },
            0,
          )
          .fromTo(
            '[data-io="about-right"]',
            { x: 28, y: 12, rotateY: -2.5, transformPerspective: 1100, opacity: 0.25 },
            {
              x: 0,
              y: 0,
              rotateY: 0,
              opacity: 1,
              duration: 0.72,
              ease: 'power3.out',
            },
            0.05,
          );
      }

      // Smooth 3D photo zoom-settle scrub
      document.querySelectorAll<HTMLElement>('[data-motion-photo]').forEach((el) => {
        gsap.fromTo(
          el,
          { scale: 1.08, y: -12 },
          {
            scale: 1,
            y: 0,
            ease: 'none',
            scrollTrigger: {
              trigger: el.parentElement || el,
              start: 'top 95%',
              end: 'bottom 25%',
              scrub: 0.75,
            },
          },
        );
      });

      // --- SECTION 3: ALUR PENDAFTARAN (Staggered vertical 3D cascade IN / OUT) ---
      const alurSection = document.querySelector('[data-section-io="alur"]');
      if (alurSection) {
        const alurTl = gsap.timeline({
          scrollTrigger: {
            trigger: alurSection,
            start: 'top 86%',
            end: 'bottom 12%',
            toggleActions: 'play reverse play reverse',
          },
        });
        alurTl
          .fromTo(
            '[data-io="alur-head"]',
            { y: 20, opacity: 0.25 },
            { y: 0, opacity: 1, duration: 0.55, ease: 'power3.out' },
            0,
          )
          .fromTo(
            '[data-io="alur-step"]',
            { y: 26, rotateX: 4, transformPerspective: 1100, opacity: 0.2 },
            {
              y: 0,
              rotateX: 0,
              opacity: 1,
              duration: 0.62,
              stagger: 0.075,
              ease: 'power3.out',
            },
            0.08,
          );
      }

      // --- SECTION 4: SYARAT PESERTA (Calm vertical elevation & scale IN / OUT) ---
      const syaratSection = document.querySelector('[data-section-io="syarat"]');
      if (syaratSection) {
        const syaratTl = gsap.timeline({
          scrollTrigger: {
            trigger: syaratSection,
            start: 'top 86%',
            end: 'bottom 12%',
            toggleActions: 'play reverse play reverse',
          },
        });
        syaratTl
          .fromTo(
            '[data-io="syarat-head"]',
            { y: 18, opacity: 0.25 },
            { y: 0, opacity: 1, duration: 0.55, ease: 'power3.out' },
            0,
          )
          .fromTo(
            '[data-io="syarat-body"]',
            { y: 26, scale: 0.985, opacity: 0.25 },
            { y: 0, scale: 1, opacity: 1, duration: 0.68, ease: 'power3.out' },
            0.08,
          );
      }

      // --- SECTION 5: RUMPUN LABORATORIUM (Staggered horizontal slide IN / OUT) ---
      const labsSection = document.querySelector('[data-section-io="labs"]');
      if (labsSection) {
        const labsTl = gsap.timeline({
          scrollTrigger: {
            trigger: labsSection,
            start: 'top 86%',
            end: 'bottom 12%',
            toggleActions: 'play reverse play reverse',
          },
        });
        labsTl
          .fromTo(
            '[data-io="labs-head"]',
            { y: 18, opacity: 0.25 },
            { y: 0, opacity: 1, duration: 0.55, ease: 'power3.out' },
            0,
          )
          .fromTo(
            '[data-io="lab-row"]',
            { x: -24, opacity: 0.2 },
            {
              x: 0,
              opacity: 1,
              duration: 0.58,
              stagger: 0.075,
              ease: 'power3.out',
            },
            0.08,
          );
      }

      // --- SECTION 6: GALERI (3D perspective lift grid IN / OUT) ---
      const galeriSection = document.querySelector('[data-section-io="galeri"]');
      if (galeriSection) {
        const galeriTl = gsap.timeline({
          scrollTrigger: {
            trigger: galeriSection,
            start: 'top 86%',
            end: 'bottom 12%',
            toggleActions: 'play reverse play reverse',
          },
        });
        galeriTl
          .fromTo(
            '[data-io="galeri-head"]',
            { y: 18, opacity: 0.25 },
            { y: 0, opacity: 1, duration: 0.55, ease: 'power3.out' },
            0,
          )
          .fromTo(
            '[data-io="galeri-card"]',
            { y: 28, rotateX: 4.5, scale: 0.97, transformPerspective: 1100, opacity: 0.2 },
            {
              y: 0,
              rotateX: 0,
              scale: 1,
              opacity: 1,
              duration: 0.65,
              stagger: { each: 0.06, from: 'start' },
              ease: 'power3.out',
            },
            0.08,
          );
      }

      // --- SECTION 7: FAQ (Calm vertical settle IN / OUT) ---
      const faqSection = document.querySelector('[data-section-io="faq"]');
      if (faqSection) {
        const faqTl = gsap.timeline({
          scrollTrigger: {
            trigger: faqSection,
            start: 'top 88%',
            end: 'bottom 8%',
            toggleActions: 'play reverse play reverse',
          },
        });
        faqTl
          .fromTo(
            '[data-io="faq-head"]',
            { y: 18, opacity: 0.25 },
            { y: 0, opacity: 1, duration: 0.55, ease: 'power3.out' },
            0,
          )
          .fromTo(
            '[data-io="faq-item"]',
            { y: 20, opacity: 0.2 },
            {
              y: 0,
              opacity: 1,
              duration: 0.54,
              stagger: 0.06,
              ease: 'power3.out',
            },
            0.08,
          )
          .fromTo(
            '[data-io="faq-cta"]',
            { y: 16, opacity: 0.25 },
            { y: 0, opacity: 1, duration: 0.52, ease: 'power3.out' },
            0.22,
          );
      }
    });

    // 4. Tactile 3D tilt hover + specular sheen on [data-tilt-3d] cards
    const tiltCleanups: Array<() => void> = [];
    if (isFinePointer) {
      document.querySelectorAll<HTMLElement>('[data-tilt-3d]').forEach((card) => {
        const maxDeg = Number(card.dataset.tiltDeg || '3.5');
        const setRx = gsap.quickTo(card, 'rotationX', { duration: 0.45, ease: 'power3.out' });
        const setRy = gsap.quickTo(card, 'rotationY', { duration: 0.45, ease: 'power3.out' });
        const setY = gsap.quickTo(card, 'y', { duration: 0.45, ease: 'power3.out' });

        const onMove = (e: PointerEvent) => {
          const rect = card.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) return;
          const px = (e.clientX - rect.left) / rect.width;
          const py = (e.clientY - rect.top) / rect.height;
          card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
          card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
          setRx((0.5 - py) * maxDeg * 2);
          setRy((px - 0.5) * maxDeg * 2);
          setY(-3);
        };

        const onEnter = () => {
          card.style.setProperty('--sheen-opacity', '1');
        };

        const onLeave = () => {
          card.style.setProperty('--sheen-opacity', '0');
          setRx(0);
          setRy(0);
          setY(0);
        };

        card.addEventListener('pointermove', onMove);
        card.addEventListener('pointerenter', onEnter);
        card.addEventListener('pointerleave', onLeave);

        tiltCleanups.push(() => {
          card.removeEventListener('pointermove', onMove);
          card.removeEventListener('pointerenter', onEnter);
          card.removeEventListener('pointerleave', onLeave);
        });
      });
    }

    return () => {
      tiltCleanups.forEach((fn) => fn());
      if (heroMoveHandler) window.removeEventListener('pointermove', heroMoveHandler);
      if (heroLeaveHandler) document.removeEventListener('pointerleave', heroLeaveHandler);
      ctx.revert();
      lenis.off('scroll', onLenisScroll);
      gsap.ticker.remove(tickerFn);
      lenis.destroy();
    };
  }, []);

  return null;
}
