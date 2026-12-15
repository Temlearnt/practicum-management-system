'use client';

import { useState } from 'react';

type GalleryCategory = 'Semua' | 'ELITS' | 'ARSIP' | 'MENTRI' | 'Pengabdian';

interface GalleryItem {
  id: string;
  fig: string;
  src: string;
  title: string;
  caption: string;
  category: Exclude<GalleryCategory, 'Semua'>;
}

const galleryItems: GalleryItem[] = [
  {
    id: 'prak-ti',
    fig: 'Fig. 01',
    src: '/assets/sipram/PrakTi.jpg',
    title: 'Praktikum Pemrograman Web',
    caption: 'Kegiatan Praktikum Pemrograman Web Prodi Teknik Informatika',
    category: 'ELITS',
  },
  {
    id: 'prak-ele2',
    fig: 'Fig. 02',
    src: '/assets/sipram/PrakEle2.jpg',
    title: 'Praktikum Teknik Elektro',
    caption: 'Kegiatan Praktikum Laboratorium Prodi Teknik Elektro',
    category: 'ELITS',
  },
  {
    id: 'prak-mes',
    fig: 'Fig. 03',
    src: '/assets/sipram/PrakMes.png',
    title: 'Praktikum Teknik Mesin',
    caption: 'Kegiatan Praktikum Laboratorium Prodi Teknik Mesin',
    category: 'MENTRI',
  },
  {
    id: 'prak-pwk',
    fig: 'Fig. 04',
    src: '/assets/sipram/Prapwk.jpg',
    title: 'Studio Perencanaan Wilayah & Kota',
    caption: 'Kegiatan Praktikum Prodi Perencanaan Wilayah dan Kota',
    category: 'ARSIP',
  },
  {
    id: 'prak-si',
    fig: 'Fig. 05',
    src: '/assets/sipram/PrakSi.jpg',
    title: 'Dasar Pemrograman Sistem Informasi',
    caption: 'Kegiatan Praktikum Dasar Pemrograman Prodi Sistem Informasi',
    category: 'ELITS',
  },
  {
    id: 'prak-indus',
    fig: 'Fig. 06',
    src: '/assets/sipram/Prakindus.png',
    title: 'Praktikum Teknik Industri',
    caption: 'Kegiatan Praktikum Laboratorium Prodi Teknik Industri',
    category: 'MENTRI',
  },
  {
    id: 'prak-ele',
    fig: 'Fig. 07',
    src: '/assets/sipram/PrakEle.jpg',
    title: 'Pengarahan Praktikum Elektro',
    caption: 'Kegiatan Pengarahan Praktikum Prodi Teknik Elektro',
    category: 'ELITS',
  },
  {
    id: 'prak-emi',
    fig: 'Fig. 08',
    src: '/assets/sipram/PrakEmi.jpg',
    title: 'Pelatihan & Pengabdian Masyarakat',
    caption: 'Pelatihan Penggunaan Perangkat Lunak Perkantoran Fakultas Teknik',
    category: 'Pengabdian',
  },
];

const categories: GalleryCategory[] = ['Semua', 'ELITS', 'ARSIP', 'MENTRI', 'Pengabdian'];

export function GalleryShowcase() {
  const [active, setActive] = useState<GalleryCategory>('Semua');

  const visible =
    active === 'Semua'
      ? galleryItems.slice(0, 6)
      : galleryItems.filter((item) => item.category === active);

  const isBalancedMosaic = active === 'Semua' && visible.length === 6;

  return (
    <div>
      <div className="gallery-filter-bar" role="tablist" aria-label="Filter galeri laboratorium">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            role="tab"
            aria-selected={active === cat}
            onClick={() => setActive(cat)}
            className={`gallery-filter-btn ${active === cat ? 'is-active' : ''}`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div
        className={`gallery-editorial-grid ${
          isBalancedMosaic ? 'is-mosaic' : 'is-uniform'
        }`}
      >
        {visible.map((item, idx) => {
          const itemClass = isBalancedMosaic
            ? idx === 0
              ? 'mosaic-lead'
              : idx <= 2
                ? 'mosaic-side'
                : 'mosaic-row'
            : 'uniform-card';

          return (
            <figure key={item.id} className={`gallery-figure ${itemClass}`}>
              <div className="gallery-image-frame">
                <img src={item.src} alt={item.caption} referrerPolicy="no-referrer" />
                <div className="gallery-image-scrim" aria-hidden="true" />
                <figcaption className="gallery-figure-caption">
                  <span className="gallery-fig-meta">
                    <span className="mono-num">{item.fig}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.category}</span>
                  </span>
                  <strong>{item.title}</strong>
                  <p>{item.caption}</p>
                </figcaption>
              </div>
            </figure>
          );
        })}
      </div>
    </div>
  );
}
