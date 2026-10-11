'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowRight, ArrowUpRight, Award, BookOpen, CalendarDays, CheckCircle2, FlaskConical, GraduationCap, Microscope, ShieldCheck, Sparkles } from 'lucide-react';

const guides = [
  { no: '01', icon: BookOpen, title: 'Pahami persyaratan', text: 'Baca panduan, prasyarat, dan tata tertib sebelum memilih mata praktikum.' },
  { no: '02', icon: CalendarDays, title: 'Pilih jadwal', text: 'Periksa periode pendaftaran dan jadwal sesi melalui akun mahasiswa.' },
  { no: '03', icon: CheckCircle2, title: 'Daftar & pantau', text: 'Kirim pendaftaran, ikuti proses persetujuan, lalu pantau statusnya.' },
];

const labs = [
  { icon: FlaskConical, name: 'Eksperimen terarah', tag: 'PRAKTIK LANGSUNG', text: 'Pelajari konsep melalui percobaan, pengamatan, dan pencatatan hasil yang terstruktur.' },
  { icon: Microscope, name: 'Fasilitas terkelola', tag: 'RUANG LABORATORIUM', text: 'Informasi ruang, peralatan, dan kebutuhan keselamatan tersedia sebelum sesi dimulai.' },
  { icon: GraduationCap, name: 'Belajar kolaboratif', tag: 'DIBIMBING PENGAJAR', text: 'Kerjakan modul bersama kelompok dengan arahan dosen dan asisten laboratorium.' },
];

export default function HomePage() {
  const [progress, setProgress] = useState(0);
  const [showLoader, setShowLoader] = useState(true);

  useEffect(() => {
    let current = 0;
    const timer = window.setInterval(() => {
      current = Math.min(current + 4, 100);
      setProgress(current);
      if (current === 100) {
        window.clearInterval(timer);
        window.setTimeout(() => setShowLoader(false), 180);
      }
    }, 18);
    const sections = document.querySelectorAll<HTMLElement>('.reveal-on-scroll');
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    }), { threshold: 0.12 });
    sections.forEach((section) => observer.observe(section));
    return () => { window.clearInterval(timer); observer.disconnect(); };
  }, []);

  return (
    <>
      {showLoader && <div className="page-loader" aria-label={`Memuat ${progress}%`}><div className="loader-brand">SIPRAM<span>.</span></div><div className="loader-track"><div style={{ width: `${progress}%` }} /></div><div className="loader-number">{progress}<span>%</span></div></div>}
      <div className="portal-page">
        <section id="beranda" className="hero-section">
          <div className="hero-content">
            <div className="eyebrow"><span className="eyebrow-dot" /> PORTAL INFORMASI PRAKTIKUM</div>
            <h1>Ruang belajar<br />dimulai <span>dari sini.</span></h1>
            <p className="hero-copy">Temukan informasi praktikum, siapkan kebutuhanmu, dan kelola setiap proses akademik dalam satu portal.</p>
            <div className="hero-actions"><Link href="/registrasi" className="button button-primary">Mulai registrasi <ArrowRight size={17} /></Link><Link href="/#panduan" className="button button-quiet">Jelajahi panduan <ArrowDown size={16} /></Link></div>
            <div className="hero-note"><ShieldCheck size={16} /><span>Informasi akademik tersusun dalam satu alur yang jelas</span></div>
          </div>
          <div className="hero-visual" aria-label="Ilustrasi kegiatan laboratorium">
            <div className="visual-topline"><span>LEARNING IN MOTION</span><span>01 — 04</span></div>
            <div className="visual-sun" />
            <div className="visual-orbit orbit-one" /><div className="visual-orbit orbit-two" />
            <div className="visual-vessel"><div className="vessel-neck" /><div className="vessel-body"><div className="vessel-liquid" /></div></div>
            <div className="visual-spark spark-a">✳</div><div className="visual-spark spark-b">✦</div>
            <div className="visual-caption"><span>01 / PRAKTIKUM</span><strong>Curiosity, in practice.</strong></div>
            <div className="visual-stamp"><span>LEARN</span><span>BY</span><span>DOING</span></div>
          </div>
          <a className="hero-scroll" href="#panduan"><span>SCROLL UNTUK MENJELAJAH</span><ArrowDown size={15} /></a>
          <div className="hero-index">SIPRAM / 2026</div>
        </section>

        <section id="panduan" className="content-section guide-section reveal-on-scroll">
          <div className="section-heading"><div><div className="eyebrow">MULAI DENGAN TERARAH</div><h2>Langkah kecil,<br /><span>proses yang jelas.</span></h2></div><p>Semua yang kamu perlukan untuk memulai praktikum, dari persiapan hingga memantau hasil.</p></div>
          <div className="guide-grid">{guides.map(({ no, icon: Icon, title, text }) => <article className="guide-card" key={no}><div className="card-top"><span>{no} / 03</span><Icon size={20} /></div><h3>{title}</h3><p>{text}</p><Link href={no === '03' ? '/cek-status' : '/registrasi'} aria-label={`Lanjut ke ${title}`}><ArrowUpRight size={18} /></Link></article>)}</div>
        </section>

        <section id="jadwal" className="schedule-section reveal-on-scroll">
          <div className="schedule-intro"><div className="eyebrow eyebrow-light">ATUR WAKTU BELAJARMU</div><h2>Jadwal yang baik<br />membuat ruang<br /><span>untuk berkembang.</span></h2><p>Jadwal sesi mengikuti praktikum yang kamu ambil. Masuk untuk melihat waktu, lokasi, dan pembaruan dari pengajar.</p><Link href="/jadwal" className="button button-light">Lihat jadwal saya <ArrowRight size={16} /></Link></div>
          <div className="schedule-panel"><div className="schedule-panel-head"><span>ALUR KEGIATAN</span><CalendarDays size={18} /></div><div className="schedule-row"><span className="schedule-marker">01</span><div><strong>Persiapan</strong><p>Baca modul dan periksa perlengkapan sesi</p></div><span className="schedule-label">SEBELUM SESI</span></div><div className="schedule-row"><span className="schedule-marker">02</span><div><strong>Kegiatan laboratorium</strong><p>Ikuti sesi sesuai jadwal praktikum terdaftar</p></div><span className="schedule-label">SESI PRAKTIK</span></div><div className="schedule-row"><span className="schedule-marker">03</span><div><strong>Laporan & evaluasi</strong><p>Kumpulkan hasil melalui arahan pengajar</p></div><span className="schedule-label">SETELAH SESI</span></div><div className="schedule-foot"><span>JADWAL PERSONAL</span><Link href="/jadwal">Lihat jadwal saya <ArrowRight size={13} /></Link></div></div>
        </section>

        <section id="laboratorium" className="content-section lab-section reveal-on-scroll">
          <div className="section-heading"><div><div className="eyebrow">BELAJAR LEBIH DEKAT</div><h2>Kenali ruang<br /><span>laboratoriummu.</span></h2></div><p>Laboratorium adalah tempat teori bertemu pengalaman. Kenali alur, fasilitas, dan cara belajar yang mendukung kegiatanmu.</p></div>
          <div className="lab-grid">{labs.map(({ icon: Icon, name, tag, text }, index) => <article className={`lab-card lab-card-${index + 1}`} key={name}><div className="lab-visual"><span className="lab-count">0{index + 1}</span><Icon size={45} strokeWidth={1.15} /><span className="lab-orbit-mark">✳</span></div><div className="lab-body"><span className="eyebrow">{tag}</span><h3>{name}</h3><p>{text}</p></div></article>)}</div>
        </section>

        <section id="galeri" className="gallery-section reveal-on-scroll">
          <div className="section-heading"><div><div className="eyebrow">CERITA DI BALIK PRAKTIK</div><h2>Rasa ingin tahu<br /><span>jadi pengalaman.</span></h2></div><p>Setiap sesi memberi kesempatan untuk mencoba, berdiskusi, dan menemukan hal baru.</p></div>
          <div className="gallery-grid"><div className="gallery-tile gallery-main"><div className="gallery-art art-lab"><span className="art-ring ring-a"/><span className="art-ring ring-b"/><span className="art-flask">◒</span><span className="art-cross">✳</span></div><div className="gallery-label"><span>01 — EXPLORE</span><strong>Amati. Coba. Pahami.</strong></div></div><div className="gallery-tile gallery-secondary"><div className="gallery-art art-notes"><div className="note-sheet"><span>OBSERVATION</span><i/><i/><i/><b>✳</b></div><span className="art-cross">+</span></div><div className="gallery-label"><span>02 — DOCUMENT</span><strong>Setiap temuan berarti.</strong></div></div><div className="gallery-tile gallery-tertiary"><div className="gallery-art art-team"><span className="team-circle circle-one"/><span className="team-circle circle-two"/><span className="team-circle circle-three"/><span className="team-line"/></div><div className="gallery-label"><span>03 — COLLABORATE</span><strong>Tumbuh bersama.</strong></div></div></div>
        </section>

        <section className="portal-cta reveal-on-scroll"><div className="cta-symbol"><Sparkles size={23} /></div><div><div className="eyebrow eyebrow-light">SIAP MEMULAI?</div><h2>Praktikkan rasa ingin tahumu.</h2><p>Masuk atau buat akun untuk mengakses registrasi dan informasi akademik personal.</p></div><Link href="/registrasi" className="button button-light">Ke registrasi <ArrowRight size={17} /></Link></section>

        <section id="layanan" className="service-links"><Link href="/registrasi"><span>01</span><strong>Registrasi praktikum</strong><ArrowUpRight size={18} /></Link><Link href="/cek-status"><span>02</span><strong>Cek status pendaftaran</strong><ArrowUpRight size={18} /></Link><Link href="/sertifikat"><span>03</span><strong>Cek & cetak sertifikat</strong><ArrowUpRight size={18} /></Link><Link href="/login"><span>04</span><strong>Login mahasiswa</strong><ArrowUpRight size={18} /></Link></section>
      </div>
    </>
  );
}
