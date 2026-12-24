'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, ChevronDown } from 'lucide-react';

interface RequirementItem {
  id: string;
  title: string;
  subtitle: string;
  verification: string;
  document: string;
  description: string;
  points: string[];
  ctaLabel: string;
  ctaHref: string;
}

const requirements: RequirementItem[] = [
  {
    id: 'akademik',
    title: 'Status Mahasiswa & KRS Aktif',
    subtitle: 'Mahasiswa aktif FT UNKRIS & prasyarat prodi',
    verification: 'SIMAK UNKRIS',
    document: 'KRS Semester Berjalan',
    description:
      'Peserta wajib berstatus mahasiswa aktif pada salah satu dari delapan program studi Fakultas Teknik UNKRIS dan telah mencantumkan mata praktikum pada KRS semester berjalan.',
    points: [
      'Terdaftar sebagai mahasiswa aktif Fakultas Teknik UNKRIS pada semester berjalan.',
      'Telah mengambil dan lulus mata kuliah prasyarat sesuai ketentuan program studi.',
      'Data NIM dan program studi sesuai dengan akun akademik pada portal SIPRAM.',
    ],
    ctaLabel: 'Masuk Akun Portal',
    ctaHref: '/login',
  },
  {
    id: 'registrasi',
    title: 'Registrasi Portal & Kuota Lab',
    subtitle: 'Pemilihan mata praktikum sebelum kuota penuh',
    verification: 'Portal SIPRAM',
    document: 'Formulir Registrasi',
    description:
      'Mahasiswa wajib mendaftarkan mata praktikum secara daring melalui menu Registrasi sebelum periode pendaftaran ditutup dan selama kuota ruang laboratorium masih tersedia.',
    points: [
      'Memilih mata praktikum aktif dari rumpun ELITS, ARSIP, MENTRI, atau FISKAL.',
      'Memeriksa kesesuaian jadwal sesi agar tidak bentrok dengan perkuliahan teori.',
      'Mengirim pengajuan pendaftaran dan memantau konfirmasi di menu Cek Status.',
    ],
    ctaLabel: 'Buka Formulir Registrasi',
    ctaHref: '/registrasi',
  },
  {
    id: 'pembayaran',
    title: 'Pembayaran Midtrans',
    subtitle: 'Snap, Virtual Account BNI & QRIS terverifikasi',
    verification: 'Midtrans Otomatis',
    document: 'Status Lunas',
    description:
      'Pendaftaran hanya dianggap sah setelah mahasiswa melunasi biaya administrasi praktikum melalui Midtrans Snap, Virtual Account BNI, atau QRIS yang diterbitkan pada portal SIPRAM.',
    points: [
      'Nominal pembayaran mengikuti ketentuan masing-masing mata praktikum terdaftar.',
      'Pembayaran tersedia via Midtrans Snap, Virtual Account BNI, maupun pindai QRIS.',
      'Status pendaftaran otomatis aktif dan Kartu Praktikum diterbitkan setelah lunas.',
    ],
    ctaLabel: 'Cek Status Pembayaran',
    ctaHref: '/cek-status',
  },
  {
    id: 'kartu',
    title: 'Kartu Praktikum & Perlengkapan Lab',
    subtitle: 'Dokumen peserta & tata tertib keselamatan',
    verification: 'Asisten Lab',
    document: 'Kartu Praktikum',
    description:
      'Setelah pembayaran terkonfirmasi, mahasiswa mencetak Kartu Praktikum dan wajib membawanya pada setiap sesi pertemuan bersama perlengkapan keselamatan kerja laboratorium.',
    points: [
      'Mencetak Kartu Praktikum sebagai bukti sah mengikuti sesi di laboratorium.',
      'Memakai jas laboratorium, sepatu tertutup, serta APD sesuai standar rumpun lab.',
      'Hadir minimal 10 menit sebelum sesi dimulai dan mematuhi tata tertib ruang.',
    ],
    ctaLabel: 'Lihat Jadwal & Ruang',
    ctaHref: '/jadwal',
  },
  {
    id: 'kelulusan',
    title: 'Kehadiran, Laporan & Nilai SIMAK',
    subtitle: 'Syarat kelulusan & penerbitan sertifikat',
    verification: 'Kalab → Dekanat',
    document: 'Sertifikat Resmi',
    description:
      'Untuk dinyatakan lulus dan berhak memperoleh sertifikat resmi, peserta wajib memenuhi batas kehadiran, menuntaskan modul laporan, dan lolos verifikasi berjenjang.',
    points: [
      'Memenuhi ketentuan kehadiran penuh pada seluruh modul praktikum semester.',
      'Menyerahkan laporan pendahuluan, lembar kerja, dan laporan akhir tepat waktu.',
      'Nilai diproses melalui SIMAK dan disahkan berurutan oleh Kalab serta Dekanat.',
    ],
    ctaLabel: 'Verifikasi Sertifikat',
    ctaHref: '/sertifikat',
  },
];

interface RequirementsSwitcherProps {
  surface?: 'auto' | 'light' | 'dark';
}

export function RequirementsSwitcher({ surface = 'auto' }: RequirementsSwitcherProps) {
  const [selectedId, setSelectedId] = useState<string>('akademik');
  const current = requirements.find((item) => item.id === selectedId) || requirements[0];
  const isForcedDark = surface === 'dark';

  return (
    <div className="mt-8">
      {/* HP: Accordion (tanpa kartu, pemisah garis 1px #D9DEE2) */}
      <div className="divide-y divide-[var(--ln)] border-y border-[var(--ln)] lg:hidden">
        {requirements.map((item, idx) => (
          <details key={item.id} open={idx === 0} className="group py-4">
            <summary className="home-press flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 py-2 text-left text-[var(--ink-heading)]">
              <span className="flex items-baseline gap-4">
                <span className="mono-num home-caption font-semibold text-[var(--mut)]">
                  {idx + 1}
                </span>
                <span className="home-item-title">{item.title}</span>
              </span>
              <ChevronDown
                size={18}
                className="home-accordion-chevron shrink-0 text-[var(--ink-heading)] group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <div className="home-accordion-body pb-2 pl-8 pt-2">
              <p className="home-caption text-[var(--mut)]">
                Verifikasi: {item.verification} · Dokumen: {item.document}
              </p>
              <p className="mt-2 text-[var(--ink)]">{item.description}</p>
              <ul className="mt-4 space-y-2">
                {item.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-2 text-[var(--ink)]">
                    <Check
                      size={16}
                      className="mt-1 shrink-0 text-[#00385D]"
                      aria-hidden="true"
                    />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
              <Link
                href={item.ctaHref}
                className="home-press home-link home-btn-text mt-4 inline-flex min-h-[44px] items-center gap-2 underline-offset-4 hover:underline"
              >
                <span>{item.ctaLabel}</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </details>
        ))}
      </div>

      {/* Desktop: Daftar kiri, penjelasan kanan (tanpa kartu, garis pemisah 1px #D9DEE2) */}
      <div className="hidden lg:grid lg:grid-cols-[0.9fr_1.3fr] lg:gap-12">
        <div
          className={`divide-y border-y ${
            isForcedDark
              ? 'divide-white/15 border-white/15'
              : 'divide-[var(--ln)] border-[var(--ln)]'
          }`}
          role="tablist"
          aria-label="Syarat peserta praktikum"
        >
          {requirements.map((item, idx) => {
            const active = item.id === selectedId;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedId(item.id)}
                className={`home-tab flex min-h-[44px] w-full items-center justify-between gap-4 border-l-2 py-4 pl-4 pr-2 text-left ${
                  active
                    ? 'border-[#00385D] bg-[var(--surface)] text-[var(--ink-heading)]'
                    : isForcedDark
                      ? 'border-transparent text-[#dce6e9] hover:text-white'
                      : 'border-transparent text-[var(--ink)] hover:bg-[var(--surface)]'
                }`}
              >
                <span className="flex items-start gap-4">
                  <span
                    className={`mono-num home-caption mt-1 font-semibold ${
                      active ? 'text-[#00385D]' : 'text-[var(--mut)]'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span className="block">
                    <span className="home-btn-text block text-[var(--ink-heading)]">
                      {item.title}
                    </span>
                    <span className="home-caption mt-2 block text-[var(--mut)]">
                      {item.subtitle}
                    </span>
                  </span>
                </span>
                <ArrowRight
                  size={16}
                  className={`shrink-0 ${active ? 'text-[#00385D]' : 'text-[var(--mut)]'}`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          className={`flex flex-col justify-between border-l pl-10 ${
            isForcedDark ? 'border-white/15 text-white' : 'border-[var(--ln)] text-[var(--ink)]'
          }`}
        >
          <div>
            <p className="home-caption text-[var(--mut)]">
              Verifikasi: {current.verification} · Dokumen: {current.document}
            </p>
            <h3 className="mt-4 text-[var(--ink-heading)]">{current.title}</h3>
            <p className="mt-4 text-[var(--ink)]">{current.description}</p>
            <ul className="mt-6 space-y-4 border-t border-[var(--ln)] pt-6">
              {current.points.map((pt) => (
                <li key={pt} className="flex items-start gap-2 text-[var(--ink)]">
                  <Check
                    size={16}
                    className="mt-1 shrink-0 text-[#00385D]"
                    aria-hidden="true"
                  />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-8">
            <Link
              href={current.ctaHref}
              className="home-press home-link home-btn-text inline-flex min-h-[44px] items-center gap-2 underline-offset-4 hover:underline"
            >
              <span>{current.ctaLabel}</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
