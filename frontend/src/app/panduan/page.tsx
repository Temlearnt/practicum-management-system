import Link from 'next/link';
import { ArrowRight, Check, ChevronDown } from 'lucide-react';

const preparationChecklist = [
  {
    title: 'Akun Portal & KRS Aktif',
    desc: 'Pastikan akun mahasiswa SIPRAM aktif dan mata kuliah berpraktikum sudah diprogramkan pada KRS semester berjalan di SIMAK UNKRIS.',
  },
  {
    title: 'Prasyarat & Kuota Laboratorium',
    desc: 'Periksa prasyarat mata kuliah program studi, ketersediaan kuota kelas, serta pembagian jadwal sesi agar tidak bentrok dengan perkuliahan teori.',
  },
  {
    title: 'Kanal Pembayaran Midtrans',
    desc: 'Siapkan akses kanal pembayaran Midtrans (Snap, Virtual Account BNI, atau QRIS e-Wallet / m-Banking) untuk melunasi biaya administrasi praktikum.',
  },
];

const steps = [
  {
    num: '01',
    title: 'Masuk atau Buat Akun Portal',
    tag: 'Portal SIPRAM',
    desc: 'Buka menu Masuk di pojok kanan atas, lalu login menggunakan email akademik dan kata sandi. Mahasiswa baru dapat mendaftarkan akun melalui tab Daftar.',
    bullets: [
      'Gunakan nama lengkap dan NIM yang sesuai dengan data SIMAK UNKRIS.',
      'Pastikan akun sudah aktif sebelum membuka formulir pendaftaran.',
    ],
    ctaLabel: 'Buka Halaman Masuk',
    ctaHref: '/login',
  },
  {
    num: '02',
    title: 'Periksa Jadwal & Pilih Mata Praktikum',
    tag: 'Registrasi Online',
    desc: 'Buka halaman Registrasi, pilih mata praktikum aktif dari daftar yang tersedia (ELITS, ARSIP, MENTRI, atau FISKAL), lalu tinjau ringkasan kuota dan biaya.',
    bullets: [
      'Cek jadwal ruang laboratorium sebelum mengonfirmasi pilihan.',
      'Kirim pengajuan pendaftaran hingga muncul konfirmasi berhasil.',
    ],
    ctaLabel: 'Buka Formulir Registrasi',
    ctaHref: '/registrasi',
  },
  {
    num: '03',
    title: 'Selesaikan Pembayaran via Midtrans',
    tag: 'Administrasi Keuangan',
    desc: 'Setelah pendaftaran disetujui Kepala Lab, buka Cek Status dan pilih metode Midtrans Snap, Virtual Account BNI, atau QRIS sesuai nominal tagihan.',
    bullets: [
      'Bayar sesuai nominal tepat yang tertera pada invoice Midtrans.',
      'Gunakan tombol Cek Status Midtrans atau tunggu webhook otomatis hingga status aktif.',
    ],
    ctaLabel: 'Pantau di Cek Status',
    ctaHref: '/cek-status',
  },
  {
    num: '04',
    title: 'Cetak Kartu Praktikum & Cek Jadwal',
    tag: 'Persiapan Sesi Lab',
    desc: 'Setelah pembayaran terverifikasi dan pendaftaran disetujui, buka menu Cek Status untuk mengunduh Kartu Praktikum serta cek menu Jadwal.',
    bullets: [
      'Bawa Kartu Praktikum dan kenakan jas laboratorium saat sesi dimulai.',
      'Hadir minimal 10 menit sebelum sesi laboratorium berlangsung.',
    ],
    ctaLabel: 'Lihat Jadwal Saya',
    ctaHref: '/jadwal',
  },
  {
    num: '05',
    title: 'Ikuti Sesi Lab & Penilaian SIMAK',
    tag: 'Pelaksanaan Modul',
    desc: 'Tuntaskan seluruh pertemuan modul bersama asisten laboratorium dan serahkan laporan praktikum agar nilai akhir diproses melalui SIMAK UNKRIS.',
    bullets: [
      'Penuhi batas kehadiran minimal yang ditetapkan rumpun laboratorium.',
      'Pastikan nilai akhir sudah direkap oleh dosen pengampu.',
    ],
    ctaLabel: 'Cek Riwayat Praktikum',
    ctaHref: '/cek-status',
  },
  {
    num: '06',
    title: 'Verifikasi Kalab–Dekanat & Sertifikat',
    tag: 'Pengesahan Resmi',
    desc: 'Nilai diverifikasi berjenjang oleh Kepala Laboratorium kemudian Dekanat Fakultas Teknik. Setelah sah, cek dan cetak sertifikat digitalmu.',
    bullets: [
      'Gunakan ID sertifikat pada halaman Sertifikat untuk mencetak atau memverifikasi.',
      'Keabsahan sertifikat dapat dicek langsung lewat tautan verifikasi publik.',
    ],
    ctaLabel: 'Cek & Cetak Sertifikat',
    ctaHref: '/sertifikat',
  },
];

const registrationFaqs = [
  {
    q: 'Apakah saya bisa melihat katalog & jadwal praktikum sebelum login?',
    a: 'Ya. Daftar mata praktikum aktif lintas 4 rumpun (ELITS, ARSIP, MENTRI, FISKAL) dan jadwal sesi umum dapat dilihat publik. Login hanya diperlukan saat mengirim pendaftaran, membayar, dan memindai presensi QR.',
  },
  {
    q: 'Bagaimana jika kuota mata praktikum yang dipilih sudah penuh?',
    a: 'Pilih sesi atau gelombang praktikum lain yang masih memiliki kuota tersedia, atau hubungi koordinator laboratorium rumpun terkait untuk penjadwalan tambahan.',
  },
  {
    q: 'Berapa lama status pembayaran Midtrans terverifikasi di portal?',
    a: 'Konfirmasi melalui Midtrans Snap, Virtual Account BNI, maupun QRIS diproses otomatis melalui webhook. Kamu juga dapat menekan tombol Cek Status Midtrans pada halaman Cek Status untuk sinkronisasi instan.',
  },
  {
    q: 'Apakah mahasiswa bisa mendaftar lebih dari satu mata praktikum sekaligus?',
    a: 'Bisa, selama seluruh mata praktikum tersebut tercantum pada KRS semester berjalan dan jadwal sesinya tidak saling bertabrakan.',
  },
];

export default function GuidePage() {
  return (
    <div className="bg-white text-[#08243a]">
      {/* Clean Page Header */}
      <section className="border-b border-slate-200/80 bg-[#08243a] px-6 py-16 text-white md:py-20">
        <div className="mx-auto max-w-[1160px]">
          <div className="max-w-3xl">
            <h1 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-5xl text-balance">
              Panduan pendaftaran praktikum Fakultas Teknik.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-200">
              Ikuti langkah-langkah resmi berikut mulai dari aktivasi akun portal, pemilihan mata
              praktikum, pelunasan via Midtrans (Snap, Virtual Account BNI, QRIS), hingga penerbitan
              sertifikat PQC.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/registrasi"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#e53b27] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#c82e1c]"
              >
                <span>Mulai Pendaftaran</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link
                href="/cek-status"
                className="inline-flex min-h-[44px] items-center rounded-lg border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:border-white/50 hover:bg-white/15"
              >
                Cek Status Saya
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Persiapan Sebelum Mendaftar */}
      <section className="border-b border-slate-200/80 bg-[#F1F4F9] px-6 py-16 md:py-20">
        <div className="mx-auto max-w-[1160px]">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-[#08243a] sm:text-3xl">
              Persiapan sebelum mendaftar
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
              Siapkan tiga hal berikut agar proses pengisian formulir dan verifikasi pembayaran
              berjalan lancar tanpa kendala administratif.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {preparationChecklist.map((item) => (
              <article
                key={item.title}
                className="rounded-xl border border-slate-200 bg-white p-6"
              >
                <div className="flex items-start gap-2.5">
                  <Check
                    size={16}
                    className="mt-1 shrink-0 text-[#e53b27]"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[#08243a]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Langkah-Langkah Pendaftaran */}
      <section className="mx-auto max-w-[1160px] px-6 py-20 md:py-24">
        <div className="grid items-start gap-12 lg:grid-cols-[0.78fr_1.22fr]">
          <div className="lg:sticky lg:top-24">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-[#08243a] sm:text-3xl text-balance">
              Enam tahap berurutan dari masuk portal sampai sertifikat terbit.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Setiap tahap terhubung langsung dengan menu terkait di portal SIPRAM. Pastikan kamu
              menyelesaikan tahap sebelumnya sebelum berlanjut ke tahap berikutnya.
            </p>
            <div className="mt-6">
              <Link
                href="/registrasi"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#08243a] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#e53b27]"
              >
                <span>Buka Formulir Registrasi</span>
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="grid gap-4">
            {steps.map((step) => (
              <article
                key={step.num}
                className="rounded-xl border border-slate-200 bg-white p-6 sm:p-7"
              >
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-medium text-[#e53b27]">{step.tag}</span>
                  <span className="font-mono tabular-nums text-slate-400">{step.num}</span>
                </div>
                <h3 className="mt-3 font-display text-xl font-semibold text-[#08243a]">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.desc}</p>
                <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-700">
                  {step.bullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-2.5">
                      <Check
                        size={15}
                        className="mt-1 shrink-0 text-[#e53b27]"
                        aria-hidden="true"
                      />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-5">
                  <Link
                    href={step.ctaHref}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#08243a] transition-colors hover:text-[#e53b27]"
                  >
                    <span>{step.ctaLabel}</span>
                    <ArrowRight size={13} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Pendaftaran */}
      <section className="border-t border-slate-200/80 bg-[#F8FAFC] px-6 py-20">
        <div className="mx-auto grid max-w-[1160px] items-start gap-12 lg:grid-cols-[0.85fr_1.15fr]">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-[#08243a] sm:text-3xl">
              Pertanyaan seputar pendaftaran
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Jawaban atas kendala umum saat melakukan pendaftaran dan pembayaran praktikum di
              portal SIPRAM.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/registrasi"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#e53b27] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#c82e1c]"
              >
                <span>Daftar Sekarang</span>
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
              <Link
                href="/jadwal"
                className="inline-flex min-h-[42px] items-center rounded-lg border border-slate-200 bg-white px-5 py-2 text-xs font-semibold text-[#08243a] transition-colors hover:border-slate-300"
              >
                Lihat Jadwal Lab
              </Link>
            </div>
          </div>

          <div className="divide-y divide-slate-200 border-y border-slate-200 bg-white px-6">
            {registrationFaqs.map((item) => (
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
    </div>
  );
}
