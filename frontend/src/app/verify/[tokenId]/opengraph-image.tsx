import { ImageResponse } from 'next/og';
import { getDb } from '@/lib/mockDb';

export const runtime = 'nodejs';
export const alt = 'Kartu Verifikasi Sertifikat SIPRAM FT UNKRIS';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image({ params }: { params: { tokenId: string } }) {
  const query = decodeURIComponent(params.tokenId).trim();
  const db = getDb();
  const cert = db.certificates.find(
    (c) => c.id.toLowerCase() === query.toLowerCase() || c.tokenId === query,
  );

  const student = cert ? db.users.find((u) => u.id === cert.userId) : undefined;
  const practicum = cert ? db.practicums.find((p) => p.id === cert.practicumId) : undefined;

  const isRevoked = cert?.status === 'REVOKED';
  const studentName = student?.name || 'Sertifikat Tidak Ditemukan';
  const practicumName = practicum?.name || 'Laboratorium Fakultas Teknik UNKRIS';
  const code = practicum?.code || 'SIPRAM';
  const badgeText = !cert
    ? 'BELUM TERDAFTAR'
    : isRevoked
      ? 'SERTIFIKAT DICABUT'
      : 'TERVERIFIKASI ASLI';
  const badgeBg = !cert ? '#475569' : isRevoked ? '#b02a37' : '#1f5c43';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#08243a',
          color: '#ffffff',
          padding: '56px 64px',
          fontFamily: 'sans-serif',
          border: '14px solid #e53b27',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontSize: 22, letterSpacing: 4, color: '#ffb8b0', fontWeight: 700 }}>
              SIPRAM · FT UNKRIS
            </div>
            <div style={{ fontSize: 18, color: '#cbd5e1', marginTop: 4 }}>
              Sistem Informasi Praktikum Laboratorium
            </div>
          </div>
          <div
            style={{
              background: badgeBg,
              color: '#ffffff',
              padding: '12px 24px',
              borderRadius: 10,
              fontSize: 20,
              fontWeight: 700,
              letterSpacing: 1.5,
            }}
          >
            {badgeText}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 24, color: '#cbd5e1' }}>
            {cert ? `${code} · ID ${cert.id}` : 'Verifikasi Kredensial Digital'}
          </div>
          <div style={{ fontSize: 58, fontWeight: 800, lineHeight: 1.1, color: '#ffffff' }}>
            {studentName}
          </div>
          <div style={{ fontSize: 32, color: '#ffb8b0', fontWeight: 600 }}>
            {practicumName}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '2px solid rgba(255,255,255,0.2)',
            paddingTop: 24,
          }}
        >
          <div style={{ display: 'flex', gap: 36 }}>
            {cert && (
              <>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: 16, color: '#94a3b8' }}>NILAI AKHIR</span>
                  <span style={{ fontSize: 34, fontWeight: 800 }}>{cert.finalScore}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: 16, color: '#94a3b8' }}>PREDIKAT</span>
                  <span style={{ fontSize: 34, fontWeight: 800, color: '#ffb8b0' }}>
                    {cert.letterGrade}
                  </span>
                </div>
              </>
            )}
          </div>
          <div style={{ fontSize: 18, color: '#cbd5e1' }}>
            Ed25519 + ML-DSA-87 · W3C Verifiable Credential
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
