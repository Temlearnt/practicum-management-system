'use client';

import type { ClusterKey } from './JourneyCard';

interface JourneyClusterSceneProps {
  cluster: ClusterKey;
  accent: string;
  logo: string;
  photo: string;
  photoAlt: string;
}

export function JourneyClusterScene({
  cluster,
  accent,
  logo,
  photo,
  photoAlt,
}: JourneyClusterSceneProps) {
  return (
    <div
      className="jp-scene-stage relative aspect-[4/3] w-full overflow-hidden rounded-[8px] border border-[#0E2247]/15 bg-[#0E2247] shadow-[0_28px_64px_-24px_rgba(14,34,71,0.38)]"
      data-cluster-stage={cluster}
      data-cluster-frame
    >
      {/* Layer 1 (back): Far blueprint surface */}
      <div
        className="jp-layer jp-layer-far pointer-events-none absolute inset-0"
        data-depth="far"
        data-tilt-layer="back"
        aria-hidden="true"
      >
        <div
          className="h-full w-full opacity-55"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(245,243,238,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(245,243,238,0.12) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(circle at 75% 25%, ${accent}38 0%, rgba(14,34,71,0.18) 58%, rgba(14,34,71,0.82) 100%)`,
          }}
        />
      </div>

      {/* Layer 2 (photo + frame): Editorial macro photo with clip-path reveal */}
      <div
        className="jp-layer jp-layer-mid absolute inset-4 overflow-hidden rounded-[6px] border border-white/15 md:inset-6"
        data-depth="mid"
        data-tilt-layer="photo"
      >
        <div data-cluster-photo-wrap className="absolute inset-0 overflow-hidden">
          <img
            data-cluster-photo
            src={photo}
            alt={photoAlt}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover opacity-92"
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(135deg, rgba(14,34,71,0.34) 0%, rgba(14,34,71,0.08) 55%, rgba(14,34,71,0.62) 100%)',
            }}
            aria-hidden="true"
          />
        </div>

        {/* Layer 3 (overlay): Cluster-specific schematic SVG overlay */}
        <div
          className="pointer-events-none absolute inset-0"
          data-tilt-layer="overlay"
          aria-hidden="true"
        >
          {cluster === 'ELITS' && (
            <svg viewBox="0 0 400 300" className="h-full w-full" fill="none">
              <path
                data-elits-trace
                d="M-10 70 H100 L132 102 H260 L290 72 H420"
                stroke={accent}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                data-elits-current
                d="M-10 70 H100 L132 102 H260 L290 72 H420"
                stroke="#F5F3EE"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeDasharray="18 76"
                opacity="0.92"
              />
              <path
                data-elits-trace
                d="M-10 218 H130 L168 180 H300 L330 210 H420"
                stroke="#E0A526"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.92"
              />
              <path
                data-elits-current
                d="M-10 218 H130 L168 180 H300 L330 210 H420"
                stroke="#FFFFFF"
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray="14 68"
                opacity="0.88"
              />
              <path
                data-elits-trace
                d="M205 102 V180 M260 102 V146 H340 V250"
                stroke="#F5F3EE"
                strokeWidth="1.3"
                opacity="0.72"
              />
              <circle cx="132" cy="102" r="4.5" fill={accent} stroke="#F5F3EE" strokeWidth="1.2" />
              <circle cx="260" cy="102" r="4" fill="#E0A526" />
              <circle cx="168" cy="180" r="4" fill="#F5F3EE" />
            </svg>
          )}

          {cluster === 'MENTRI' && (
            <svg viewBox="0 0 400 300" className="h-full w-full" fill="none">
              <g data-mentri-gear-a>
                <circle cx="136" cy="158" r="56" stroke={accent} strokeWidth="6" strokeDasharray="10 8" opacity="0.92" />
                <circle cx="136" cy="158" r="42" stroke="#F5F3EE" strokeWidth="1.4" opacity="0.78" />
                <line x1="94" y1="158" x2="178" y2="158" stroke="#F5F3EE" strokeWidth="1.2" opacity="0.55" />
                <line x1="136" y1="116" x2="136" y2="200" stroke="#F5F3EE" strokeWidth="1.2" opacity="0.55" />
                <circle cx="136" cy="158" r="14" stroke={accent} strokeWidth="2.5" fill="rgba(14,34,71,0.45)" />
              </g>
              <g data-mentri-gear-b>
                <circle cx="236" cy="118" r="42" stroke="#E0A526" strokeWidth="5.5" strokeDasharray="8 6.5" opacity="0.94" />
                <circle cx="236" cy="118" r="30" stroke="#F5F3EE" strokeWidth="1.3" opacity="0.7" />
                <line x1="206" y1="118" x2="266" y2="118" stroke="#E0A526" strokeWidth="1.2" opacity="0.55" />
                <line x1="236" y1="88" x2="236" y2="148" stroke="#E0A526" strokeWidth="1.2" opacity="0.55" />
                <circle cx="236" cy="118" r="10" stroke="#E0A526" strokeWidth="2" fill="rgba(14,34,71,0.45)" />
              </g>
            </svg>
          )}

          {cluster === 'ARSIP' && (
            <div
              data-arsip-fold
              className="flex h-full w-full items-center justify-center p-6"
              style={{ perspective: '900px' }}
            >
              <svg viewBox="0 0 360 240" className="h-full w-full opacity-95" fill="none">
                <g data-arsip-blueprint style={{ transformOrigin: 'center bottom' }}>
                  <path data-arsip-stroke d="M24 198 H336" stroke="#E0A526" strokeWidth="1.8" />
                  <rect data-arsip-stroke x="44" y="62" width="120" height="136" stroke="#F5F3EE" strokeWidth="1.6" />
                  <rect data-arsip-stroke x="164" y="96" width="144" height="102" stroke={accent} strokeWidth="2.2" />
                  <line data-arsip-stroke x1="44" y1="108" x2="164" y2="108" stroke="#F5F3EE" strokeWidth="1.1" opacity="0.8" />
                  <line data-arsip-stroke x1="44" y1="154" x2="164" y2="154" stroke="#F5F3EE" strokeWidth="1.1" opacity="0.8" />
                  <line data-arsip-stroke x1="210" y1="96" x2="210" y2="198" stroke={accent} strokeWidth="1.3" opacity="0.88" />
                  <line data-arsip-stroke x1="260" y1="96" x2="260" y2="198" stroke={accent} strokeWidth="1.3" opacity="0.88" />
                  <path
                    data-arsip-stroke
                    d="M44 48 H164 M44 42 V54 M164 42 V54"
                    stroke="#F5F3EE"
                    strokeWidth="1.1"
                    opacity="0.82"
                  />
                </g>
              </svg>
            </div>
          )}

          {cluster === 'FISKAL' && (
            <svg viewBox="0 0 400 300" className="h-full w-full" fill="none">
              <g data-fiskal-pendulum>
                <line x1="115" y1="18" x2="115" y2="192" stroke="#F5F3EE" strokeWidth="1.8" />
                <circle
                  cx="115"
                  cy="198"
                  r="14"
                  stroke="#E0A526"
                  strokeWidth="2.2"
                  fill="rgba(224,165,38,0.28)"
                />
              </g>
              <g transform="translate(228, 72)">
                <defs>
                  <clipPath id="fiskal-flask-clip">
                    <path d="M36 0 H68 V64 L104 146 Q108 158 94 158 H10 Q-4 158 0 146 L36 64 Z" />
                  </clipPath>
                </defs>
                <g clipPath="url(#fiskal-flask-clip)">
                  <g data-fiskal-liquid style={{ transformOrigin: '52px 158px' }}>
                    <rect x="-6" y="34" width="116" height="128" fill={accent} fillOpacity="0.68" />
                    <line x1="-6" y1="34" x2="110" y2="34" stroke="#F5F3EE" strokeWidth="2" opacity="0.9" />
                  </g>
                </g>
                <path
                  d="M36 0 H68 V64 L104 146 Q108 158 94 158 H10 Q-4 158 0 146 L36 64 Z"
                  stroke="#F5F3EE"
                  strokeWidth="2"
                />
                <line x1="20" y1="118" x2="40" y2="118" stroke="#F5F3EE" strokeWidth="1.1" opacity="0.78" />
                <line x1="28" y1="96" x2="46" y2="96" stroke="#F5F3EE" strokeWidth="1.1" opacity="0.78" />
                <line x1="40" y1="74" x2="54" y2="74" stroke="#F5F3EE" strokeWidth="1.1" opacity="0.78" />
              </g>
            </svg>
          )}
        </div>
      </div>

      {/* Layer 4 (front): Framing markers & real cluster logo well */}
      <div
        className="jp-layer jp-layer-front pointer-events-none absolute inset-0"
        data-depth="front"
      >
        <div className="keep-white-well pointer-events-auto absolute bottom-3 left-3 flex h-11 items-center rounded-[4px] border border-[#0E2247]/15 bg-white px-3 md:bottom-4 md:left-4">
          <img
            src={logo}
            alt={`Logo Laboratorium ${cluster} Fakultas Teknik UNKRIS`}
            className="h-7 w-auto object-contain"
            referrerPolicy="no-referrer"
          />
        </div>
        <span
          aria-hidden="true"
          className="absolute right-4 top-4 h-3 w-3 border-r-2 border-t-2"
          style={{ borderColor: accent }}
        />
        <span
          aria-hidden="true"
          className="absolute bottom-4 right-4 font-mono text-[10px] font-semibold tracking-[0.14em] text-white/90"
        >
          {cluster}
        </span>
      </div>
    </div>
  );
}
