import type { MetadataRoute } from 'next';
import { getDb } from '@/lib/mockDb';

export const dynamic = 'force-dynamic';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_APP_URL || 'https://sipram.ft-unkris.ac.id';
  const db = getDb();
  const staticRoutes = ['', '/panduan', '/registrasi', '/jadwal', '/sertifikat'].map((route) => ({
    url: `${base}${route}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: route === '' ? 1 : 0.8,
  }));

  const certRoutes = db.certificates.slice(0, 50).map((c) => ({
    url: `${base}/verify/${encodeURIComponent(c.id)}`,
    lastModified: new Date(c.issuedAt),
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }));

  const nims = Array.from(
    new Set(
      db.certificates
        .map((c) => db.users.find((u) => u.id === c.userId)?.nim)
        .filter((nim): nim is string => Boolean(nim)),
    ),
  );
  const portfolioRoutes = nims.slice(0, 50).map((nim) => ({
    url: `${base}/portofolio/${encodeURIComponent(nim)}`,
    lastModified: new Date(),
    changeFrequency: 'monthly' as const,
    priority: 0.65,
  }));

  return [...staticRoutes, ...certRoutes, ...portfolioRoutes];
}
