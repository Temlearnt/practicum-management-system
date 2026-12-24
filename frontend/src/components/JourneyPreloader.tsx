'use client';

import { useCallback, useEffect, useState } from 'react';

const SESSION_KEY = 'sipram-journey-loader-shown';

declare global {
  interface Window {
    __sipramPreloaded?: boolean;
  }
}

export function JourneyPreloader() {
  const [visible, setVisible] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [progress, setProgress] = useState(12);
  const [filled, setFilled] = useState(false);

  const finish = useCallback(() => {
    setProgress(100);
    setFilled(true);
    window.setTimeout(() => {
      setExiting(true);
      try {
        window.sessionStorage.setItem(SESSION_KEY, '1');
      } catch {
        // Ignore storage errors in private contexts
      }
      window.__sipramPreloaded = true;
      window.dispatchEvent(new CustomEvent('sipram:loaded'));
    }, 180);
    window.setTimeout(() => {
      setVisible(false);
    }, 920);
  }, []);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let alreadyShown = false;
    try {
      alreadyShown = window.sessionStorage.getItem(SESSION_KEY) === '1';
    } catch {
      alreadyShown = false;
    }

    if (prefersReduced || alreadyShown || window.__sipramPreloaded) {
      window.__sipramPreloaded = true;
      window.dispatchEvent(new CustomEvent('sipram:loaded'));
      setVisible(false);
      return;
    }

    setVisible(true);

    // Track real loading of hero assets only
    const heroAssets = ['/assets/sipram/LOGO_LAB_FT_640x480.png'];
    let loadedCount = 0;
    let settled = false;

    const finishOnce = () => {
      if (settled) return;
      settled = true;
      finish();
    };

    const onAssetDone = () => {
      loadedCount += 1;
      const pct = Math.min(92, Math.round(28 + (loadedCount / heroAssets.length) * 64));
      setProgress(pct);
      if (loadedCount >= heroAssets.length) {
        setFilled(true);
        window.setTimeout(finishOnce, 360);
      }
    };

    const preloaders = heroAssets.map((src) => {
      const img = new Image();
      img.onload = onAssetDone;
      img.onerror = onAssetDone;
      img.src = src;
      return img;
    });

    // Brief blueprint trace beat even if logo loads from cache immediately
    const traceTimer = window.setTimeout(() => {
      setProgress((prev) => (prev < 64 ? 64 : prev));
      setFilled(true);
    }, 450);

    // Hard 2.5s maximum duration cap
    const maxTimer = window.setTimeout(finishOnce, 2500);

    return () => {
      preloaders.forEach((img) => {
        img.onload = null;
        img.onerror = null;
      });
      window.clearTimeout(traceTimer);
      window.clearTimeout(maxTimer);
    };
  }, [finish]);

  if (!visible) return null;

  return (
    <div
      className={`jp-loader ${exiting ? 'is-exiting' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Menyiapkan laboratorium SIPRAM"
    >
      {/* Split lab doors background */}
      <div className="jp-loader-door jp-loader-door-left" aria-hidden="true">
        <div className="jp-blueprint-grid-draw" />
      </div>
      <div className="jp-loader-door jp-loader-door-right" aria-hidden="true">
        <div className="jp-blueprint-grid-draw" />
      </div>

      {/* Center traced card */}
      <div className="jp-loader-stage">
        <div className={`jp-loader-card ${filled ? 'is-filled' : ''}`} aria-hidden="true">
          <svg
            viewBox="0 0 280 176"
            className="jp-loader-card-svg"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect
              x="3"
              y="3"
              width="274"
              height="170"
              rx="12"
              stroke="#E0A526"
              strokeWidth="1.5"
              className="jp-trace-rect"
            />
            <line
              x1="20"
              y1="52"
              x2="260"
              y2="52"
              stroke="rgba(245,243,238,0.28)"
              strokeWidth="1"
              className="jp-trace-line"
            />
            <rect
              x="20"
              y="72"
              width="44"
              height="32"
              rx="4"
              stroke="#E0A526"
              strokeWidth="1.2"
              className="jp-trace-rect-fast"
            />
            <line
              x1="80"
              y1="80"
              x2="220"
              y2="80"
              stroke="rgba(245,243,238,0.35)"
              strokeWidth="2"
              className="jp-trace-line"
            />
            <line
              x1="80"
              y1="96"
              x2="180"
              y2="96"
              stroke="rgba(245,243,238,0.22)"
              strokeWidth="2"
              className="jp-trace-line"
            />
          </svg>
          <div className="jp-loader-card-fill">
            <div className="flex items-center justify-between border-b border-white/15 pb-3">
              <span className="font-mono text-[10px] font-semibold tracking-[0.16em] text-[#E0A526]">
                KARTU PRAKTIKUM
              </span>
              <span className="font-mono text-[10px] text-white/70">FT · UNKRIS</span>
            </div>
            <div className="mt-4 flex items-center gap-3">
              <div className="keep-white-well flex h-9 w-11 items-center justify-center rounded bg-white p-1">
                <img
                  src="/assets/sipram/LOGO_LAB_FT_640x480.png"
                  alt=""
                  className="h-6 w-auto object-contain"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div>
                <p className="text-[13px] font-semibold text-white">SIPRAM UNKRIS</p>
                <p className="text-[11px] text-white/65">4 Rumpun Laboratorium</p>
              </div>
            </div>
            <div className="mt-auto flex items-center justify-between pt-3 text-[10px] tracking-[0.12em] text-white/55">
              <span>ELITS · MENTRI</span>
              <span>ARSIP · FISKAL</span>
            </div>
          </div>
        </div>

        <div className="jp-loader-meta">
          <p className="text-[14px] font-medium tracking-[0.02em] text-[#F5F3EE]">
            Menyiapkan laboratorium…
          </p>
          <div className="jp-loader-track" aria-hidden="true">
            <div
              className="jp-loader-fill"
              style={{ transform: `scaleX(${Math.max(0.08, progress / 100)})` }}
            />
          </div>
          <button
            type="button"
            onClick={() => {
              try {
                window.sessionStorage.setItem(SESSION_KEY, '1');
              } catch {
                // ignore
              }
              window.__sipramPreloaded = true;
              window.dispatchEvent(new CustomEvent('sipram:loaded'));
              setExiting(true);
              window.setTimeout(() => setVisible(false), 320);
            }}
            className="mt-2 inline-flex min-h-[44px] items-center justify-center rounded border border-white/30 px-5 text-[13px] font-medium text-[#F5F3EE] transition-colors hover:border-[#E0A526] hover:text-[#E0A526] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E0A526]"
          >
            Lewati
          </button>
        </div>
      </div>
    </div>
  );
}
