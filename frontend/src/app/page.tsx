'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  Award,
  Zap,
  CheckCircle2,
  Lock,
  ArrowRight,
  ExternalLink,
  QrCode,
  Search,
  BookOpen,
  Users,
  CreditCard,
  FileCheck,
} from 'lucide-react';

const mockPracticums = [
  {
    id: '1',
    code: 'TK-301',
    name: 'Praktikum Rekayasa Bioproses',
    department: 'Teknik Kimia',
    quota: 40,
    registered: 28,
    fee: 150000,
    status: 'ACTIVE',
    credits: 2,
    lecturer: 'Dr. Andi, M.T.',
  },
  {
    id: '2',
    code: 'IF-204',
    name: 'Praktikum Struktur Data & Algoritma',
    department: 'Teknik Informatika',
    quota: 60,
    registered: 52,
    fee: 125000,
    status: 'ACTIVE',
    credits: 1,
    lecturer: 'Prof. Rahmat, Ph.D.',
  },
  {
    id: '3',
    code: 'EL-102',
    name: 'Praktikum Rangkaian Elektrik & Sensor',
    department: 'Teknik Elektro',
    quota: 35,
    registered: 35,
    fee: 175000,
    status: 'FULL',
    credits: 2,
    lecturer: 'Ir. Hendra, M.Eng.',
  },
];

export default function HomePage() {
  const router = useRouter();
  const [searchToken, setSearchToken] = useState('');
  const [selectedPracticum, setSelectedPracticum] = useState<any>(null);
  const [nim, setNim] = useState('');
  const [fullName, setFullName] = useState('');
  const [paymentStep, setPaymentStep] = useState<'form' | 'payment' | 'success'>('form');
  const [paymentMethod, setPaymentMethod] = useState<'VA' | 'QRIS'>('VA');

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchToken.trim()) {
      router.push(`/verify/${searchToken.trim()}`);
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPaymentStep('payment');
  };

  const handlePayConfirm = () => {
    setPaymentStep('success');
  };

  return (
    <div className="space-y-24 py-10">
      {/* 1. HERO SECTION */}
      <section className="relative px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto text-center pt-8">
        <div className="absolute inset-0 -z-10 flex items-center justify-center">
          <div className="w-[600px] h-[350px] bg-indigo-600/15 rounded-full blur-[140px] pointer-events-none" />
          <div className="w-[400px] h-[250px] bg-sky-500/10 rounded-full blur-[100px] pointer-events-none" />
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full glass-panel text-xs font-medium text-indigo-300 mb-6 border border-indigo-500/20">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          Polygon Amoy Testnet & Midtrans Gateway Integrated
        </div>

        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight max-w-5xl mx-auto leading-[1.15]">
          Sistem Manajemen Praktikum <br />
          <span className="gradient-text">Berbasis Blockchain</span>
        </h1>

        <p className="mt-6 text-lg sm:text-xl text-gray-300 max-w-3xl mx-auto font-normal leading-relaxed">
          Mendigitalkan dan mengamankan seluruh siklus praktikum perguruan tinggi: Pendaftaran otomatis, pembayaran VA/QRIS Midtrans terverifikasi, nilai transparan on-chain, serta penerbitan sertifikat digital <strong>Soulbound Token (SBT)</strong> yang anti-pemalsuan.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <a
            href="#praktikum"
            className="px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold transition shadow-xl shadow-indigo-600/30 flex items-center gap-2"
          >
            Daftar Praktikum Sekarang
            <ArrowRight className="w-4 h-4" />
          </a>
          <a
            href="#verifikasi"
            className="px-6 py-3.5 rounded-xl glass-panel text-gray-200 hover:text-white hover:border-indigo-500/40 font-semibold transition flex items-center gap-2"
          >
            <ShieldCheck className="w-5 h-5 text-indigo-400" />
            Cek Keaslian Sertifikat
          </a>
        </div>

        {/* METRICS STRIP */}
        <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-5xl mx-auto">
          <div className="glass-panel p-5 rounded-2xl text-left border-l-4 border-l-indigo-500">
            <div className="text-3xl font-extrabold text-white">0</div>
            <div className="text-xs text-gray-400 mt-1">Insiden Manipulasi Nilai (Immutable On-Chain)</div>
          </div>
          <div className="glass-panel p-5 rounded-2xl text-left border-l-4 border-l-sky-500">
            <div className="text-3xl font-extrabold text-white">100%</div>
            <div className="text-xs text-gray-400 mt-1">Sertifikat Terverifikasi On-Chain (SBT ERC-721)</div>
          </div>
          <div className="glass-panel p-5 rounded-2xl text-left border-l-4 border-l-teal-500">
            <div className="text-3xl font-extrabold text-white">&lt; 5 Mnt</div>
            <div className="text-xs text-gray-400 mt-1">Waktu Pendaftaran & VA/QRIS Instan</div>
          </div>
          <div className="glass-panel p-5 rounded-2xl text-left border-l-4 border-l-emerald-500">
            <div className="text-3xl font-extrabold text-white">Rp 0</div>
            <div className="text-xs text-gray-400 mt-1">Beban Gas Fee Mahasiswa (Hybrid Architecture)</div>
          </div>
        </div>
      </section>

      {/* 2. VERIFIKASI SERTIFIKAT CEPAT */}
      <section id="verifikasi" className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="glass-panel p-8 sm:p-10 rounded-3xl border border-indigo-500/30 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
            <Award className="w-48 h-48 text-indigo-400" />
          </div>

          <div className="relative z-10 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center mx-auto">
              <Search className="w-6 h-6" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              Verifikasi Sertifikat Praktikum Publik (SBT)
            </h2>
            <p className="text-gray-400 text-sm max-w-xl mx-auto">
              Perusahaan, HRD, dan Institusi dapat langsung memverifikasi keabsahan sertifikat mahasiswa tanpa perlu kontak manual ke kampus. Data ditarik langsung dari smart contract Polygon.
            </p>

            <form onSubmit={handleVerify} className="mt-6 flex flex-col sm:flex-row gap-3 max-w-xl mx-auto">
              <input
                type="text"
                placeholder="Masukkan Token ID Sertifikat (Contoh: 1)"
                value={searchToken}
                onChange={(e) => setSearchToken(e.target.value)}
                className="flex-1 px-4 py-3 rounded-xl bg-gray-900/90 border border-gray-700 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500 text-sm"
              />
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20"
              >
                Verifikasi On-Chain
              </button>
            </form>

            <div className="pt-2">
              <Link href="/verify/1" className="text-xs text-indigo-400 hover:underline">
                → Coba lihat contoh sertifikat terverifikasi (Token ID #1)
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3. DAFTAR PRAKTIKUM TERSEDIA */}
      <section id="praktikum" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">Pendaftaran Terbuka</span>
            <h2 className="text-3xl font-bold text-white mt-1">Daftar Praktikum Semester Ini</h2>
            <p className="text-gray-400 text-sm mt-1">Pilih praktikum dan selesaikan pembayaran otomatis via Midtrans Virtual Account / QRIS</p>
          </div>
          <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-lg border border-emerald-500/20">
            <CheckCircle2 className="w-4 h-4" />
            Kuotasi & Data Sinkron dengan Smart Contract
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {mockPracticums.map((p) => {
            const isFull = p.registered >= p.quota;
            return (
              <div
                key={p.id}
                className="glass-panel glass-panel-hover rounded-2xl p-6 flex flex-col justify-between border border-white/5"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 text-xs font-mono font-semibold text-indigo-300 bg-indigo-500/10 rounded-md border border-indigo-500/20">
                      {p.code}
                    </span>
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                        isFull
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      }`}
                    >
                      {isFull ? 'Kuota Penuh' : 'Tersedia'}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-white mt-4">{p.name}</h3>
                  <p className="text-xs text-gray-400 mt-1">{p.department} • {p.credits} SKS</p>
                  <p className="text-xs text-gray-500 mt-0.5">Dosen: {p.lecturer}</p>

                  <div className="mt-6 space-y-2">
                    <div className="flex justify-between text-xs text-gray-400">
                      <span>Sisa Kuota:</span>
                      <span className="font-semibold text-white">{p.quota - p.registered} dari {p.quota} kursi</span>
                    </div>
                    <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-500 rounded-full"
                        style={{ width: `${(p.registered / p.quota) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-white/5 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] text-gray-400">Biaya Praktikum:</div>
                    <div className="text-base font-bold text-white">
                      Rp {p.fee.toLocaleString('id-ID')}
                    </div>
                  </div>
                  <button
                    disabled={isFull}
                    onClick={() => {
                      setSelectedPracticum(p);
                      setPaymentStep('form');
                    }}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
                      isFull
                        ? 'bg-gray-800 text-gray-500 cursor-not-allowed'
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/20'
                    }`}
                  >
                    {isFull ? 'Penuh' : 'Daftar Sekarang'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. MODAL PENDAFTARAN & MIDTRANS PAYMENT SIMULATOR */}
      {selectedPracticum && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#111827] border border-gray-700 w-full max-w-lg rounded-3xl p-6 sm:p-8 relative shadow-2xl">
            <button
              onClick={() => setSelectedPracticum(null)}
              className="absolute top-5 right-5 text-gray-400 hover:text-white"
            >
              ✕
            </button>

            {paymentStep === 'form' && (
              <div>
                <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider">Langkah 1/2</span>
                <h3 className="text-xl font-bold text-white mt-1">Formulir Pendaftaran Praktikum</h3>
                <p className="text-xs text-gray-400 mt-1">{selectedPracticum.name} ({selectedPracticum.code})</p>

                <form onSubmit={handleRegisterSubmit} className="mt-6 space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-300 mb-1">Nomor Induk Mahasiswa (NIM)</label>
                    <input
                      required
                      type="text"
                      placeholder="Contoh: 2110511045"
                      value={nim}
                      onChange={(e) => setNim(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-gray-900 border border-gray-700 text-white text-sm focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-300 mb-1">Nama Lengkap</label>
                    <input
                      required
                      type="text"
                      placeholder="Contoh: Budi Santoso"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-gray-900 border border-gray-700 text-white text-sm focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-300 flex items-start gap-2">
                    <Lock className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>Data diri Anda akan di-hash secara kriptografis dan disimpan on-chain untuk menjamin keaslian data.</span>
                  </div>

                  <div className="pt-4 flex justify-between items-center">
                    <div>
                      <span className="text-xs text-gray-400">Total Biaya:</span>
                      <div className="text-lg font-bold text-white">Rp {selectedPracticum.fee.toLocaleString('id-ID')}</div>
                    </div>
                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition shadow-lg shadow-indigo-600/20"
                    >
                      Lanjut ke Pembayaran →
                    </button>
                  </div>
                </form>
              </div>
            )}

            {paymentStep === 'payment' && (
              <div>
                <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider">Langkah 2/2</span>
                <h3 className="text-xl font-bold text-white mt-1">Pembayaran Midtrans Gateway</h3>
                <p className="text-xs text-gray-400 mt-1">Silakan pilih metode pembayaran otomatis</p>

                <div className="mt-4 flex gap-2">
                  <button
                    onClick={() => setPaymentMethod('VA')}
                    className={`flex-1 py-2.5 rounded-xl border text-xs font-medium transition ${
                      paymentMethod === 'VA'
                        ? 'bg-indigo-600/20 border-indigo-500 text-white'
                        : 'border-gray-700 text-gray-400 hover:text-white'
                    }`}
                  >
                    BCA / Mandiri VA
                  </button>
                  <button
                    onClick={() => setPaymentMethod('QRIS')}
                    className={`flex-1 py-2.5 rounded-xl border text-xs font-medium transition ${
                      paymentMethod === 'QRIS'
                        ? 'bg-indigo-600/20 border-indigo-500 text-white'
                        : 'border-gray-700 text-gray-400 hover:text-white'
                    }`}
                  >
                    QRIS (GoPay/OVO/ShopeePay)
                  </button>
                </div>

                <div className="mt-6 p-5 rounded-2xl bg-gray-900 border border-gray-800 text-center">
                  {paymentMethod === 'VA' ? (
                    <div>
                      <div className="text-xs text-gray-400">Nomor Virtual Account Midtrans:</div>
                      <div className="text-2xl font-mono font-bold text-indigo-300 mt-1 tracking-wider">
                        80777 0821 1051 1045
                      </div>
                      <div className="text-[11px] text-gray-500 mt-2">Batas waktu bayar: 24 Jam</div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center">
                      <div className="w-40 h-40 bg-white rounded-xl p-2 flex items-center justify-center">
                        <QrCode className="w-36 h-36 text-black" />
                      </div>
                      <div className="text-xs text-gray-400 mt-2">Pindai dengan aplikasi m-Banking atau E-Wallet</div>
                    </div>
                  )}
                </div>

                <div className="mt-6 flex justify-between items-center">
                  <button
                    onClick={() => setPaymentStep('form')}
                    className="text-xs text-gray-400 hover:text-white"
                  >
                    ← Kembali
                  </button>
                  <button
                    onClick={handlePayConfirm}
                    className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition shadow-lg shadow-emerald-600/20 flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Simulasi Bayar Berhasil
                  </button>
                </div>
              </div>
            )}

            {paymentStep === 'success' && (
              <div className="text-center py-6 space-y-4">
                <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-bold text-white">Pembayaran Dikonfirmasi!</h3>
                <p className="text-xs text-gray-300 max-w-sm mx-auto">
                  Webhook Midtrans berhasil diverifikasi. Smart contract <strong>RegistrationManager</strong> telah mengupdate status pendaftaran Anda menjadi <strong>PAID</strong> on-chain.
                </p>
                <div className="p-3 bg-gray-900 rounded-xl text-left font-mono text-[11px] text-gray-400 border border-gray-800">
                  <div>txHash: 0x8f2a9c14e7b89d41c8f1...</div>
                  <div>Status: On-Chain Confirmed (Polygon Amoy)</div>
                </div>
                <button
                  onClick={() => setSelectedPracticum(null)}
                  className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition"
                >
                  Tutup & Kembali ke Beranda
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. ARSITEKTUR HYBRID BLOCKCHAIN + MIDTRANS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">Teknologi Mutakhir</span>
          <h2 className="text-3xl font-bold text-white mt-1">Mengapa Arsitektur Hybrid?</h2>
          <p className="text-gray-400 text-sm mt-2">
            Menggabungkan keunggulan blockchain untuk transparansi dengan kemudahan database dan gateway pembayaran lokal Indonesia.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass-panel p-6 rounded-2xl border border-white/5 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-white">Anti-Manipulasi Nilai</h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Komponen nilai pretest, laporan, dan ujian dihitung otomatis oleh Smart Contract GradeRegistry. Dosen & Asisten tidak bisa mengubah nilai di belakang tanpa jejak audit on-chain.
            </p>
          </div>

          <div className="glass-panel p-6 rounded-2xl border border-white/5 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/10 text-sky-400 flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-white">Pembayaran Mudah (Midtrans)</h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Mahasiswa membayar dengan Rupiah via Virtual Account BCA/Mandiri/BRI atau QRIS e-wallet. Operator backend mengupdate status on-chain dengan signature verifikasi yang aman.
            </p>
          </div>

          <div className="glass-panel p-6 rounded-2xl border border-white/5 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-teal-500/10 text-teal-400 flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-white">Sertifikat Soulbound (SBT)</h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Sertifikat diterbitkan sebagai ERC-721 Soulbound Token yang tidak bisa dipindahtangankan atau dijual. Metadata dan bukti laporan tersimpan abadi di jaringan IPFS Pinata.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
