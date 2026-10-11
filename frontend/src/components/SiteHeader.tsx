'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Menu, X, ShieldCheck } from 'lucide-react';

const items = [
  ['Beranda', '/#beranda'],
  ['Panduan', '/#panduan'],
  ['Jadwal', '/jadwal'],
  ['Laboratorium', '/#laboratorium'],
  ['Galeri', '/#galeri'],
  ['Registrasi', '/registrasi'],
  ['Cek Status', '/cek-status'],
  ['Sertifikat', '/sertifikat'],
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/#beranda" className="site-brand" onClick={() => setOpen(false)}>
          <span className="site-brand-mark"><ShieldCheck size={21} /></span>
          <span>SIPRAM<span className="site-brand-dot">.</span><small>PORTAL PRAKTIKUM</small></span>
        </Link>
        <nav className="desktop-nav" aria-label="Navigasi utama">
          {items.map(([label, href]) => <Link key={label} href={href}>{label}</Link>)}
        </nav>
        <Link href="/login" className="nav-login">Login <span>↗</span></Link>
        <button className="mobile-menu-toggle" aria-label={open ? 'Tutup menu' : 'Buka menu'} onClick={() => setOpen(!open)}>
          {open ? <X size={21} /> : <Menu size={21} />}
        </button>
      </div>
      {open && <nav className="mobile-nav" aria-label="Navigasi seluler">
        {items.map(([label, href]) => <Link key={label} href={href} onClick={() => setOpen(false)}>{label}<span>↗</span></Link>)}
        <Link href="/login" onClick={() => setOpen(false)}>Login<span>↗</span></Link>
      </nav>}
    </header>
  );
}
