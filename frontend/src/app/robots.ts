import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/panduan', '/registrasi', '/jadwal', '/sertifikat', '/verify/', '/portofolio/'],
        disallow: ['/api/', '/portal', '/cek-status', '/login'],
      },
    ],
    sitemap: '/sitemap.xml',
  };
}
