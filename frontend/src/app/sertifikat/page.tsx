'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Award, Printer, ShieldCheck } from 'lucide-react';

export default function CertificateLookupPage() {
  const router = useRouter();
  const [certificateId, setCertificateId] = useState('');
  function submit(event: FormEvent) { event.preventDefault(); if (certificateId.trim()) router.push(`/verify/${encodeURIComponent(certificateId.trim())}`); }
  return <div className="portal-subpage certificate-lookup"><div className="subpage-kicker">SIPRAM / SERTIFIKAT</div><div className="certificate-hero"><div className="certificate-icon"><Award size={28} /></div><span className="eyebrow">DOKUMEN AKADEMIK DIGITAL</span><h1>Periksa keaslian<br /><span>sertifikat.</span></h1><p>Masukkan ID sertifikat untuk melihat detail dan mencetak salinan dokumen.</p><form className="certificate-search" onSubmit={submit}><label htmlFor="certificate-id">ID Sertifikat</label><div><input id="certificate-id" required value={certificateId} onChange={e => setCertificateId(e.target.value)} placeholder="Masukkan ID sertifikat" /><button className="button button-primary">Cek sertifikat <ArrowRight size={15} /></button></div></form><div className="certificate-assurance"><ShieldCheck size={15} /><span>Detail ditampilkan dari catatan sertifikat SIPRAM</span></div></div>
    <div className="certificate-bottom"><div><strong>Sudah menemukan sertifikat?</strong><span>Gunakan fitur cetak dari halaman hasil pemeriksaan.</span></div><Printer size={20} /></div>
  </div>;
}
