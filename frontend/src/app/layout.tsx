import type { Metadata, Viewport } from 'next';
import './globals.css';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { PagePreloader } from '@/components/PagePreloader';
import { Providers } from '@/components/Providers';
import { OfflineIndicator } from '@/components/OfflineIndicator';
import { MobileBottomNav } from '@/components/MobileBottomNav';
import { CommandPalette } from '@/components/CommandPalette';

export const viewport: Viewport = {
  themeColor: '#08243a',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: 'SIPRAM · Sistem Informasi Praktikum Fakultas Teknik UNKRIS',
  description:
    'Registrasi, jadwal, pembayaran Midtrans, presensi QR, penilaian berjenjang, dan sertifikasi PQC + Blockchain Fakultas Teknik Universitas Krisnadwipayana.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'SIPRAM',
  },
  icons: {
    apple: '/apple-touch-icon.png',
    icon: '/icon-192.png',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700;800&family=IBM+Plex+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="antialiased pb-16 md:pb-0">
        <Providers>
          <PagePreloader />
          <a className="skip-link" href="#layanan">
            Lewati ke konten
          </a>
          <SiteHeader />
          <main>{children}</main>
          <SiteFooter />
          <MobileBottomNav />
          <CommandPalette />
          <OfflineIndicator />
        </Providers>
      </body>
    </html>
  );
}
