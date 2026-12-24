'use client';

import { forwardRef } from 'react';
import { Award, ShieldCheck } from 'lucide-react';

export type ClusterKey = 'ELITS' | 'MENTRI' | 'ARSIP' | 'FISKAL';

export interface JourneyCardProps {
  stamps: Record<ClusterKey, boolean>;
}

const stampMeta: Array<{ key: ClusterKey; label: string; color: string }> = [
  { key: 'ELITS', label: 'ELITS', color: '#B91C2C' },
  { key: 'MENTRI', label: 'MENTRI', color: '#B8861E' },
  { key: 'ARSIP', label: 'ARSIP', color: '#0E8F7B' },
  { key: 'FISKAL', label: 'FISKAL', color: '#2F6346' },
];

/**
 * Satu-satunya instance DOM kartu praktikum di seluruh halaman.
 * Mode 'full' menampilkan kartu 2.5D lengkap (depan: kartu, belakang: sertifikat).
 * Mode 'badge' menampilkan indikator ringkas saat adegan tidak memiliki slot kosong aman.
 */
export const JourneyCard = forwardRef<HTMLDivElement, JourneyCardProps>(
  function JourneyCard({ stamps }, ref) {
    const earnedCount = stampMeta.filter((s) => stamps[s.key]).length;

    return (
      <div className="jp-card-rig" aria-hidden="true">
        {/* Badge ringkas (tampil otomatis lewat CSS saat host ber-atribut data-card-mode="badge") */}
        <div className="jp-card-badge-shell">
          <div className="flex items-center gap-2 rounded-[4px] border border-[#E0A526]/45 bg-[#0E2247]/95 px-2.5 py-1.5 text-[#F5F3EE] shadow-[0_10px_24px_-10px_rgba(14,34,71,0.5)]">
            <div className="flex items-center gap-1" aria-hidden="true">
              {stampMeta.map((stamp) => (
                <span
                  key={stamp.key}
                  className="h-2 w-2 rounded-[1px] border border-white/25 transition-colors"
                  style={{
                    backgroundColor: stamps[stamp.key] ? stamp.color : 'rgba(245,243,238,0.16)',
                  }}
                />
              ))}
            </div>
            <span className="font-mono text-[10px] font-semibold tabular-nums tracking-[0.08em]">
              KARTU {earnedCount}/4
            </span>
          </div>
        </div>

        {/* Kartu 2.5D Penuh (tampil saat host ber-atribut data-card-mode="full") */}
        <div className="jp-card-full-shell">
          <div className="jp-card-shadow" data-card-shadow />
          <div ref={ref} className="jp-card-3d" data-guide-card>
            {/* FRONT FACE: Kartu Praktikum */}
            <div className="jp-card-face jp-card-front">
              <div className="jp-card-blueprint-lines" aria-hidden="true" />
              <div className="relative z-10 flex h-full flex-col justify-between p-4">
                <div className="flex items-start justify-between border-b border-white/15 pb-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="keep-white-well flex h-8 w-10 items-center justify-center rounded-[4px] bg-white p-1">
                      <img
                        src="/assets/sipram/LOGO_LAB_FT_640x480.png"
                        alt=""
                        className="h-5 w-auto object-contain"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div>
                      <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-[#E0A526]">
                        Kartu Praktikum
                      </p>
                      <p className="jp-heading text-[13px] font-bold leading-tight text-white">
                        SIPRAM · FT UNKRIS
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-[9px] tracking-[0.12em] text-white/60">
                    2026
                  </span>
                </div>

                {/* Card identity */}
                <div className="my-auto py-2">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-11 items-center justify-center rounded-[4px] border border-[#E0A526]/60 bg-[#E0A526]/10">
                      <div className="grid grid-cols-3 gap-0.5">
                        {Array.from({ length: 6 }).map((_, idx) => (
                          <span key={idx} className="h-1.5 w-1.5 rounded-[1px] bg-[#E0A526]/80" />
                        ))}
                      </div>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[9px] uppercase tracking-[0.1em] text-white/55">
                        Pemegang Kartu
                      </p>
                      <p className="truncate text-[12px] font-semibold text-white">
                        Mahasiswa Aktif FT
                      </p>
                      <p className="font-mono text-[9px] text-white/65">
                        8 Program Studi · 10 Lab
                      </p>
                    </div>
                  </div>
                </div>

                {/* 4 Lab Cluster Stamp Slots */}
                <div className="border-t border-white/15 pt-2">
                  <div className="mb-1 flex items-center justify-between text-[8px] uppercase tracking-[0.14em] text-white/55">
                    <span>Stempel Rumpun Lab</span>
                    <span className="font-mono tabular-nums text-[#E0A526]">
                      {earnedCount}/4
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {stampMeta.map((stamp) => {
                      const active = stamps[stamp.key];
                      return (
                        <div
                          key={stamp.key}
                          data-stamp={stamp.key}
                          style={{
                            borderColor: active ? stamp.color : 'rgba(245,243,238,0.22)',
                            backgroundColor: active ? `${stamp.color}26` : 'transparent',
                            color: active ? '#FFFFFF' : 'rgba(245,243,238,0.48)',
                          }}
                          className={`jp-stamp-slot flex h-7 items-center justify-center rounded-[3px] border text-[7.5px] font-bold tracking-[0.06em] ${
                            active ? 'is-stamped' : ''
                          }`}
                        >
                          {stamp.label}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* BACK FACE: Sertifikat Praktikum Resmi + single light sheen sweep */}
            <div className="jp-card-face jp-card-back">
              <div
                data-card-sheen
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20"
                style={{
                  background:
                    'linear-gradient(115deg, rgba(255,255,255,0) 32%, rgba(224,165,38,0.34) 48%, rgba(255,255,255,0.6) 52%, rgba(255,255,255,0) 68%)',
                  opacity: 0,
                }}
              />
              <div className="relative z-10 flex h-full flex-col justify-between border border-[#E0A526]/70 p-4">
                <div className="flex items-start justify-between border-b border-[#0E2247]/15 pb-2">
                  <div>
                    <p className="font-mono text-[8.5px] font-semibold uppercase tracking-[0.16em] text-[#0E2247]/70">
                      Sertifikat Resmi
                    </p>
                    <p className="jp-heading text-[14px] font-bold leading-tight text-[#0E2247]">
                      Fakultas Teknik UNKRIS
                    </p>
                  </div>
                  <div className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E0A526] bg-[#E0A526]/15 text-[#8A5B00]">
                    <Award size={14} aria-hidden="true" />
                  </div>
                </div>

                <div className="my-auto py-1.5 text-center">
                  <p className="text-[9px] uppercase tracking-[0.14em] text-[#14171C]/60">
                    Dinyatakan Telah Menyelesaikan
                  </p>
                  <p className="jp-heading mt-1 text-[14.5px] font-bold text-[#0E2247]">
                    Seluruh Rangkaian Praktikum
                  </p>
                  <div className="mx-auto mt-2 inline-flex items-center gap-1.5 border-y border-[#0E2247]/15 px-2.5 py-1 text-[9.5px] font-semibold text-[#0E2247]">
                    <ShieldCheck size={12} className="text-[#0E8F7B]" aria-hidden="true" />
                    <span>Terverifikasi Kalab &amp; Dekanat</span>
                  </div>
                </div>

                <div className="flex items-end justify-between border-t border-[#0E2247]/15 pt-2 text-[8.5px] text-[#14171C]/65">
                  <div>
                    <p className="font-mono font-semibold text-[#0E2247]">SIPRAM · 2026</p>
                    <p>Nilai terintegrasi SIMAK</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-[#0E2247]">Verifikasi Daring</p>
                    <p className="font-mono">/sertifikat</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  },
);
