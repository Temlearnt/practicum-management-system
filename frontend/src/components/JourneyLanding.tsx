'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Flip } from 'gsap/Flip';
import { useGSAP } from '@gsap/react';
import { ArrowRight, CalendarDays, CheckCircle2, CreditCard, FileBadge, FileCheck2, QrCode, ShieldCheck } from 'lucide-react';
import {
  MOTION,
  createLenisController,
  registerMotionPlugins,
  registerSceneScrollTarget,
  setSceneWillChange,
  unregisterSceneScrollTarget,
} from '@/lib/motion';
import { MotionLayer } from './MotionLayer';
import { JourneyCard, type ClusterKey } from './JourneyCard';
import { JourneyRail, setRailActiveScene } from './JourneyRail';
import { JourneyClusterScene } from './JourneyClusterScene';
import { JourneyGallery } from './JourneyGallery';

interface LabCluster {
  key: ClusterKey;
  id: string;
  name: string;
  programs: string;
  accent: string;
  description: string;
  samplePracticums: string[];
  logo: string;
  photo: string;
  photoAlt: string;
  side: 'left' | 'right';
}

const labClusters: LabCluster[] = [
  {
    key: 'ELITS',
    id: 'laboratorium-elits',
    name: 'ELITS',
    programs: 'Elektro, Informatika, Sistem Informasi',
    accent: '#B91C2C',
    description:
      'Pusat praktikum rangkaian listrik, perangkat lunak, basis data, dan jaringan komputer Fakultas Teknik. Mahasiswa menguji simulasi langsung pada tiga unit laboratorium terpadu sebelum unggah laporan.',
    samplePracticums: [
      'IF201 · Praktikum Pemrograman Web',
      'IF203 · Praktikum Basis Data',
      'EL204 · Praktikum Rangkaian Listrik',
      'IF305 · Praktikum Jaringan Komputer',
    ],
    logo: '/assets/sipram/logoelits.png',
    photo: '/assets/sipram/cluster-elits.jpg',
    photoAlt: 'Suasana makro instrumen elektronika dan penyetelan presisi pada rumpun ELITS',
    side: 'right',
  },
  {
    key: 'MENTRI',
    id: 'laboratorium-mentri',
    name: 'MENTRI',
    programs: 'Teknik Mesin, Teknik Industri',
    accent: '#B8861E',
    description:
      'Ruang uji proses manufaktur, permesinan, dan rekayasa sistem kerja industri. Seluruh sesi memadukan keselamatan kerja K3, kalibrasi alat ukur, dan analisis produktivitas terstruktur.',
    samplePracticums: ['TM212 · Praktikum Manufaktur & Ergonomi'],
    logo: '/assets/sipram/logomentri.png',
    photo: '/assets/sipram/cluster-mentri.jpg',
    photoAlt: 'Roda gigi baja dan jangka sorong presisi pada rumpun laboratorium MENTRI',
    side: 'left',
  },
  {
    key: 'ARSIP',
    id: 'laboratorium-arsip',
    name: 'ARSIP',
    programs: 'Arsitektur, Teknik Sipil, Perencanaan Wilayah dan Kota',
    accent: '#0E8F7B',
    description:
      'Studio perancangan spasial, pemodelan struktur, serta pemetaan tata ruang kampus. Mahasiswa menyusun gambar kerja CAD, analisis lahan, dan dokumen teknis berbasis standar konstruksi.',
    samplePracticums: ['AR210 · Praktikum Studio CAD & Struktur'],
    logo: '/assets/sipram/logoarsip.png',
    photo: '/assets/sipram/cluster-arsip.jpg',
    photoAlt: 'Maket arsitektur batu travertine, jangka gambar, dan pensil pada rumpun ARSIP',
    side: 'right',
  },
  {
    key: 'FISKAL',
    id: 'laboratorium-fiskal',
    name: 'FISKAL',
    programs: 'Fisika, Kimia',
    accent: '#2F6346',
    description:
      'Laboratorium sains dasar lintas delapan program studi yang menangani pengukuran, kalibrasi, serta percobaan dasar. Menjadi fondasi ketelitian eksperimen sebelum mahasiswa memasuki lab kejuruan.',
    samplePracticums: ['FS104 · Praktikum Fisika Dasar & Kalibrasi'],
    logo: '/assets/sipram/logofisikal.png',
    photo: '/assets/sipram/cluster-fiskal.jpg',
    photoAlt: 'Prisma kaca optik, gelas ukur, dan anak timbangan kuningan pada rumpun FISKAL',
    side: 'left',
  },
];

const flowStations = [
  {
    step: '01',
    title: 'Registrasi',
    detail: 'Pilih mata praktikum aktif sesuai KRS melalui formulir daring SIPRAM.',
    href: '/registrasi',
    cta: 'Buka registrasi',
    icon: CheckCircle2,
  },
  {
    step: '02',
    title: 'Pembayaran',
    detail: 'Virtual Account BNI (serta Midtrans Snap atau QRIS) terkonfirmasi otomatis.',
    href: '/cek-status',
    cta: 'Cek tagihan',
    icon: CreditCard,
  },
  {
    step: '03',
    title: 'Kartu Praktikum',
    detail: 'Kartu aktif otomatis untuk akses ruang lab, presensi QR, dan revisi laporan.',
    href: '/jadwal',
    cta: 'Lihat jadwal',
    icon: QrCode,
  },
  {
    step: '04',
    title: 'Penilaian',
    detail: 'Nilai pretest, laporan, dan ujian diproses terintegrasi melalui SIMAK.',
    href: '/cek-status',
    cta: 'Pantau nilai',
    icon: FileCheck2,
  },
  {
    step: '05',
    title: 'Verifikasi',
    detail: 'Pengesahan berurutan oleh Kepala Laboratorium, lalu Dekanat Fakultas Teknik.',
    href: '/panduan',
    cta: 'Baca panduan',
    icon: ShieldCheck,
  },
  {
    step: '06',
    title: 'Sertifikat',
    detail: 'Sertifikat resmi terbit dan dapat diverifikasi publik kapan saja.',
    href: '/sertifikat',
    cta: 'Verifikasi sertifikat',
    icon: FileBadge,
  },
];

const summaryFigures = [
  { value: 52, label: 'mata kuliah praktikum' },
  { value: 10, label: 'laboratorium' },
  { value: 8, label: 'program studi' },
];

export function JourneyLanding() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const cardHostRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const flowTrackRef = useRef<HTMLDivElement | null>(null);
  const activeSceneRef = useRef<string>('gerbang');

  const [stamps, setStamps] = useState<Record<ClusterKey, boolean>>({
    ELITS: false,
    MENTRI: false,
    ARSIP: false,
    FISKAL: false,
  });

  useGSAP(
    () => {
      registerMotionPlugins();

      const root = rootRef.current;
      if (!root) return;

      const setScene = (id: string) => {
        if (activeSceneRef.current === id) return;
        activeSceneRef.current = id;
        root.dataset.activeScene = id;
        setRailActiveScene(id);
        (root as HTMLElement & { __onSceneChange?: (nextId: string) => void }).__onSceneChange?.(id);
      };

      const sceneIds = [
        'gerbang',
        'tentang',
        'laboratorium-elits',
        'laboratorium-mentri',
        'laboratorium-arsip',
        'laboratorium-fiskal',
        'alur-registrasi',
        'galeri',
        'penutup',
      ];

      // Refresh ScrollTrigger setelah web fonts siap agar kalkulasi pin akurat
      let disposed = false;
      if (typeof document !== 'undefined' && document.fonts?.ready) {
        void document.fonts.ready.then(() => {
          if (!disposed) {
            ScrollTrigger.refresh();
          }
        });
      }

      const mm = gsap.matchMedia();

      // REDUCED MOTION: statis penuh, fade ringan saja, tanpa Lenis / pin / tilt
      mm.add(MOTION.media.reduced, () => {
        setStamps({ ELITS: true, MENTRI: true, ARSIP: true, FISKAL: true });
        setScene('gerbang');
        gsap.fromTo(
          root.querySelectorAll('section'),
          { opacity: 0.92 },
          { opacity: 1, duration: MOTION.dur.ui, ease: MOTION.ease.enter, stagger: MOTION.stagger.text },
        );
      });

      // NON-REDUCED: satu instance Lenis tersinkron ke ScrollTrigger
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const lenisCtrl = createLenisController();

        // Active scene tracker hanya untuk section di luar stage terpadu S1->S2 dan S3 4-lab
        const unifiedIds = new Set([
          'gerbang',
          'tentang',
          'laboratorium-elits',
          'laboratorium-mentri',
          'laboratorium-arsip',
          'laboratorium-fiskal',
        ]);
        sceneIds
          .filter((id) => !unifiedIds.has(id))
          .forEach((id) => {
            const el = document.getElementById(id);
            if (!el) return;
            ScrollTrigger.create({
              trigger: el,
              start: 'top 52%',
              end: 'bottom 48%',
              onEnter: () => setScene(id),
              onEnterBack: () => setScene(id),
            });
          });

        // Helper count-up sekali pada angka statistik (52 / 10 / 8)
        let countedOnce = false;
        const triggerCountUp = () => {
          if (countedOnce) return;
          countedOnce = true;
          root.querySelectorAll<HTMLElement>('[data-count-target]').forEach((node) => {
            const target = Number(node.dataset.countTarget || '0');
            if (!target) return;
            const obj = { val: 0 };
            gsap.to(obj, {
              val: target,
              duration: MOTION.dur.reveal,
              ease: MOTION.ease.enter,
              onUpdate: () => {
                node.textContent = String(Math.round(obj.val));
              },
              onComplete: () => {
                node.textContent = String(target);
              },
            });
          });
        };

        // Intro load hero (maks 1.6s): grid -> headline lines -> paragraph -> buttons -> card rotateY -12->0
        const playHeroEnter = () => {
          const introTl = gsap.timeline({ defaults: { ease: MOTION.ease.enter } });
          const corridor = root.querySelector<HTMLElement>('[data-hero-corridor]');
          const strokes = root.querySelectorAll<SVGGeometryElement>('[data-hero-stroke]');
          const lines = root.querySelectorAll<HTMLElement>('[data-hero-line]');
          const paragraph = root.querySelector<HTMLElement>('[data-hero-paragraph]');
          const actions = root.querySelector<HTMLElement>('[data-hero-actions]');
          const cards = [cardRef.current].filter(Boolean) as HTMLElement[];

          if (corridor) {
            introTl.fromTo(
              corridor,
              { opacity: 0.35, scale: 1.04 },
              { opacity: 1, scale: 1, duration: MOTION.dur.ui },
              0,
            );
          }

          if (strokes.length) {
            strokes.forEach((shape) => {
              const len = typeof shape.getTotalLength === 'function' ? shape.getTotalLength() : 600;
              gsap.set(shape, { strokeDasharray: len, strokeDashoffset: len });
            });
            introTl.to(
              strokes,
              { strokeDashoffset: 0, duration: MOTION.dur.reveal, stagger: MOTION.stagger.text },
              0,
            );
          }

          if (lines.length) {
            introTl.fromTo(
              lines,
              { yPercent: 100 },
              { yPercent: 0, duration: MOTION.dur.reveal, stagger: MOTION.stagger.text },
              0.14,
            );
          }

          if (paragraph) {
            introTl.fromTo(
              paragraph,
              { y: MOTION.depth.back, opacity: 0 },
              { y: 0, opacity: 1, duration: MOTION.dur.ui },
              0.36,
            );
          }

          if (actions) {
            introTl.fromTo(
              actions,
              { y: MOTION.depth.back / 2, opacity: 0 },
              { y: 0, opacity: 1, duration: MOTION.dur.ui },
              0.5,
            );
          }

          if (cards.length) {
            introTl.fromTo(
              cards,
              { rotateY: -12, y: MOTION.depth.back, opacity: 0 },
              { rotateY: 0, y: 0, opacity: 1, duration: MOTION.dur.reveal },
              0.56,
            );
          }

          // Pastikan total durasi intro tidak melewati batas token MOTION.intro.maxDuration (1.6s)
          if (introTl.duration() > MOTION.intro.maxDuration) {
            introTl.duration(MOTION.intro.maxDuration);
          }
        };

        if (window.__sipramPreloaded) {
          playHeroEnter();
        } else {
          window.addEventListener('sipram:loaded', playHeroEnter, { once: true });
        }

        // Ekspos helper count-up untuk matchMedia cabang desktop / mobile
        (root as HTMLElement & { __triggerCountUp?: () => void }).__triggerCountUp = triggerCountUp;

        return () => {
          delete (root as HTMLElement & { __triggerCountUp?: () => void }).__triggerCountUp;
          window.removeEventListener('sipram:loaded', playHeroEnter);
          lenisCtrl.destroy();
        };
      });

      // ---------------- DESKTOP (>= 1024px) ----------------
      mm.add(MOTION.media.desktop, () => {
        const card = cardRef.current;
        const shadow = root.querySelector<HTMLElement>('[data-card-shadow]');
        const runCountUp = () =>
          (root as HTMLElement & { __triggerCountUp?: () => void }).__triggerCountUp?.();

        // S1 Hero -> S2 Statement unified pin (S1: 150vh, S2: 100vh -> total 250vh dalam 1 DOM)
        const s2Panel = root.querySelector<HTMLElement>('[data-s2-panel]');
        const s2ElitsBridge = root.querySelector<HTMLElement>('[data-s2-elits-bridge]');
        const s2Content = root.querySelector<HTMLElement>('[data-s2-content]');
        const s1Els = [
          root.querySelector('[data-hero-copy]'),
          root.querySelector('[data-hero-paragraph]'),
          root.querySelector('[data-hero-actions]'),
          root.querySelector('[data-hero-corridor]'),
          root.querySelector('[data-hero-arch="mid"]'),
          s2Panel,
          s2ElitsBridge,
          s2Content,
          card,
          shadow,
        ];

        if (s2Panel) {
          gsap.set(s2Panel, { clipPath: 'circle(0% at 50% 50%)' });
        }
        if (s2ElitsBridge) {
          gsap.set(s2ElitsBridge, { opacity: 0, scale: 0.72, y: MOTION.depth.photo, rotateY: -MOTION.tilt.max });
        }
        gsap.set('[data-statement-word]', { opacity: 0.2 });

        const s1s2Tl = gsap.timeline({
          scrollTrigger: {
            trigger: '#gerbang',
            start: 'top top',
            end: '+=250%',
            pin: '.jp-s1s2-sticky',
            scrub: MOTION.scrub,
            anticipatePin: 1,
            onToggle: ({ isActive }) => setSceneWillChange(s1Els, isActive),
            onUpdate: (self) => {
              // Switch indikator rail saat lingkaran krem mengisi tengah layar
              setScene(self.progress < 0.44 ? 'gerbang' : 'tentang');
              if (self.progress >= 0.42) {
                runCountUp();
              }
            },
          },
        });

        // Label S1: 0.00 -> 1.50 (150vh)
        s1s2Tl.addLabel('s1-hold', 0);
        // 0-20% (0.00-0.30): diam, kontras penuh
        s1s2Tl.addLabel('s1-exit', 0.3);

        // 20-65% (0.30-0.975): grid scale 1->1.6, headline y -80 & scale 1.08, paragraf keluar lebih dulu
        s1s2Tl
          .to('[data-hero-corridor]', { scale: 1.6, ease: MOTION.ease.scrub, duration: 0.675 }, 0.3)
          .to('[data-hero-arch="mid"]', { scale: 1.85, ease: MOTION.ease.scrub, duration: 0.675 }, 0.3)
          .to(
            '[data-hero-paragraph]',
            { y: -MOTION.depth.back, opacity: 0, ease: MOTION.ease.scrub, duration: 0.32 },
            0.3,
          )
          .to(
            '[data-hero-actions]',
            { y: -MOTION.depth.back, opacity: 0, ease: MOTION.ease.scrub, duration: 0.32 },
            0.4,
          )
          .to(
            '[data-hero-copy]',
            { y: -MOTION.depth.photo, scale: 1.08, ease: MOTION.ease.scrub, duration: 0.675 },
            0.3,
          )
          .to(
            '[data-hero-copy]',
            { opacity: 0, ease: MOTION.ease.scrub, duration: 0.35 },
            0.62,
          );

        if (card) {
          s1s2Tl.to(card, { rotateY: MOTION.tilt.cardMax, scale: 0.96, ease: MOTION.ease.scrub, duration: 0.675 }, 0.3);
        }
        if (shadow) {
          s1s2Tl.to(shadow, { scale: 0.86, opacity: 0.35, ease: MOTION.ease.scrub, duration: 0.675 }, 0.3);
        }

        // 35-100% (0.525-1.50): panel krem membuka dengan clip-path circle dari pusat grid
        s1s2Tl.addLabel('s2-open', 0.525);
        if (s2Panel) {
          s1s2Tl.to(
            s2Panel,
            { clipPath: 'circle(150% at 50% 50%)', ease: MOTION.ease.scrub, duration: 0.975 },
            0.525,
          );
        }

        // Label S2: 1.50 -> 2.50 (100vh)
        s1s2Tl.addLabel('s2-words', 1.5);
        // 0-55% (1.50-2.05): highlight per kata, opacity 0.2 -> 1
        s1s2Tl.to(
          '[data-statement-word]',
          {
            opacity: 1,
            stagger: { each: 0.04, from: 'start' },
            duration: 0.15,
            ease: MOTION.ease.scrub,
          },
          1.5,
        );

        // 55-80% (2.05-2.30): TAHAN kontras penuh (semua kata & angka 52/10/8 tetap tajam)
        s1s2Tl.addLabel('s2-hold', 2.05);

        // 80-100% (2.30-2.50): bingkai ELITS maju dari belakang angka sebagai jembatan ke S3
        s1s2Tl.addLabel('s2-bridge', 2.3);
        if (s2ElitsBridge) {
          s1s2Tl.to(
            s2ElitsBridge,
            { opacity: 0.94, scale: 1, y: 0, rotateY: 0, ease: MOTION.ease.scrub, duration: 0.2 },
            2.3,
          );
        }
        if (s2Content) {
          s1s2Tl.to(
            s2Content,
            { opacity: 0.22, y: -MOTION.depth.back, ease: MOTION.ease.scrub, duration: 0.2 },
            2.3,
          );
        }

        // Daftarkan target loncat presisi untuk JourneyRail
        const st = s1s2Tl.scrollTrigger;
        if (st) {
          registerSceneScrollTarget('gerbang', () => st.start);
          registerSceneScrollTarget('tentang', () => st.start + (st.end - st.start) * 0.62);
        }

        const cleanupTargets = () => {
          unregisterSceneScrollTarget('gerbang');
          unregisterSceneScrollTarget('tentang');
        };

        // ---------------- S3: EMPAT LAB — 1 STAGE PIN TERPADU 400vh ----------------
        const labSection = root.querySelector<HTMLElement>('#laboratorium');
        const labSlides = labClusters
          .map((c) => root.querySelector<HTMLElement>(`#${c.id}`))
          .filter(Boolean) as HTMLElement[];

        const labWillChangeEls: (Element | null)[] = [card];
        labSlides.forEach((slide) => {
          labWillChangeEls.push(
            slide,
            slide.querySelector('[data-cluster-frame]'),
            slide.querySelector('[data-cluster-photo-wrap]'),
            slide.querySelector('[data-cluster-photo]'),
          );
          slide.querySelectorAll('[data-cluster-stagger]').forEach((el) => labWillChangeEls.push(el));
        });

        let stampedMask = '';
        const syncLabStamps = (progress: number) => {
          const nextState: Record<ClusterKey, boolean> = {
            ELITS: progress >= 0.08,
            MENTRI: progress >= 0.33,
            ARSIP: progress >= 0.58,
            FISKAL: progress >= 0.83,
          };
          const mask = `${Number(nextState.ELITS)}${Number(nextState.MENTRI)}${Number(nextState.ARSIP)}${Number(nextState.FISKAL)}`;
          if (mask === stampedMask) return;
          stampedMask = mask;
          setStamps(nextState);
        };

        // Inisialisasi posisi awal slide & SVG overlay agar scroll atas/bawah 100% deterministik
        labClusters.forEach((cluster, i) => {
          const slide = root.querySelector<HTMLElement>(`#${cluster.id}`);
          if (!slide) return;
          const frame = slide.querySelector<HTMLElement>('[data-cluster-frame]');
          const photoWrap = slide.querySelector<HTMLElement>('[data-cluster-photo-wrap]');
          const photo = slide.querySelector<HTMLElement>('[data-cluster-photo]');
          const staggers = slide.querySelectorAll<HTMLElement>('[data-cluster-stagger]');

          if (i === 0) {
            gsap.set(slide, { xPercent: 0, autoAlpha: 1 });
          } else {
            gsap.set(slide, { xPercent: cluster.side === 'right' ? 100 : -100, autoAlpha: 1 });
          }
          if (frame) {
            gsap.set(frame, {
              z: i === 0 ? -120 : -200,
              rotateY: cluster.side === 'right' ? 8 : -8,
              transformPerspective: 1100,
            });
          }
          if (photoWrap) {
            gsap.set(photoWrap, {
              clipPath: i === 0 ? 'inset(14% 0% 0% 0%)' : 'inset(100% 0% 0% 0%)',
            });
          }
          if (photo) {
            gsap.set(photo, { scale: 1.15, y: -14 });
          }
          if (staggers.length) {
            gsap.set(staggers, { opacity: 0, y: MOTION.depth.back });
          }
          if (cluster.key === 'ELITS') {
            slide.querySelectorAll<SVGGeometryElement>('[data-elits-trace]').forEach((p) => {
              const len = typeof p.getTotalLength === 'function' ? p.getTotalLength() : 420;
              gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
            });
            slide.querySelectorAll<SVGGeometryElement>('[data-elits-current]').forEach((p) => {
              gsap.set(p, { strokeDashoffset: 120, opacity: 0 });
            });
          } else if (cluster.key === 'ARSIP') {
            slide.querySelectorAll<SVGGeometryElement>('[data-arsip-stroke]').forEach((p) => {
              const len = typeof p.getTotalLength === 'function' ? p.getTotalLength() : 260;
              gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
            });
            const bp = slide.querySelector('[data-arsip-blueprint]');
            if (bp) gsap.set(bp, { rotateX: 24, opacity: 0.5 });
          } else if (cluster.key === 'FISKAL') {
            const pend = slide.querySelector('[data-fiskal-pendulum]');
            const liq = slide.querySelector('[data-fiskal-liquid]');
            if (pend) gsap.set(pend, { rotation: -14, svgOrigin: '115 18' });
            if (liq) gsap.set(liq, { scaleY: 0.12 });
          } else if (cluster.key === 'MENTRI') {
            const gearA = slide.querySelector('[data-mentri-gear-a]');
            const gearB = slide.querySelector('[data-mentri-gear-b]');
            if (gearA) gsap.set(gearA, { rotation: 0, svgOrigin: '136 158' });
            if (gearB) gsap.set(gearB, { rotation: 0, svgOrigin: '236 118' });
          }
        });

        const labsTl = labSection
          ? gsap.timeline({
              scrollTrigger: {
                trigger: labSection,
                start: 'top top',
                end: '+=400%',
                pin: '.jp-labs-sticky',
                scrub: MOTION.scrub,
                anticipatePin: 1,
                onToggle: ({ isActive }) => setSceneWillChange(labWillChangeEls, isActive),
                onUpdate: (self) => {
                  const p = self.progress;
                  const idx = p < 0.24 ? 0 : p < 0.49 ? 1 : p < 0.74 ? 2 : 3;
                  setScene(labClusters[idx].id);
                  syncLabStamps(p);
                },
              },
            })
          : null;

        if (labsTl) {
          labClusters.forEach((cluster, i) => {
            const slide = root.querySelector<HTMLElement>(`#${cluster.id}`);
            if (!slide) return;
            const offset = i;
            const frame = slide.querySelector<HTMLElement>('[data-cluster-frame]');
            const photoWrap = slide.querySelector<HTMLElement>('[data-cluster-photo-wrap]');
            const photo = slide.querySelector<HTMLElement>('[data-cluster-photo]');
            const staggers = slide.querySelectorAll<HTMLElement>('[data-cluster-stagger]');
            const nextCluster = labClusters[i + 1];
            const nextSlide = nextCluster
              ? root.querySelector<HTMLElement>(`#${nextCluster.id}`)
              : null;

            labsTl.addLabel(`lab-${cluster.key.toLowerCase()}`, offset);

            // 0-20%: bingkai maju dari z -200 -> 0 & rotateY ±8° -> 0°
            if (frame) {
              labsTl.to(
                frame,
                { z: 0, rotateY: 0, duration: 0.2, ease: MOTION.ease.scrub },
                offset,
              );
            }

            // 10-35%: foto clip-path terbuka & scale 1.15 -> 1.05
            if (photoWrap) {
              labsTl.to(
                photoWrap,
                { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.25, ease: MOTION.ease.scrub },
                offset + 0.1,
              );
            }
            if (photo) {
              labsTl.to(
                photo,
                { scale: 1.05, duration: 0.25, ease: MOTION.ease.scrub },
                offset + 0.1,
              );
            }

            // 25-50%: overlay SVG tergambar lalu judul -> deskripsi -> daftar -> tombol
            if (cluster.key === 'ELITS') {
              labsTl.to(
                slide.querySelectorAll('[data-elits-trace]'),
                { strokeDashoffset: 0, duration: 0.2, stagger: 0.02, ease: MOTION.ease.scrub },
                offset + 0.25,
              );
              labsTl.to(
                slide.querySelectorAll('[data-elits-current]'),
                { opacity: 0.92, duration: 0.06, ease: MOTION.ease.scrub },
                offset + 0.32,
              );
              labsTl.to(
                slide.querySelectorAll('[data-elits-current]'),
                { strokeDashoffset: -180, duration: 0.46, ease: MOTION.ease.scrub },
                offset + 0.32,
              );
            } else if (cluster.key === 'MENTRI') {
              labsTl.to(
                slide.querySelector('[data-mentri-gear-a]'),
                { rotation: 160, duration: 0.68, ease: MOTION.ease.scrub },
                offset + 0.18,
              );
              labsTl.to(
                slide.querySelector('[data-mentri-gear-b]'),
                { rotation: -200, duration: 0.68, ease: MOTION.ease.scrub },
                offset + 0.18,
              );
            } else if (cluster.key === 'ARSIP') {
              const bp = slide.querySelector('[data-arsip-blueprint]');
              if (bp) {
                labsTl.to(
                  bp,
                  { rotateX: 0, opacity: 1, duration: 0.22, ease: MOTION.ease.scrub },
                  offset + 0.22,
                );
              }
              labsTl.to(
                slide.querySelectorAll('[data-arsip-stroke]'),
                { strokeDashoffset: 0, duration: 0.12, stagger: 0.022, ease: MOTION.ease.scrub },
                offset + 0.25,
              );
            } else if (cluster.key === 'FISKAL') {
              labsTl.to(
                slide.querySelector('[data-fiskal-pendulum]'),
                { rotation: 14, duration: 0.34, ease: MOTION.ease.scrub },
                offset + 0.18,
              );
              labsTl.to(
                slide.querySelector('[data-fiskal-pendulum]'),
                { rotation: -6, duration: 0.3, ease: MOTION.ease.scrub },
                offset + 0.52,
              );
              labsTl.to(
                slide.querySelector('[data-fiskal-liquid]'),
                { scaleY: 0.94, duration: 0.52, ease: MOTION.ease.scrub },
                offset + 0.24,
              );
            }

            if (staggers.length) {
              labsTl.to(
                staggers,
                {
                  opacity: 1,
                  y: 0,
                  duration: 0.12,
                  stagger: 0.028,
                  ease: MOTION.ease.scrub,
                },
                offset + 0.25,
              );
            }

            // 50-78%: fase baca — hanya parallax halus pada foto, teks diam & tajam
            if (photo) {
              labsTl.to(
                photo,
                { y: 14, scale: 1.03, duration: 0.28, ease: MOTION.ease.scrub },
                offset + 0.5,
              );
            }

            // Kartu miring halus mengikuti sisi foto (maks 6°)
            if (card) {
              labsTl.to(
                card,
                {
                  rotateY: cluster.side === 'right' ? -MOTION.tilt.cardMax : MOTION.tilt.cardMax,
                  duration: 0.25,
                  ease: MOTION.ease.scrub,
                },
                offset + 0.1,
              );
            }

            // 78-100%: konten keluar berurutan; bingkai berikutnya meluncur ke sisi lawan menutupi yang lama
            if (nextSlide && nextCluster) {
              if (staggers.length) {
                labsTl.to(
                  staggers,
                  {
                    opacity: 0,
                    y: -MOTION.depth.back,
                    duration: 0.1,
                    stagger: 0.015,
                    ease: MOTION.ease.scrub,
                  },
                  offset + 0.78,
                );
              }
              labsTl.to(
                nextSlide,
                { xPercent: 0, duration: 0.22, ease: MOTION.ease.scrub },
                offset + 0.78,
              );
            } else {
              const exitScrim = slide.querySelector('[data-fiskal-exit]');
              if (exitScrim) {
                labsTl.to(
                  exitScrim,
                  { opacity: 0.28, duration: 0.16, ease: MOTION.ease.scrub },
                  offset + 0.84,
                );
              }
            }
          });
        }

        const labsSt = labsTl?.scrollTrigger;
        if (labsSt) {
          labClusters.forEach((cluster, i) => {
            registerSceneScrollTarget(
              cluster.id,
              () => labsSt.start + (labsSt.end - labsSt.start) * (i * 0.25 + 0.145),
            );
          });
        }

        // ---------------- SINGLE DOM CARD SLOT ENGINE (data-card-slot + Flip) ----------------
        const cardHost = cardHostRef.current;
        const cardSheen = root.querySelector<HTMLElement>('[data-card-sheen]');
        const fullCardW = 280;
        const fullCardH = 180;

        const positionCardInSlot = (slotName: 'gerbang' | 'penutup', animateFlip: boolean) => {
          if (!cardHost) return;
          const slot = root.querySelector<HTMLElement>(`[data-card-slot="${slotName}"]`);
          if (!slot) {
            cardHost.dataset.cardMode = 'badge';
            gsap.set(cardHost, { clearProps: 'left,top,x,y' });
            return;
          }
          const rect = slot.getBoundingClientRect();
          const hasSafeSpace = rect.width >= 200 && rect.height >= 140;
          if (!hasSafeSpace) {
            cardHost.dataset.cardMode = 'badge';
            gsap.set(cardHost, { clearProps: 'left,top,x,y' });
            return;
          }

          const targetLeft = rect.left + (rect.width - fullCardW) / 2;
          const targetTop = rect.top + (rect.height - fullCardH) / 2;
          const wasFull = cardHost.dataset.cardMode === 'full';

          if (animateFlip && !wasFull) {
            const state = Flip.getState(cardHost);
            cardHost.dataset.cardMode = 'full';
            gsap.set(cardHost, { left: targetLeft, top: targetTop, x: 0, y: 0 });
            Flip.from(state, {
              duration: MOTION.dur.ui,
              ease: MOTION.ease.move,
              absolute: true,
              simple: true,
            });
          } else {
            cardHost.dataset.cardMode = 'full';
            gsap.set(cardHost, { left: targetLeft, top: targetTop, x: 0, y: 0 });
          }
        };

        const syncCardToScene = (sceneId: string, animateFlip = true) => {
          if (!cardHost) return;
          if (sceneId === 'gerbang') {
            positionCardInSlot('gerbang', animateFlip);
            if (card) gsap.set(card, { rotateY: 0 });
          } else if (sceneId === 'penutup') {
            positionCardInSlot('penutup', animateFlip);
          } else {
            if (cardHost.dataset.cardMode !== 'badge') {
              const state = animateFlip ? Flip.getState(cardHost) : null;
              cardHost.dataset.cardMode = 'badge';
              gsap.set(cardHost, { clearProps: 'left,top,x,y' });
              if (state) {
                Flip.from(state, {
                  duration: MOTION.dur.ui,
                  ease: MOTION.ease.move,
                  absolute: true,
                  simple: true,
                });
              }
            }
          }
        };

        (root as HTMLElement & { __onSceneChange?: (nextId: string) => void }).__onSceneChange = (
          nextId: string,
        ) => syncCardToScene(nextId, true);

        const handleResize = () => syncCardToScene(activeSceneRef.current, false);
        window.addEventListener('resize', handleResize);
        ScrollTrigger.addEventListener('refresh', handleResize);
        syncCardToScene(activeSceneRef.current, false);

        // ---------------- S4: ENAM STASIUN (kurva kontinu jarak ke tengah + titik rel) ----------------
        const track = flowTrackRef.current;
        const stationEls = Array.from(root.querySelectorAll<HTMLElement>('[data-flow-station]'));
        const stationDots = Array.from(root.querySelectorAll<HTMLElement>('[data-station-dot]'));

        const updateStationFocus = () => {
          const vpCenter = window.innerWidth * 0.5;
          stationEls.forEach((stationEl, i) => {
            const rect = stationEl.getBoundingClientRect();
            const cardCenter = rect.left + rect.width * 0.5;
            const norm = Math.max(-1, Math.min(1, (cardCenter - vpCenter) / (rect.width + 32)));
            const dist = Math.abs(norm);
            gsap.set(stationEl, {
              scale: 1 - dist * 0.1,
              rotateY: norm * -7,
              opacity: 1 - dist * 0.4,
              transformPerspective: 1200,
            });
            const dot = stationDots[i];
            if (dot) {
              dot.dataset.passed = cardCenter <= vpCenter + 24 ? 'true' : 'false';
            }
          });
        };

        if (track) {
          const getTravel = () => Math.max(0, track.scrollWidth - window.innerWidth);
          const flowTl = gsap.timeline({
            scrollTrigger: {
              trigger: '#alur-registrasi',
              start: 'top top',
              end: () => `+=${Math.max(1400, getTravel() * 1.1)}`,
              pin: '.jp-flow-sticky',
              scrub: MOTION.scrub,
              invalidateOnRefresh: true,
              anticipatePin: 1,
              onToggle: ({ isActive }) => setSceneWillChange([track, ...stationEls], isActive),
              onUpdate: () => updateStationFocus(),
              onRefresh: () => updateStationFocus(),
            },
          });

          flowTl
            .to(track, { x: () => -getTravel(), ease: MOTION.ease.scrub }, 0)
            .fromTo(
              '[data-flow-line]',
              { scaleX: 0 },
              { scaleX: 1, transformOrigin: 'left center', ease: MOTION.ease.scrub },
              0,
            );
          updateStationFocus();
        }

        // ---------------- S5: GALERI (clip-path reveal per kolom stagger 0.08s + max 60px parallax) ----------------
        const galCards = root.querySelectorAll<HTMLElement>('[data-gallery-card]');
        if (galCards.length) {
          gsap.fromTo(
            galCards,
            { clipPath: 'inset(100% 0% 0% 0%)' },
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              duration: MOTION.dur.reveal,
              stagger: MOTION.stagger.gallery,
              ease: MOTION.ease.enter,
              scrollTrigger: {
                trigger: '#galeri',
                start: 'top 80%',
                once: true,
              },
            },
          );
        }

        const galTl = gsap.timeline({
          scrollTrigger: {
            trigger: '#galeri',
            start: 'top bottom',
            end: 'bottom top',
            scrub: MOTION.scrub,
            onToggle: ({ isActive }) => setSceneWillChange(galCards, isActive),
          },
        });
        galTl
          .fromTo('[data-gallery-card="far"]', { y: 30 }, { y: -30, ease: MOTION.ease.scrub }, 0)
          .fromTo('[data-gallery-card="mid"]', { y: 16 }, { y: -16, ease: MOTION.ease.scrub }, 0)
          .fromTo('[data-gallery-card="near"]', { y: 0 }, { y: -30, ease: MOTION.ease.scrub }, 0);

        // ---------------- S6: PENUTUP (Flip ke slot -> rotateY 0->180° -> kilap 1x -> CTA menyusul) ----------------
        const closingCta = root.querySelector<HTMLElement>('[data-closing-cta]');
        if (cardSheen) gsap.set(cardSheen, { xPercent: -120, opacity: 0 });
        if (closingCta) gsap.set(closingCta, { y: MOTION.depth.back, opacity: 0 });

        const closingTl = gsap.timeline({
          scrollTrigger: {
            trigger: '#penutup',
            start: 'top 82%',
            end: 'center 52%',
            scrub: MOTION.scrub,
            onEnter: () => syncCardToScene('penutup', true),
            onLeaveBack: () => {
              syncCardToScene('galeri', true);
              if (card) gsap.set(card, { rotateY: 0 });
            },
            onUpdate: () => {
              if (activeSceneRef.current === 'penutup' && cardHost?.dataset.cardMode === 'full') {
                positionCardInSlot('penutup', false);
              }
            },
          },
        });

        if (card) {
          closingTl.fromTo(
            card,
            { rotateY: 0 },
            { rotateY: 180, duration: 0.62, ease: MOTION.ease.scrub },
            0,
          );
        }
        if (cardSheen) {
          closingTl
            .to(cardSheen, { opacity: 0.9, xPercent: 0, duration: 0.14, ease: MOTION.ease.scrub }, 0.54)
            .to(cardSheen, { opacity: 0, xPercent: 140, duration: 0.16, ease: MOTION.ease.scrub }, 0.68);
        }
        if (closingCta) {
          closingTl.to(
            closingCta,
            { y: 0, opacity: 1, duration: 0.28, ease: MOTION.ease.scrub },
            0.7,
          );
        }

        // Jaga posisi kartu tetap sinkron saat user terus scroll melewati #penutup ke footer
        ScrollTrigger.create({
          trigger: '#penutup',
          start: 'center 52%',
          end: 'bottom top',
          onUpdate: () => {
            if (activeSceneRef.current === 'penutup' && cardHost?.dataset.cardMode === 'full') {
              positionCardInSlot('penutup', false);
            }
          },
        });

        return () => {
          delete (root as HTMLElement & { __onSceneChange?: (nextId: string) => void }).__onSceneChange;
          window.removeEventListener('resize', handleResize);
          ScrollTrigger.removeEventListener('refresh', handleResize);
          cleanupTargets();
          labClusters.forEach((c) => unregisterSceneScrollTarget(c.id));
        };
      });

      // ---------------- POINTER FINE: Kursor tilt berlapis pada foto lab (quickTo) ----------------
      mm.add(`${MOTION.media.finePointer} and ${MOTION.media.desktop}`, () => {
        const cleanups: Array<() => void> = [];
        const stages = root.querySelectorAll<HTMLElement>('[data-cluster-stage]');

        stages.forEach((stage) => {
          const backLayer = stage.querySelector<HTMLElement>('[data-tilt-layer="back"]');
          const photoLayer = stage.querySelector<HTMLElement>('[data-tilt-layer="photo"]');
          const overlayLayer = stage.querySelector<HTMLElement>('[data-tilt-layer="overlay"]');
          if (!photoLayer) return;

          const qOpts = { duration: MOTION.dur.ui, ease: MOTION.ease.enter };
          const photoRotX = gsap.quickTo(photoLayer, 'rotationX', qOpts);
          const photoRotY = gsap.quickTo(photoLayer, 'rotationY', qOpts);
          const photoX = gsap.quickTo(photoLayer, 'x', qOpts);
          const photoY = gsap.quickTo(photoLayer, 'y', qOpts);
          const backX = backLayer ? gsap.quickTo(backLayer, 'x', qOpts) : null;
          const backY = backLayer ? gsap.quickTo(backLayer, 'y', qOpts) : null;
          const overlayX = overlayLayer ? gsap.quickTo(overlayLayer, 'x', qOpts) : null;
          const overlayY = overlayLayer ? gsap.quickTo(overlayLayer, 'y', qOpts) : null;

          const backShift = MOTION.depth.back * 0.25;
          const photoShift = MOTION.depth.frame * 0.3;
          const overlayShift = MOTION.depth.overlay * 0.2;

          const onMove = (e: PointerEvent) => {
            if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
            const rect = stage.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
            const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;

            photoRotY(nx * MOTION.tilt.max);
            photoRotX(-ny * MOTION.tilt.max);
            photoX(nx * photoShift);
            photoY(ny * photoShift);
            backX?.(-nx * backShift);
            backY?.(-ny * backShift);
            overlayX?.(nx * overlayShift);
            overlayY?.(ny * overlayShift);
          };

          const onLeave = () => {
            photoRotX(0);
            photoRotY(0);
            photoX(0);
            photoY(0);
            backX?.(0);
            backY?.(0);
            overlayX?.(0);
            overlayY?.(0);
          };

          stage.addEventListener('pointermove', onMove, { passive: true });
          stage.addEventListener('pointerleave', onLeave, { passive: true });
          cleanups.push(() => {
            stage.removeEventListener('pointermove', onMove);
            stage.removeEventListener('pointerleave', onLeave);
            onLeave();
          });
        });

        return () => {
          cleanups.forEach((fn) => fn());
        };
      });

      // ---------------- TABLET (768px - 1023px) ----------------
      mm.add(MOTION.media.tablet, () => {
        const runCountUp = () =>
          (root as HTMLElement & { __triggerCountUp?: () => void }).__triggerCountUp?.();
        const gerbangEl = document.getElementById('gerbang');
        const tentangEl = document.getElementById('tentang');
        if (gerbangEl) {
          ScrollTrigger.create({
            trigger: gerbangEl,
            start: 'top 52%',
            end: 'bottom 48%',
            onEnter: () => setScene('gerbang'),
            onEnterBack: () => setScene('gerbang'),
          });
        }
        if (tentangEl) {
          ScrollTrigger.create({
            trigger: tentangEl,
            start: 'top 52%',
            end: 'bottom 48%',
            onEnter: () => {
              setScene('tentang');
              runCountUp();
            },
            onEnterBack: () => setScene('tentang'),
          });
        }
        labClusters.forEach((cluster) => {
          const sel = `#${cluster.id}`;
          const el = root.querySelector(sel);
          if (el) {
            ScrollTrigger.create({
              trigger: el,
              start: 'top 52%',
              end: 'bottom 48%',
              onEnter: () => {
                setScene(cluster.id);
                setStamps((prev) => (prev[cluster.key] ? prev : { ...prev, [cluster.key]: true }));
              },
              onEnterBack: () => setScene(cluster.id),
              onLeaveBack: () =>
                setStamps((prev) => (!prev[cluster.key] ? prev : { ...prev, [cluster.key]: false })),
            });
          }
          const mid = root.querySelector(`${sel} [data-depth="mid"]`);
          const front = root.querySelector(`${sel} [data-depth="front"]`);
          if (mid) {
            gsap.fromTo(
              mid,
              { y: MOTION.depth.back },
              {
                y: -MOTION.depth.back,
                ease: MOTION.ease.scrub,
                scrollTrigger: {
                  trigger: sel,
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: MOTION.scrub,
                  onToggle: ({ isActive }) => setSceneWillChange([mid], isActive),
                },
              },
            );
          }
          if (front) {
            gsap.fromTo(
              front,
              { y: MOTION.depth.frame },
              {
                y: -MOTION.depth.frame,
                ease: MOTION.ease.scrub,
                scrollTrigger: {
                  trigger: sel,
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: MOTION.scrub,
                  onToggle: ({ isActive }) => setSceneWillChange([front], isActive),
                },
              },
            );
          }
        });

      });

      // ---------------- MOBILE (< 768px): tanpa pin dan tanpa tilt ----------------
      mm.add(MOTION.media.mobile, () => {
        const runCountUp = () =>
          (root as HTMLElement & { __triggerCountUp?: () => void }).__triggerCountUp?.();
        const tentangEl = document.getElementById('tentang');
        if (tentangEl) {
          ScrollTrigger.create({
            trigger: tentangEl,
            start: 'top 78%',
            once: true,
            onEnter: () => runCountUp(),
          });
        }
        labClusters.forEach((cluster) => {
          const el = root.querySelector(`#${cluster.id}`);
          if (!el) return;
          ScrollTrigger.create({
            trigger: el,
            start: 'top 52%',
            end: 'bottom 48%',
            onEnter: () => {
              setScene(cluster.id);
              setStamps((prev) => (prev[cluster.key] ? prev : { ...prev, [cluster.key]: true }));
            },
            onEnterBack: () => setScene(cluster.id),
            onLeaveBack: () =>
              setStamps((prev) => (!prev[cluster.key] ? prev : { ...prev, [cluster.key]: false })),
          });
        });

        root.querySelectorAll<HTMLElement>('[data-mobile-reveal]').forEach((el) => {
          gsap.fromTo(
            el,
            { y: MOTION.depth.back, opacity: 0.75 },
            {
              y: 0,
              opacity: 1,
              duration: MOTION.dur.ui,
              ease: MOTION.ease.enter,
              scrollTrigger: { trigger: el, start: 'top 90%', once: true },
            },
          );
        });

      });

      return () => {
        disposed = true;
        mm.revert();
      };
    },
    { scope: rootRef },
  );

  const statementWords = [
    'SIPRAM',
    'mengelola',
    'pendaftaran,',
    'jadwal,',
    'penilaian,',
    'dan',
    'sertifikat',
    'praktikum',
    'dalam',
    'satu',
    'tempat.',
  ];

  return (
    <div
      ref={rootRef}
      id="top"
      data-active-scene="gerbang"
      className="sipram-journey relative overflow-x-clip bg-[#F5F3EE] text-[#14171C]"
    >
      {/* Side progress rail (desktop, DOM-synced tanpa React re-render per frame) */}
      <JourneyRail />

      {/* Satu-satunya instance DOM kartu praktikum (mode full di slot kosong / mode badge di area padat) */}
      <div
        ref={cardHostRef}
        data-card-mode="badge"
        className="jp-floating-card-layer"
      >
        <MotionLayer scrollAttr="card" tiltAttr="card" idleAttr="card">
          <JourneyCard ref={cardRef} stamps={stamps} />
        </MotionLayer>
      </div>

      {/* ============================================================
          7.1–7.2 UNIFIED S1 HERO -> S2 STATEMENT STAGE (pin 150vh + 100vh)
          ============================================================ */}
      <section
        id="gerbang"
        className="relative bg-[#0E2247] text-[#F5F3EE]"
      >
        <div className="jp-s1s2-sticky lg:relative lg:h-[100svh] lg:overflow-hidden">
          {/* S1 PANEL: THE FACULTY GATE */}
          <div
            data-s1-panel
            className="jp-s1-panel relative flex min-h-[100svh] items-center overflow-hidden bg-[#0E2247] px-5 py-20 md:px-8 lg:absolute lg:inset-0 lg:z-10 lg:px-12"
          >
            {/* Far Layer (0.2x): Receding architectural blueprint corridor */}
            <div
              data-hero-corridor
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
            >
              <div className="jp-corridor-grid absolute inset-0 opacity-45" />
              <svg
                viewBox="0 0 1440 900"
                preserveAspectRatio="xMidYMid slice"
                className="absolute inset-0 h-full w-full opacity-60"
                fill="none"
              >
                {/* Perspective corridor receding walls */}
                <line data-hero-stroke x1="0" y1="0" x2="540" y2="330" stroke="rgba(224,165,38,0.32)" strokeWidth="1" />
                <line data-hero-stroke x1="1440" y1="0" x2="900" y2="330" stroke="rgba(224,165,38,0.32)" strokeWidth="1" />
                <line data-hero-stroke x1="0" y1="900" x2="540" y2="570" stroke="rgba(245,243,238,0.22)" strokeWidth="1" />
                <line data-hero-stroke x1="1440" y1="900" x2="900" y2="570" stroke="rgba(245,243,238,0.22)" strokeWidth="1" />
                <rect data-hero-stroke x="540" y="330" width="360" height="240" stroke="rgba(224,165,38,0.42)" strokeWidth="1.5" />
                <rect data-hero-stroke x="440" y="260" width="560" height="380" stroke="rgba(245,243,238,0.18)" strokeWidth="1" />
                <rect data-hero-stroke x="300" y="170" width="840" height="560" stroke="rgba(245,243,238,0.14)" strokeWidth="1" />
                <rect data-hero-stroke x="140" y="70" width="1160" height="760" stroke="rgba(245,243,238,0.1)" strokeWidth="1" />
                {/* Subtle arch portal */}
                <path
                  data-hero-stroke
                  d="M600 570 V420 C600 350 840 350 840 420 V570"
                  stroke="rgba(224,165,38,0.36)"
                  strokeWidth="1.4"
                />
              </svg>
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'radial-gradient(circle at 65% 48%, rgba(224,165,38,0.12) 0%, rgba(14,34,71,0.42) 45%, rgba(10,24,52,0.92) 100%)',
                }}
              />
            </div>

            {/* Mid Layer (0.5x): Doorway frame arch scaling on scroll */}
            <div
              data-hero-arch="mid"
              aria-hidden="true"
              className="pointer-events-none absolute inset-6 rounded-[10px] border border-[#E0A526]/20 md:inset-10 lg:inset-14"
            />

            {/* Main 12-column Desktop / 4-column Mobile grid */}
            <div className="relative z-10 mx-auto grid w-full max-w-[1200px] grid-cols-4 items-center gap-8 lg:grid-cols-12 lg:gap-10">
              <div data-hero-copy className="col-span-4 lg:col-span-7">
                <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-[#E0A526]">
                  Fakultas Teknik · Universitas Krisnadwipayana
                </p>

                <h1 className="jp-heading mt-4 text-balance text-[clamp(2.15rem,8.8vw,3.25rem)] font-extrabold leading-[1.02] tracking-[-0.03em] text-[#F5F3EE] md:text-[clamp(2.75rem,5.4vw,4.5rem)] xl:text-[clamp(3.5rem,6vw,5.5rem)] xl:leading-[0.95] xl:tracking-[-0.035em]">
                  <span className="block overflow-hidden">
                    <span data-hero-line className="block">
                      Praktikum Fakultas Teknik,
                    </span>
                  </span>
                  <span className="block overflow-hidden">
                    <span data-hero-line className="block text-[#E0A526]">
                      dalam satu perjalanan.
                    </span>
                  </span>
                </h1>

                <p
                  data-hero-paragraph
                  className="mt-5 max-w-[60ch] text-[1.0625rem] leading-[1.65] text-[#E2E6EC]"
                >
                  Satu kartu praktikum memandu Anda melewati empat rumpun laboratorium, alur
                  registrasi, penilaian SIMAK, hingga terbitnya sertifikat resmi.
                </p>

                <div data-hero-actions className="mt-8 flex flex-wrap items-center gap-4">
                  <Link
                    href="/registrasi"
                    className="jp-btn inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[4px] bg-[#E0A526] px-6 py-3 text-[15px] font-semibold text-[#0E2247] hover:bg-[#c9921d]"
                  >
                    <span>Registrasi Sekarang</span>
                    <ArrowRight size={17} aria-hidden="true" />
                  </Link>
                  <Link
                    href="/jadwal"
                    className="jp-btn inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[4px] border border-[#F5F3EE]/40 px-6 py-3 text-[15px] font-semibold text-[#F5F3EE] hover:border-[#E0A526] hover:text-[#E0A526]"
                  >
                    <CalendarDays size={17} aria-hidden="true" />
                    <span>Lihat Jadwal</span>
                  </Link>
                </div>
              </div>

              {/* Empty target slot for the single DOM guide card on desktop */}
              <div
                data-card-slot="gerbang"
                data-hero-inline-card
                className="hidden min-h-[200px] lg:col-span-5 lg:flex lg:items-center lg:justify-center"
                aria-hidden="true"
              />
            </div>
          </div>

          {/* S2 PANEL: WHAT SIPRAM IS (opens via clip-path circle on desktop, stacked on mobile/tablet) */}
          <div
            id="tentang"
            data-s2-panel
            className="jp-s2-panel jp-scene-stage relative flex min-h-[85svh] items-center overflow-hidden border-b border-[#0E2247]/12 bg-[#F5F3EE] px-5 py-20 text-[#14171C] md:px-8 lg:absolute lg:inset-0 lg:z-20 lg:min-h-[100svh] lg:border-b-0 lg:px-12"
          >
            {/* ELITS bridge frame advancing from behind figures at S2 80-100% */}
            <div
              data-s2-elits-bridge
              aria-hidden="true"
              className="jp-s2-elits-bridge pointer-events-none absolute inset-0 hidden items-center justify-center lg:flex"
            >
              <div className="relative h-[58vh] w-[min(680px,62vw)] overflow-hidden rounded-[8px] border-2 border-[#B91C2C]/65 bg-white shadow-[0_32px_80px_-24px_rgba(14,34,71,0.32)]">
                <img
                  src="/assets/sipram/cluster-elits.jpg"
                  alt=""
                  className="h-full w-full object-cover opacity-90"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0E2247]/55 via-transparent to-transparent" />
                <div className="absolute bottom-5 left-6 flex items-center gap-3 text-white">
                  <span className="inline-block h-[2px] w-7 bg-[#E0A526]" />
                  <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.14em]">
                    Rumpun 01 · ELITS
                  </span>
                </div>
              </div>
            </div>

            <div
              data-s2-content
              className="jp-blueprint-surface relative z-10 mx-auto w-full max-w-[1040px] text-center"
            >
              <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-[#0E2247]/70">
                Satu Sistem Terpadu
              </p>

              <h2 className="jp-heading mx-auto mt-6 max-w-[22ch] text-balance text-[clamp(2rem,4vw,3.5rem)] font-extrabold leading-[1.15] tracking-[-0.015em] text-[#0E2247]">
                {statementWords.map((word, idx) => (
                  <span key={idx} data-statement-word className="mr-[0.26em] inline-block">
                    {word}
                  </span>
                ))}
              </h2>

              <dl className="mx-auto mt-14 grid max-w-[820px] grid-cols-1 gap-8 border-t border-[#0E2247]/15 pt-10 sm:grid-cols-3">
                {summaryFigures.map((fig, idx) => (
                  <div key={fig.label} data-stat-wall={idx} className="text-center">
                    <dd
                      data-count-target={fig.value}
                      className="jp-heading tabular-nums text-[clamp(2.5rem,5vw,4rem)] font-bold leading-none text-[#0E2247]"
                    >
                      {fig.value}
                    </dd>
                    <dt className="mt-2.5 text-[16px] font-medium text-[#14171C]/75">
                      {fig.label}
                    </dt>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          7.3 FOUR LAB CLUSTERS — UNIFIED 400vh PINNED STAGE (desktop)
          ============================================================ */}
      <section
        id="laboratorium"
        aria-label="Empat rumpun laboratorium Fakultas Teknik UNKRIS"
        className="relative bg-[#FFFFFF] text-[#14171C]"
      >
        <div className="jp-labs-sticky lg:relative lg:h-[100svh] lg:overflow-hidden">
          {labClusters.map((cluster, index) => {
            const isLight = index % 2 === 0;
            return (
              <article
                key={cluster.key}
                id={cluster.id}
                data-lab-slide={cluster.key}
                className={`jp-lab-slide relative flex min-h-[100svh] items-center overflow-hidden border-b border-[#0E2247]/12 px-5 py-20 md:px-8 lg:absolute lg:inset-0 lg:border-b-0 lg:px-12 ${
                  isLight ? 'bg-[#FFFFFF] text-[#14171C]' : 'bg-[#F5F3EE] text-[#14171C]'
                }`}
                style={{ zIndex: 10 + index }}
              >
                <div className="mx-auto grid w-full max-w-[1200px] grid-cols-4 items-center gap-8 lg:grid-cols-12 lg:gap-12">
                  {/* Text Panel */}
                  <div
                    data-cluster-copy
                    data-mobile-reveal
                    className={`col-span-4 lg:col-span-5 ${
                      cluster.side === 'left' ? 'lg:order-2' : 'lg:order-1'
                    }`}
                  >
                    <div data-cluster-stagger className="flex items-center gap-3">
                      <span
                        className="inline-block h-[2px] w-8"
                        style={{ backgroundColor: cluster.accent }}
                        aria-hidden="true"
                      />
                      <span
                        className="font-mono text-[12px] font-semibold uppercase tracking-[0.14em]"
                        style={{ color: cluster.accent }}
                      >
                        Rumpun 0{index + 1} · {cluster.key}
                      </span>
                    </div>

                    <h2
                      data-cluster-stagger
                      className="jp-heading mt-3 text-balance text-[clamp(2.25rem,4.5vw,3.75rem)] font-extrabold leading-[1.0] tracking-[-0.025em] text-[#0E2247]"
                    >
                      {cluster.name}
                    </h2>

                    <p
                      data-cluster-stagger
                      className="mt-2 text-[15px] font-semibold text-[#14171C]/75"
                    >
                      {cluster.programs}
                    </p>

                    <p
                      data-cluster-stagger
                      className="mt-5 max-w-[60ch] text-[1.0625rem] leading-[1.65] text-[#14171C]/85"
                    >
                      {cluster.description}
                    </p>

                    <div
                      data-cluster-stagger
                      className="mt-6 border-t border-[#0E2247]/12 pt-4"
                    >
                      <p className="font-mono text-[0.75rem] font-medium uppercase tracking-[0.14em] text-[#14171C]/60">
                        Contoh Praktikum
                      </p>
                      <ul className="mt-2.5 space-y-1.5 text-[15px] text-[#14171C]/90">
                        {cluster.samplePracticums.map((item) => (
                          <li key={item} className="flex items-center gap-2.5">
                            <span
                              className="h-1.5 w-1.5 shrink-0 rounded-full"
                              style={{ backgroundColor: cluster.accent }}
                              aria-hidden="true"
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div data-cluster-stagger className="mt-7">
                      <Link
                        href="/jadwal"
                        className="jp-btn inline-flex min-h-[44px] items-center gap-2 rounded-[4px] border px-5 py-2.5 text-[15px] font-semibold hover:text-white"
                        style={{ borderColor: cluster.accent, color: cluster.accent }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = cluster.accent;
                          e.currentTarget.style.color = '#FFFFFF';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = 'transparent';
                          e.currentTarget.style.color = cluster.accent;
                        }}
                      >
                        <span>Lihat jadwal</span>
                        <ArrowRight size={16} aria-hidden="true" />
                      </Link>
                    </div>
                  </div>

                  {/* 4-layer 2.5D Lab Visual */}
                  <div
                    data-mobile-reveal
                    className={`col-span-4 lg:col-span-7 ${
                      cluster.side === 'left' ? 'lg:order-1' : 'lg:order-2'
                    }`}
                  >
                    <JourneyClusterScene
                      cluster={cluster.key}
                      accent={cluster.accent}
                      logo={cluster.logo}
                      photo={cluster.photo}
                      photoAlt={cluster.photoAlt}
                    />
                  </div>
                </div>

                {cluster.key === 'FISKAL' && (
                  <div
                    data-fiskal-exit
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[#0E2247] opacity-0"
                  />
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* ============================================================
          7.4 REGISTRATION FLOW — HORIZONTAL PATH (300svh desktop pin)
          ============================================================ */}
      <section
        id="alur-registrasi"
        className="relative overflow-hidden border-b border-[#0E2247]/12 bg-[#0E2247] text-[#F5F3EE]"
      >
        <div className="jp-flow-sticky flex min-h-[100svh] flex-col justify-center py-20">
          <div className="mx-auto mb-10 w-full max-w-[1200px] px-5 md:px-8 lg:px-12">
            <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-[#E0A526]">
              Alur Enam Stasiun
            </p>
            <h2 className="jp-heading mt-3 text-balance text-[clamp(2.25rem,4.5vw,3.75rem)] font-extrabold leading-[1.0] tracking-[-0.025em] text-[#F5F3EE]">
              Dari pendaftaran hingga sertifikat
            </h2>
            <p className="mt-3 max-w-[54ch] text-[16px] text-[#E2E6EC]">
              Geser ke bawah untuk menelusuri enam stasiun perjalanan kartu praktikum hingga
              berbalik menjadi sertifikat resmi Fakultas Teknik UNKRIS.
            </p>
          </div>

          {/* Desktop horizontal scroll track / Mobile vertical stack */}
          <div className="relative w-full overflow-x-clip px-5 md:px-8 lg:px-0 lg:pt-9">
            <div className="relative mx-auto max-w-[1200px] lg:max-w-none">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-0 right-0 -top-[22px] hidden h-[2px] bg-white/15 lg:block"
              >
                <div data-flow-line className="h-full w-full bg-[#E0A526]" />
              </div>

              <div
                ref={flowTrackRef}
                className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:flex lg:w-max lg:flex-nowrap lg:gap-8 lg:px-[calc(50vw-160px)]"
                style={{ perspective: '1200px' }}
              >
                {flowStations.map((station) => {
                  const Icon = station.icon;
                  return (
                    <article
                      key={station.step}
                      data-flow-station
                      data-mobile-reveal
                      className="relative flex min-h-[248px] flex-col justify-between rounded-[6px] border border-white/18 bg-[#142D5B] p-6 lg:w-[320px] lg:shrink-0"
                    >
                      <span
                        data-station-dot
                        data-passed="false"
                        aria-hidden="true"
                        className="jp-station-dot absolute -top-[28px] left-1/2 hidden h-3.5 w-3.5 -translate-x-1/2 rounded-full lg:block"
                      />
                      <div>
                        <div className="flex items-center justify-between border-b border-white/12 pb-3">
                          <span className="font-mono text-[13px] font-bold text-[#E0A526]">
                            Stasiun {station.step}
                          </span>
                          <Icon size={18} className="text-[#E0A526]" aria-hidden="true" />
                        </div>
                        <h3 className="jp-heading mt-4 text-[22px] font-bold text-white">
                          {station.title}
                        </h3>
                        <p className="mt-2.5 text-[16px] leading-[1.6] text-[#DCE4EE]">
                          {station.detail}
                        </p>
                      </div>

                      <Link
                        href={station.href}
                        className="jp-btn mt-6 inline-flex min-h-[44px] items-center gap-2 self-start rounded-[4px] text-[14px] font-semibold text-[#E0A526] underline-offset-4 hover:underline"
                      >
                        <span>{station.cta}</span>
                        <ArrowRight size={15} aria-hidden="true" />
                      </Link>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          7.5 GALLERY — REAL LAB PHOTOS AT DEPTHS
          ============================================================ */}
      <section
        id="galeri"
        className="relative border-b border-[#0E2247]/12 bg-[#F5F3EE] px-5 py-20 text-[#14171C] md:px-8 md:py-24 lg:px-12 lg:py-28"
      >
        <div className="mx-auto max-w-[1200px]">
          <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-[#0E2247]/70">
                Dokumentasi Nyata
              </p>
              <h2 className="jp-heading mt-2 text-balance text-[clamp(2.25rem,4.5vw,3.75rem)] font-extrabold leading-[1.0] tracking-[-0.025em] text-[#0E2247]">
                Galeri laboratorium
              </h2>
            </div>
            <p className="max-w-[44ch] text-[16px] text-[#14171C]/75">
              Klik atau ketuk foto mana pun untuk membuka tampilan lebih besar. Tekan Escape untuk
              menutup.
            </p>
          </div>

          <JourneyGallery />
        </div>
      </section>

      {/* ============================================================
          7.6 CLOSING (100svh, NOT pinned)
          ============================================================ */}
      <section
        id="penutup"
        className="relative flex min-h-[90svh] items-center bg-[#FFFFFF] px-5 py-20 text-[#14171C] md:px-8 lg:px-12"
      >
        <div className="mx-auto grid w-full max-w-[1200px] grid-cols-4 items-center gap-10 lg:grid-cols-12">
          <div data-mobile-reveal className="col-span-4 lg:col-span-7">
            <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-[#0E2247]/65">
              Akhir Perjalanan · Sertifikat Siap
            </p>
            <h2 className="jp-heading mt-4 text-balance text-[clamp(2.25rem,4.8vw,4rem)] font-extrabold leading-[1.0] tracking-[-0.025em] text-[#0E2247]">
              Siap mendaftar praktikum?
            </h2>
            <p className="mt-5 max-w-[60ch] text-[1.0625rem] leading-[1.65] text-[#14171C]/80">
              Mulai pendaftaran praktikum semester ini atau pantau status verifikasi, tagihan
              Virtual Account BNI, dan sertifikat Anda.
            </p>
            <div data-closing-cta className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/registrasi"
                className="jp-btn inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[4px] bg-[#0E2247] px-7 py-3 text-[15px] font-semibold text-[#F5F3EE] hover:bg-[#193569]"
              >
                <span>Daftar Sekarang</span>
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link
                href="/cek-status"
                className="jp-btn inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[4px] border border-[#0E2247]/30 px-7 py-3 text-[15px] font-semibold text-[#0E2247] hover:border-[#0E2247] hover:bg-[#F5F3EE]"
              >
                <span>Cek Status</span>
              </Link>
            </div>
          </div>

          {/* Target slot untuk kartu tunggal yang berputar 0->180° menjadi sertifikat */}
          <div
            data-card-slot="penutup"
            className="hidden min-h-[220px] items-center justify-center lg:col-span-5 lg:flex"
            aria-hidden="true"
          />
        </div>
      </section>
    </div>
  );
}
