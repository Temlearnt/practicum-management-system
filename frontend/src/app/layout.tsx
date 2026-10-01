import './globals.css';
import { Providers } from '@/components/Providers';
import { Shield, Sparkles } from 'lucide-react';
import Link from 'next/link';

export const metadata = {
  title: 'PraktikumChain — Sistem Manajemen Praktikum Berbasis Blockchain',
  description: 'Digitalisasi dan transparansi praktikum perguruan tinggi: Pendaftaran, Pembayaran VA/QRIS Midtrans, Penilaian Imutabel, dan Sertifikat Soulbound Token (SBT) di Polygon Amoy.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body className="antialiased selection:bg-indigo-500/30 selection:text-indigo-200">
        <Providers>
          <header className="sticky top-0 z-50 glass-panel border-b border-white/5 backdrop-blur-xl">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
              <Link href="/" className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-sky-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
                  <Shield className="w-5 h-5 text-white" />
                </div>
                <div>
                  <span className="text-xl font-bold tracking-tight text-white flex items-center gap-1.5">
                    Praktikum<span className="text-indigo-400">Chain</span>
                    <span className="px-1.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase bg-indigo-500/20 text-indigo-300 rounded border border-indigo-500/30">Polygon</span>
                  </span>
                </div>
              </Link>

              <nav className="flex items-center space-x-6">
                <Link href="#praktikum" className="text-sm font-medium text-gray-300 hover:text-white transition">
                  Praktikum
                </Link>
                <Link href="#verifikasi" className="text-sm font-medium text-gray-300 hover:text-white transition">
                  Verifikasi Sertifikat
                </Link>
                <Link href="/verify/1" className="text-sm font-medium text-indigo-400 hover:text-indigo-300 transition">
                  Demo Verifikasi
                </Link>
                <div className="h-4 w-px bg-white/10" />
                <button
                  type="button"
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition shadow-md shadow-indigo-600/30 flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4 text-indigo-200" />
                  Hubungkan Wallet
                </button>
              </nav>
            </div>
          </header>

          <main>{children}</main>

          <footer className="border-t border-white/5 bg-[#070A11] py-12 mt-24">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-gray-400">
              <p>© 2026 PraktikumChain. Arsitektur Hybrid Polygon Amoy & Midtrans VA/QRIS.</p>
              <div className="flex items-center space-x-6">
                <span className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  Polygon Amoy Testnet (Chain ID 80002)
                </span>
              </div>
            </div>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
