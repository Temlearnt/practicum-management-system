import type { Metadata } from 'next';
import { getDb } from '@/lib/mockDb';

export async function generateMetadata({
  params,
}: {
  params: { tokenId: string };
}): Promise<Metadata> {
  const query = decodeURIComponent(params.tokenId).trim();
  const db = getDb();
  const cert = db.certificates.find(
    (c) => c.id.toLowerCase() === query.toLowerCase() || c.tokenId === query,
  );

  if (!cert) {
    return {
      title: `Verifikasi Sertifikat · SIPRAM FT UNKRIS`,
      description: 'Periksa keaslian sertifikat praktikum kriptografi pasca-kuantum Fakultas Teknik UNKRIS.',
    };
  }

  const student = db.users.find((u) => u.id === cert.userId);
  const practicum = db.practicums.find((p) => p.id === cert.practicumId);
  const title =
    cert.status === 'REVOKED'
      ? `[DICABUT] Sertifikat ${practicum?.code || ''} · ${student?.name || ''}`
      : `Sertifikat Terverifikasi: ${student?.name || 'Mahasiswa'} — ${practicum?.name || 'Praktikum'} (${cert.letterGrade})`;
  const description = `Sertifikat resmi SIPRAM FT UNKRIS (${cert.id} · Token #${cert.tokenId}) dengan nilai ${cert.finalScore} (${cert.letterGrade}), dilindungi tanda tangan hybrid Ed25519 + ML-DSA-87.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'article',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

export default function VerifyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
