import type { Metadata, Viewport } from 'next';
import './globals.css';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { PagePreloader } from '@/components/PagePreloader';
import { Providers } from '@/components/Providers';
import { OfflineIndicator } from '@/components/OfflineIndicator';
import { MobileBottomNav } from '@/components/MobileBottomNav';
import { CommandPalette } from '@/components/CommandPalette';
import { SupportChatbotWidget } from '@/components/SupportChatbotWidget';

export const viewport: Viewport = {
  themeColor: '#0E2247',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: 'SIPRAM · Sistem Informasi Praktikum Fakultas Teknik UNKRIS',
  description:
    'Registrasi, jadwal, pembayaran Midtrans, presensi QR, penilaian berjenjang, dan sertifikasi resmi Fakultas Teknik Universitas Krisnadwipayana.',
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
    <html lang="id" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('sipram-theme');var d=t==='dark';document.documentElement.dataset.theme=d?'dark':'light';}catch(e){document.documentElement.dataset.theme='light';}})();`,
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=Instrument+Sans:wght@400;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600&display=swap"
        />
      </head>
      <body className="antialiased pb-16 md:pb-0">
        <Providers>
          <PagePreloader />
          <a className="skip-link" href="#top">
            Lewati ke konten
          </a>
          <SiteHeader />
          <main>{children}</main>
          <SiteFooter />
          <MobileBottomNav />
          <CommandPalette />
          <SupportChatbotWidget />
          <OfflineIndicator />
        </Providers>
      </body>
    </html>
  );
}
