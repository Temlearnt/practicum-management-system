import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'SIPRAM · Sistem Informasi Praktikum FT UNKRIS',
    short_name: 'SIPRAM',
    description:
      'Registrasi, jadwal, pembayaran Midtrans, presensi QR, penilaian berjenjang, dan sertifikasi kriptografi pasca-kuantum Fakultas Teknik UNKRIS.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    background_color: '#08243a',
    theme_color: '#08243a',
    lang: 'id',
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
