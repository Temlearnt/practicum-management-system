'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';

interface RequirementItem {
  id: string;
  title: string;
  subtitle: string;
  stage: string;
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
    stage: 'Tahap Akademik',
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
    stage: 'Tahap Pendaftaran',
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
    title: 'Pembayaran Midtrans (Snap, VA BNI & QRIS)',
    subtitle: 'Pelunasan biaya administrasi terverifikasi',
    stage: 'Tahap Keuangan',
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
    stage: 'Tahap Pelaksanaan',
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
    stage: 'Tahap Kelulusan',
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

export function RequirementsSwitcher() {
  const [selectedId, setSelectedId] = useState<string>('akademik');
  const current = requirements.find((item) => item.id === selectedId) || requirements[0];

  return (
    <div className="mt-10 grid items-start gap-6 lg:grid-cols-[0.88fr_1.32fr]">
      <div className="flex flex-col gap-2">
        {requirements.map((item) => {
          const active = item.id === selectedId;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => setSelectedId(item.id)}
              className={`flex min-h-[56px] w-full items-center justify-between rounded-xl border px-4 py-3.5 text-left transition-colors ${
                active
                  ? 'border-[#e53b27] bg-white text-[#08243a] shadow-sm'
                  : 'border-slate-200/80 bg-white/70 text-slate-700 hover:bg-white'
              }`}
            >
              <span className="block">
                <span className="block text-sm font-semibold">{item.title}</span>
                <span className="mt-0.5 block text-xs text-slate-500">{item.subtitle}</span>
              </span>
              <ArrowRight
                size={16}
                className={`shrink-0 transition-transform ${
                  active ? 'translate-x-0.5 text-[#e53b27]' : 'text-slate-400'
                }`}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>

      <div className="perspective-container">
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-left sm:p-8">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span className="font-medium text-[#e53b27]">{current.stage}</span>
            <span aria-hidden="true">·</span>
            <span>Verifikasi: {current.verification}</span>
            <span aria-hidden="true">·</span>
            <span>Dokumen: {current.document}</span>
          </div>
          <h3 className="mt-3 font-display text-2xl font-semibold tracking-tight text-[#08243a]">
            {current.title}
          </h3>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{current.description}</p>
          <ul className="mt-5 space-y-2.5 border-t border-slate-100 pt-5 text-sm leading-relaxed text-slate-700">
            {current.points.map((pt) => (
              <li key={pt} className="flex items-start gap-2.5">
                <Check
                  size={16}
                  className="mt-1 shrink-0 text-[#e53b27]"
                  aria-hidden="true"
                />
                <span>{pt}</span>
              </li>
            ))}
          </ul>
          <div className="mt-6">
            <Link
              href={current.ctaHref}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#08243a] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#e53b27]"
            >
              {current.ctaLabel} →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
