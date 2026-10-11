import './globals.css';
import { Providers } from '@/components/Providers';
import { SiteHeader } from '@/components/SiteHeader';
import Link from 'next/link';

export const metadata = {
  title: 'SIPRAM — Portal Praktikum',
  description: 'Portal informasi, registrasi, jadwal, status, dan sertifikat praktikum.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="antialiased">
        <Providers>
          <SiteHeader />
          <main>{children}</main>
          <footer className="site-footer">
            <div className="site-footer-inner">
              <Link href="/#beranda" className="site-brand footer-brand"><span className="site-brand-mark">S</span><span>SIPRAM<span className="site-brand-dot">.</span><small>PORTAL PRAKTIKUM</small></span></Link>
              <p>Pengelolaan praktikum yang tertata, transparan, dan mudah diakses.</p>
              <div className="footer-links"><Link href="/#panduan">Panduan</Link><Link href="/cek-status">Cek status</Link><Link href="/sertifikat">Sertifikat</Link></div>
              <small>© {new Date().getFullYear()} SIPRAM</small>
            </div>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
