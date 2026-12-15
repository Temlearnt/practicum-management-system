import Link from 'next/link';
import { ArrowRight, ArrowUpRight, ChevronDown } from 'lucide-react';
import { RequirementsSwitcher } from '@/components/RequirementsSwitcher';
import { GalleryShowcase } from '@/components/GalleryShowcase';
import { SectionTransitions } from '@/components/SectionTransitions';

const features = [
  {
    category: 'Pendaftaran & Keuangan',
    num: '01',
    title: 'Registrasi & Pembayaran Midtrans',
    desc: 'Mahasiswa memilih mata praktikum aktif dan melunasi administrasi melalui Midtrans Snap, Virtual Account BNI, atau QRIS. Kartu Praktikum langsung tersedia begitu pembayaran terverifikasi.',
    meta: 'Midtrans terverifikasi · Kartu Praktikum otomatis',
    ctaHref: '/registrasi',
  },
  {
    category: 'Penjadwalan Lab',
    num: '02',
    title: 'Penjadwalan & Pembagian Ruang',
    desc: 'Lihat pembagian sesi mingguan, asisten pengampu, serta lokasi ruang laboratorium secara terbuka sebelum mengisi formulir pendaftaran.',
    meta: 'Jadwal 52 mata kuliah · 10 unit laboratorium',
    ctaHref: '/jadwal',
  },
  {
    category: 'Evaluasi Akademik',
    num: '03',
    title: 'Penilaian Terintegrasi SIMAK',
    desc: 'Kehadiran, laporan modul, dan rekap evaluasi akhir mahasiswa diproses langsung melalui sistem akademik SIMAK UNKRIS tanpa duplikasi input.',
    meta: 'Kehadiran modul · Rekap nilai SIMAK',
    ctaHref: '/cek-status',
  },
  {
    category: 'Pengesahan Resmi',
    num: '04',
    title: 'Verifikasi Berjenjang & Sertifikat',
    desc: 'Nilai diverifikasi berurutan oleh Kepala Laboratorium kemudian Dekanat sebelum sertifikat resmi diterbitkan dan dapat dicek keasliannya secara publik.',
    meta: 'Otorisasi Kalab → Dekanat · Verifikasi ID publik',
    ctaHref: '/sertifikat',
  },
];

const labClusters = [
  {
    code: 'ELITS',
    scope: 'Elektro · Informatika · SI',
    units: '3 Unit Lab',
    logo: '/assets/sipram/logoelits.png',
    alt: 'Logo Laboratorium ELITS Fakultas Teknik UNKRIS',
    description:
      'Menangani praktikum rangkaian listrik, mikrokontroler, pemrograman, basis data, dan sistem informasi.',
  },
  {
    code: 'ARSIP',
    scope: 'Arsitektur · Sipil · PWK',
    units: '3 Unit Lab',
    logo: '/assets/sipram/logoarsip.png',
    alt: 'Logo Laboratorium ARSIP Fakultas Teknik UNKRIS',
    description:
      'Menunjang studio perancangan arsitektur, mekanika tanah, uji bahan konstruksi, serta pemetaan GIS.',
  },
  {
    code: 'MENTRI',
    scope: 'Mesin · Industri',
    units: '2 Unit Lab',
    logo: '/assets/sipram/logomentri.png',
    alt: 'Logo Laboratorium MENTRI Fakultas Teknik UNKRIS',
    description:
      'Berfokus pada proses produksi, metrologi industri, termodinamika, ergonomi, dan rekayasa sistem kerja.',
  },
  {
    code: 'FISKAL',
    scope: 'Fisika · Kimia Dasar',
    units: '2 Unit Lab',
    logo: '/assets/sipram/logofisikal.png',
    alt: 'Logo Laboratorium FISKAL Fakultas Teknik UNKRIS',
    description:
      'Melayani praktikum dasar teknik lintas program studi untuk penguasaan fisika teknik dan kimia rekayasa.',
  },
];

const workflowSteps = [
  {
    num: '01',
    tag: 'Registrasi & Midtrans',
    title: 'Daftar dan lunasi administrasi',
    desc: 'Lengkapi data mahasiswa, pilih mata praktikum semester berjalan, selesaikan pembayaran via Midtrans Snap/VA BNI/QRIS, dan cetak Kartu Praktikum.',
  },
  {
    num: '02',
    tag: 'Sesi Lab & SIMAK',
    title: 'Ikuti modul hingga penilaian akhir',
    desc: 'Ikuti seluruh pertemuan modul sesuai jadwal di rumpun lab terkait hingga laporan dan nilai akhir tercatat di SIMAK UNKRIS.',
  },
  {
    num: '03',
    tag: 'Kalab → Dekanat',
    title: 'Verifikasi berjenjang dan sertifikat',
    desc: 'Berkas nilai melewati pemeriksaan Kepala Laboratorium dan pengesahan Dekanat sebelum sertifikat resmi PQC + SBT siap diverifikasi dan dicetak.',
  },
];

const architectureLayers = [
  {
    label: 'Lapisan Mahasiswa',
    title: 'Portal Terpadu & Kartu Praktikum',
    desc: 'Antarmuka pendaftaran, pemantauan pembayaran Midtrans (Snap, VA BNI, QRIS), jadwal mingguan, dan pencetakan dokumen resmi dalam satu akses.',
    variant: 'top',
  },
  {
    label: 'Lapisan Akademik & Rumpun Lab',
    title: 'Sinkronisasi Kuota Lab & Penilaian SIMAK',
    desc: 'Menghubungkan kuota 52 mata kuliah praktikum di empat rumpun laboratorium dengan rekap evaluasi dosen pengampu.',
    variant: 'accent',
  },
  {
    label: 'Lapisan Pengesahan',
    title: 'Otorisasi Berjenjang Kalab → Dekanat',
    desc: 'Setiap sertifikat dilindungi tanda tangan ML-DSA-87 (FIPS 204) dan jangkar Soulbound Token sehingga keabsahannya dapat diperiksa publik.',
    variant: 'bottom',
  },
] as const;

const faqs = [
  {
    q: 'Siapa saja yang wajib mendaftar melalui portal SIPRAM?',
    a: 'Seluruh mahasiswa aktif delapan program studi di Fakultas Teknik UNKRIS yang mengambil mata kuliah berpraktikum pada semester berjalan.',
  },
  {
    q: 'Bagaimana proses pembayaran administrasi praktikum dilakukan?',
    a: 'Setelah pendaftaran disetujui Kepala Lab, mahasiswa dapat membayar melalui Midtrans Snap, Virtual Account BNI, atau QRIS di halaman Cek Status. Kartu Praktikum aktif otomatis setelah pembayaran terkonfirmasi.',
  },
  {
    q: 'Kapan sertifikat praktikum resmi dapat diunduh atau dicetak?',
    a: 'Sertifikat aktif setelah mahasiswa menyelesaikan seluruh sesi praktikum, nilai diproses melalui SIMAK, dan diverifikasi berurutan oleh Kepala Laboratorium serta Dekanat.',
  },
  {
    q: 'Bagaimana cara memeriksa keaslian sertifikat praktikum?',
    a: 'Masukkan kode ID sertifikat atau unggah berkas sertifikat (.pdf/.png/.sipram.json) pada halaman Sertifikat untuk memverifikasi hash SHA3-256 dan tanda tangan ML-DSA-87.',
  },
];

export default function HomePage() {
  return (
    <div id="top" className="bg-white text-[#08243a]">
      {/* Hero Section with Low-Opacity Gedung Laboratorium Background */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-[#08243a]">
        <img
          src="/assets/sipram/gedung.jpg"
          alt="Gedung Laboratorium Fakultas Teknik Universitas Krisnadwipayana"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-20"
          referrerPolicy="no-referrer"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-[#08243a]/55"
          aria-hidden="true"
        />

        <div className="relative z-10 mx-auto max-w-[1160px] px-6 py-24 md:py-32">
          <div className="hero-intro mx-auto max-w-3xl text-center">
            <h1 className="font-display text-[clamp(2.25rem,4.4vw,3.75rem)] font-semibold leading-[1.08] tracking-tight text-white text-balance">
              Pusat layanan praktikum Fakultas Teknik UNKRIS.
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-200">
              Registrasi, jadwal pelaksanaan, pembayaran administrasi, dan sertifikasi praktikum
              lintas delapan program studi dalam satu portal akademik terpadu.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                href="/registrasi"
                className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-lg bg-[#e53b27] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#c82e1c]"
              >
                <span>Registrasi Sekarang</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link
                href="/jadwal"
                className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-lg border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:border-white/50 hover:bg-white/15"
              >
                Lihat Jadwal
              </Link>
              <Link
                href="/cek-status"
                className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
              >
                <span>Cek Status</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Sticky Split Features (#layanan) */}
      <section id="layanan" className="bg-white px-6 py-24">
        <div className="mx-auto grid max-w-[1160px] items-start gap-12 lg:grid-cols-[0.82fr_1.18fr]">
          <div className="lg:sticky lg:top-24">
            <h2 className="font-display text-3xl font-semibold tracking-tight text-[#08243a] sm:text-4xl text-balance">
              Dirancang untuk ketertiban akademik dari pendaftaran hingga sertifikat.
            </h2>
            <p className="mt-4 max-w-md text-base leading-relaxed text-slate-600">
              Setiap tahapan praktikum di Fakultas Teknik UNKRIS tersusun rapi dengan penanggung
              jawab yang jelas agar mahasiswa dan laboratorium memiliki rujukan data yang sama.
            </p>
          </div>

          <div className="perspective-container grid gap-4">
            {features.map((item) => (
              <article
                key={item.num}
                className="feature-card-3d rounded-xl border border-slate-200 bg-white p-6 transition-colors hover:border-slate-300 sm:p-7"
              >
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-medium text-[#e53b27]">{item.category}</span>
                  <span className="font-mono tabular-nums text-slate-400">{item.num}</span>
                </div>
                <h3 className="mt-3 font-display text-xl font-semibold tracking-tight text-[#08243a]">
                  <Link href={item.ctaHref} className="hover:underline underline-offset-4">
                    {item.title}
                  </Link>
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{item.desc}</p>
                <p className="mt-4 text-xs font-medium text-slate-500">{item.meta}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Requirements Switcher (#syarat) */}
      <section id="syarat" className="border-y border-slate-200/80 bg-[#F1F4F9] px-6 py-24">
        <div className="roles-3d-shell perspective-container mx-auto max-w-[1160px]">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-semibold tracking-tight text-[#08243a] sm:text-4xl text-balance">
              Syarat wajib untuk dapat mengikuti praktikum.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              Pastikan seluruh ketentuan akademik, administrasi, dan keselamatan laboratorium berikut
              sudah dipenuhi sebelum dan selama pelaksanaan praktikum.
            </p>
          </div>
          <RequirementsSwitcher />
        </div>
      </section>

      {/* 4 Rumpun Laboratorium (#laboratorium) */}
      <section id="laboratorium" className="bg-white px-6 py-24">
        <div className="mx-auto max-w-[1160px]">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl font-semibold tracking-tight text-[#08243a] sm:text-4xl text-balance">
                Dinaungi oleh empat rumpun laboratorium resmi Fakultas Teknik.
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-600">
                Sepuluh unit laboratorium aktif terbagi ke dalam empat rumpun untuk melayani delapan
                program studi.
              </p>
            </div>
            <Link
              href="/registrasi"
              className="text-sm font-semibold text-[#08243a] underline-offset-4 hover:text-[#e53b27] hover:underline"
            >
              Pilih praktikum per rumpun →
            </Link>
          </div>

          <div className="perspective-container mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {labClusters.map((lab) => (
              <article
                key={lab.code}
                className="lab-card-3d flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 transition-colors hover:border-slate-300"
              >
                <div>
                  <div className="flex h-20 items-center justify-center rounded-lg border border-slate-200/80 bg-[#F8FAFC] p-3">
                    <img
                      src={lab.logo}
                      alt={lab.alt}
                      className="max-h-14 w-auto object-contain"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="mt-5 flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold text-[#08243a]">{lab.code}</h3>
                    <span className="font-mono text-xs font-medium text-[#e53b27]">
                      {lab.units}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-xs text-slate-500">{lab.scope}</p>
                  <p className="mt-3 text-xs leading-relaxed text-slate-600">{lab.description}</p>
                </div>
                <div className="mt-5 border-t border-slate-100 pt-3">
                  <Link
                    href="/jadwal"
                    className="text-xs font-semibold text-[#08243a] transition-colors hover:text-[#e53b27]"
                  >
                    Lihat jadwal lab →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 3-Step Workflow (#alur-kerja) */}
      <section id="alur-kerja" className="border-t border-slate-200/80 bg-white px-6 py-24">
        <div className="mx-auto max-w-[1160px]">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-semibold tracking-tight text-[#08243a] sm:text-4xl text-balance">
              Tiga tahapan berurutan dari registrasi hingga sertifikat terbit.
            </h2>
          </div>

          <div className="perspective-container mt-12 grid gap-8 md:grid-cols-3">
            {workflowSteps.map((step) => (
              <article key={step.num} className="step-card-3d border-t border-slate-200 pt-6">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-mono text-2xl font-semibold tabular-nums text-[#08243a]">
                    {step.num}
                  </span>
                  <span className="font-mono text-xs text-slate-500">{step.tag}</span>
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-[#08243a]">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Dark UNKRIS Navy Architecture & Statistics Band (#dokumentasi) */}
      <section
        id="dokumentasi"
        className="overflow-hidden border-y border-slate-800 bg-[#08243a] px-6 py-24 text-slate-100"
      >
        <div className="mx-auto max-w-[1160px]">
          <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.05fr]">
            <div>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl text-balance">
                Satu sumber data untuk pendaftaran, nilai SIMAK, dan pengesahan sertifikat.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-300">
                SIPRAM menyatukan catatan pembayaran Midtrans (Snap, Virtual Account BNI, QRIS),
                pembagian ruang pada 10 unit laboratorium, hingga verifikasi berjenjang antara Kepala
                Laboratorium dan Dekanat Fakultas Teknik.
              </p>
              <p className="mt-5 text-xs text-slate-400">
                4 Rumpun Laboratorium · 10 Unit Lab · 8 Program Studi · Midtrans · ML-DSA-87
              </p>
            </div>

            <div className="perspective-container flex flex-col gap-3">
              {architectureLayers.map((layer) => {
                const cardStyle =
                  layer.variant === 'accent'
                    ? 'border-[#e53b27]/40 bg-[#142a40]'
                    : layer.variant === 'bottom'
                      ? 'border-slate-800 bg-[#051828]'
                      : 'border-white/15 bg-[#0d2d47]';

                const labelStyle =
                  layer.variant === 'accent'
                    ? 'text-[#ff9c90]'
                    : layer.variant === 'bottom'
                      ? 'text-slate-400'
                      : 'text-slate-300';

                return (
                  <div
                    key={layer.title}
                    className={`arch-layer-3d rounded-xl border p-5 ${cardStyle}`}
                  >
                    <p className={`text-xs font-semibold ${labelStyle}`}>{layer.label}</p>
                    <h3 className="mt-1.5 text-sm font-semibold text-white">{layer.title}</h3>
                    <p className="mt-1 text-xs text-slate-300">{layer.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-14 grid gap-6 border-t border-white/15 pt-10 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p
                className="font-display text-4xl font-semibold text-white tabular-nums"
                data-n="52"
              >
                0
              </p>
              <p className="mt-1.5 text-xs text-slate-300">Mata kuliah praktikum aktif per semester</p>
            </div>
            <div>
              <p
                className="font-display text-4xl font-semibold text-white tabular-nums"
                data-n="10"
              >
                0
              </p>
              <p className="mt-1.5 text-xs text-slate-300">Unit laboratorium di Kampus Jatiwaringin</p>
            </div>
            <div>
              <p
                className="font-display text-4xl font-semibold text-white tabular-nums"
                data-n="4"
              >
                0
              </p>
              <p className="mt-1.5 text-xs text-slate-300">Rumpun lab: ELITS, ARSIP, MENTRI, FISKAL</p>
            </div>
            <div>
              <p
                className="font-display text-4xl font-semibold text-white tabular-nums"
                data-n="8"
              >
                0
              </p>
              <p className="mt-1.5 text-xs text-slate-300">Program studi di Fakultas Teknik UNKRIS</p>
            </div>
          </div>
        </div>
      </section>

      {/* Galeri Kegiatan (#galeri) — Preserved As-Is */}
      <section id="galeri" className="mx-auto max-w-[1160px] px-6 py-24">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-[#08243a] sm:text-4xl">
              Galeri kegiatan praktikum
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Dokumentasi pelaksanaan praktikum lintas delapan program studi Fakultas Teknik.
            </p>
          </div>
        </div>
        <GalleryShowcase />
      </section>

      {/* Final CTA & FAQ Split */}
      <section className="border-t border-slate-200/80 bg-white px-6 py-24">
        <div className="mx-auto grid max-w-[1160px] items-start gap-12 lg:grid-cols-[0.85fr_1.15fr]">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-[#08243a] sm:text-4xl text-balance">
              Siap mendaftar praktikum semester ini?
            </h2>
            <p className="mt-3 max-w-md text-base leading-relaxed text-slate-600">
              Akses formulir registrasi, lihat jadwal rumpun laboratorium, atau masuk ke portal
              mahasiswa untuk memantau status berkasmu.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/registrasi"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#e53b27] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#c82e1c]"
              >
                <span>Registrasi Praktikum</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link
                href="/login"
                className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-[#08243a] transition-colors hover:border-slate-400"
              >
                Masuk ke Portal
              </Link>
            </div>
          </div>

          <div className="divide-y divide-slate-200 border-y border-slate-200">
            {faqs.map((item) => (
              <details key={item.q} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-[#08243a]">
                  <span>{item.q}</span>
                  <ChevronDown
                    size={16}
                    className="shrink-0 text-slate-500 transition-transform duration-200 group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <SectionTransitions />
    </div>
  );
}
