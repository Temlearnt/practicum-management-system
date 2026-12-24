'use client';

import { useEffect, useRef } from 'react';

// Smooth, high-DPI anti-aliased Bezier ribbon field for the Hero backdrop.
// Pure fluid mathematical curves — no blocky/low-poly 3D meshes.
export function HeroSilkMotion() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let rafId = 0;
    let isVisible = true;
    let isTabActive = !document.hidden;
    let width = 0;
    let height = 0;
    let time = 0;

    // Damped pointer coordinates in [-1, 1]
    const target = { x: 0, y: 0 };
    const pointer = { x: 0, y: 0 };
    let scrollProgress = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      target.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      target.y = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    };

    const handlePointerLeave = () => {
      target.x = 0;
      target.y = 0;
    };

    const handleScroll = () => {
      const maxH = Math.max(1, canvas.parentElement?.offsetHeight || window.innerHeight);
      scrollProgress = Math.min(1.5, Math.max(0, window.scrollY / maxH));
    };

    const handleVisibility = () => {
      isTabActive = !document.hidden;
      if (isTabActive && isVisible && !rafId) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        if (isVisible && isTabActive && !rafId) {
          rafId = window.requestAnimationFrame(draw);
        }
      },
      { threshold: 0.02 },
    );
    if (canvas.parentElement) {
      observer.observe(canvas.parentElement);
    }

    const drawRibbon = (
      bandIndex: number,
      totalBands: number,
      t: number,
      px: number,
      py: number,
      scrollP: number,
    ) => {
      const depth = bandIndex / Math.max(1, totalBands - 1);
      const baseY =
        height * (0.22 + depth * 0.52) +
        py * (18 + depth * 28) -
        scrollP * (26 + depth * 44);
      const amp = 26 + Math.sin(depth * Math.PI) * 34;
      const freq = 0.0022 + depth * 0.00055;
      const phase = t * (0.26 + depth * 0.08) + bandIndex * 0.58 + px * 0.85;
      const alpha = 0.045 + Math.sin(depth * Math.PI) * 0.095;

      // Subtle architectural wave line
      ctx.beginPath();
      const step = Math.max(14, Math.floor(width / 64));
      let prevX = -step;
      let prevY =
        baseY +
        Math.sin(prevX * freq + phase) * amp +
        Math.cos(prevX * freq * 0.45 - phase * 0.65) * (amp * 0.48);
      ctx.moveTo(prevX, prevY);

      for (let x = 0; x <= width + step; x += step) {
        const y =
          baseY +
          Math.sin(x * freq + phase) * amp +
          Math.cos(x * freq * 0.45 - phase * 0.65) * (amp * 0.48) +
          Math.sin(x * 0.0009 + px * 1.1) * (py * 16);
        const midX = (prevX + x) * 0.5;
        const midY = (prevY + y) * 0.5;
        ctx.quadraticCurveTo(prevX, prevY, midX, midY);
        prevX = x;
        prevY = y;
      }

      ctx.strokeStyle =
        bandIndex % 3 === 0
          ? `rgba(255, 255, 255, ${(alpha * 1.25).toFixed(3)})`
          : `rgba(159, 196, 223, ${alpha.toFixed(3)})`;
      ctx.lineWidth = bandIndex % 4 === 0 ? 1.5 : 1;
      ctx.stroke();

      // Subtle filled silk ribbon under key bands for smooth 3D volume illusion
      if (bandIndex % 3 === 1) {
        ctx.lineTo(width + step, baseY + 120);
        ctx.lineTo(-step, baseY + 120);
        ctx.closePath();
        ctx.fillStyle = `rgba(159, 196, 223, ${(alpha * 0.24).toFixed(3)})`;
        ctx.fill();
      }
    };

    const draw = () => {
      if (!isVisible || !isTabActive) {
        rafId = 0;
        return;
      }

      // Smooth damped inertia
      pointer.x += (target.x - pointer.x) * 0.045;
      pointer.y += (target.y - pointer.y) * 0.045;
      time += 0.016;

      ctx.clearRect(0, 0, width, height);

      const totalBands = 14;
      for (let i = 0; i < totalBands; i += 1) {
        drawRibbon(i, totalBands, time, pointer.x, pointer.y, scrollProgress);
      }

      rafId = window.requestAnimationFrame(draw);
    };

    resize();
    handleScroll();
    rafId = window.requestAnimationFrame(draw);

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeave);
    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerleave', handlePointerLeave);
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[1] h-full w-full"
    />
  );
}
