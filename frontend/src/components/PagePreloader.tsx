'use client';

import { useEffect, useState } from 'react';

declare global {
  interface Window {
    __sipramPreloaded?: boolean;
  }
}

export function PagePreloader() {
  const [count, setCount] = useState(0);
  const [done, setDone] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || window.__sipramPreloaded) {
      window.__sipramPreloaded = true;
      setCount(100);
      setDone(true);
      setHidden(true);
      window.dispatchEvent(new CustomEvent('sipram:loaded'));
      return;
    }

    let rafId = 0;
    let doneTimer: ReturnType<typeof setTimeout> | null = null;
    let hideTimer: ReturnType<typeof setTimeout> | null = null;
    let value = 0;
    let windowLoaded = document.readyState === 'complete';

    const onLoad = () => {
      windowLoaded = true;
    };
    window.addEventListener('load', onLoad, { once: true });

    const tick = () => {
      const step = windowLoaded ? 7 : Math.max(0.8, (88 - value) * 0.07);
      value = Math.min(100, value + step);
      setCount(Math.round(value));

      if (value < 100) {
        rafId = requestAnimationFrame(tick);
      } else {
        window.__sipramPreloaded = true;
        doneTimer = setTimeout(() => {
          setDone(true);
          window.dispatchEvent(new CustomEvent('sipram:loaded'));
        }, 120);
        hideTimer = setTimeout(() => {
          setHidden(true);
        }, 1020);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      if (doneTimer) clearTimeout(doneTimer);
      if (hideTimer) clearTimeout(hideTimer);
      window.removeEventListener('load', onLoad);
    };
  }, []);

  if (hidden) return null;

  return (
    <div id="ld" className={done ? 'done' : ''} aria-hidden="true">
      <div className="ld-top">
        <div className="ld-brand">
          <img
            src="/assets/sipram/LOGO_LAB_FT_640x480.png"
            alt="Logo Laboratorium Fakultas Teknik UNKRIS"
            referrerPolicy="no-referrer"
          />
          <span>FAKULTAS TEKNIK · UNIVERSITAS KRISNADWIPAYANA</span>
        </div>
        <span className="ld-tag">SIPRAM PORTAL</span>
      </div>
      <div className="ld-bottom">
        <span>memuat sipram…</span>
        <b className="mono-num">{count}</b>
      </div>
    </div>
  );
}
