'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Award, CheckCircle2, Printer, ShieldCheck } from 'lucide-react';
import { API_ROOT, readApiError } from '@/lib/api';

type Certificate = { id: string; status: string; finalScore: number | string; letterGrade: string; issuedAt?: string; createdAt?: string; metadataUrl?: string; metadataIpfsHash?: string; student?: { name: string; nim?: string; walletAddress?: string }; practicum?: { name: string; code: string; department?: string } };

export default function VerifyPage() {
  const params = useParams<{ tokenId: string }>();
  const certificateId = params.tokenId;
  const [certificate, setCertificate] = useState<Certificate | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!certificateId) return;
    fetch(`${API_ROOT}/certificates/verify/${encodeURIComponent(certificateId)}`, { cache: 'no-store' })
      .then(async response => { if (!response.ok) throw new Error(await readApiError(response)); return response.json(); })
      .then(setCertificate)
      .catch(err => setError(err instanceof Error ? err.message : 'Sertifikat tidak dapat diperiksa.'))
      .finally(() => setLoading(false));
  }, [certificateId]);

  if (loading) return <div className="portal-subpage"><p className="loading-copy">Memeriksa sertifikat…</p></div>;
  if (error || !certificate) return <div className="portal-subpage verify-error"><Link href="/sertifikat" className="back-link"><ArrowLeft size={15} /> Kembali ke cek sertifikat</Link><div className="empty-state"><ShieldCheck size={26} /><h1>Sertifikat belum ditemukan</h1><p>{error || 'ID sertifikat tidak cocok dengan catatan yang tersedia.'}</p><Link href="/sertifikat" className="button button-primary">Coba ID lain</Link></div></div>;

  const issued = certificate.issuedAt || certificate.createdAt;
  return <div className="portal-subpage verify-page"><Link href="/sertifikat" className="back-link no-print"><ArrowLeft size={15} /> Kembali ke cek sertifikat</Link><div className="verify-toolbar no-print"><div><span className="eyebrow">HASIL PEMERIKSAAN</span><h1>Sertifikat ditemukan.</h1></div><button className="button button-primary" onClick={() => window.print()}><Printer size={16} /> Cetak sertifikat</button></div>
    <article className="certificate-paper"><div className="certificate-paper-border"><div className="certificate-paper-brand"><span className="site-brand-mark">S</span><span>SIPRAM<small>PORTAL PRAKTIKUM</small></span></div><div className="certificate-paper-seal"><Award size={29} /></div><span className="certificate-paper-kicker">SERTIFIKAT PENYELESAIAN PRAKTIKUM</span><h2>Sertifikat<br /><span>Praktikum</span></h2><p className="certificate-recipient-intro">Dengan ini menyatakan bahwa</p><h3>{certificate.student?.name || 'Mahasiswa'}</h3>{certificate.student?.nim && <p className="certificate-nim">NIM {certificate.student.nim}</p>}<p className="certificate-description">telah menyelesaikan kegiatan praktikum</p><strong className="certificate-practicum">{certificate.practicum?.name || 'Praktikum'}{certificate.practicum?.code ? ` · ${certificate.practicum.code}` : ''}</strong><div className="certificate-score"><div><span>NILAI AKHIR</span><strong>{Number(certificate.finalScore).toLocaleString('id-ID')}</strong></div><i/><div><span>PREDIKAT</span><strong>{certificate.letterGrade}</strong></div></div><div className="certificate-paper-footer"><div><span>ID SERTIFIKAT</span><strong>{certificate.id}</strong></div><div><span>TANGGAL TERBIT</span><strong>{issued ? new Date(issued).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '—'}</strong></div><div className="certificate-signature"><span>STATUS</span><strong><CheckCircle2 size={14} /> {certificate.status}</strong></div></div><div className="certificate-watermark">S</div></div></article>
    <div className="verify-proof no-print"><ShieldCheck size={18} /><span>Data sertifikat ditampilkan sesuai catatan SIPRAM. Status: <strong>{certificate.status}</strong>.</span></div>
  </div>;
}
