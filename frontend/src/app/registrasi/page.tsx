'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpenCheck, CircleAlert, ClipboardCheck } from 'lucide-react';
import { API_ROOT, readApiError } from '@/lib/api';

type Practicum = { id: string; code: string; name: string; department: string; credits: number; quota: number; fee: string | number; status: string; _count?: { registrations: number } };

export default function RegistrationPage() {
  const [items, setItems] = useState<Practicum[]>([]);
  const [selected, setSelected] = useState('');
  const [hasToken, setHasToken] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('sipram_access_token');
    setHasToken(Boolean(token));
    if (!token) { setLoading(false); return; }
    fetch(`${API_ROOT}/practicums?status=ACTIVE`, { headers: { Authorization: `Bearer ${token}` } })
      .then(async response => { if (!response.ok) throw new Error(await readApiError(response)); return response.json(); })
      .then((data: Practicum[]) => { setItems(Array.isArray(data) ? data : []); if (data?.[0]) setSelected(data[0].id); })
      .catch(err => setError(err instanceof Error ? err.message : 'Daftar praktikum belum dapat dimuat.'))
      .finally(() => setLoading(false));
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault(); if (!selected) return;
    setBusy(true); setError(''); setMessage('');
    try {
      const token = localStorage.getItem('sipram_access_token');
      const response = await fetch(`${API_ROOT}/registrations`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ practicumId: selected }) });
      if (!response.ok) throw new Error(await readApiError(response));
      setMessage('Pendaftaran berhasil dikirim. Cek status pendaftaranmu untuk melihat perkembangannya.');
    } catch (err) { setError(err instanceof Error ? err.message : 'Pendaftaran belum dapat diproses.'); }
    finally { setBusy(false); }
  }

  return <div className="portal-subpage"><div className="subpage-kicker">SIPRAM / REGISTRASI</div><div className="subpage-heading"><div><span className="eyebrow">MULAI LANGKAH BERIKUTNYA</span><h1>Registrasi<br /><span>praktikum.</span></h1><p>Pilih praktikum aktif, kirim pendaftaran, lalu pantau statusnya dari akunmu.</p></div><div className="subpage-symbol"><BookOpenCheck size={31} /></div></div>
    <div className="registration-layout"><div className="portal-card"><div className="portal-card-title"><span>01 / PILIH PRAKTIKUM</span><ClipboardCheck size={18} /></div>
      {!hasToken ? <div className="empty-state"><CircleAlert size={23} /><h2>Masuk untuk melanjutkan</h2><p>Registrasi praktikum terhubung dengan akun mahasiswa agar status dan jadwalmu tersimpan.</p><Link href="/login" className="button button-primary">Login atau buat akun <ArrowRight size={15} /></Link></div> : loading ? <p className="loading-copy">Memuat praktikum aktif…</p> : items.length === 0 ? <div className="empty-state"><h2>Belum ada praktikum aktif</h2><p>Periksa kembali nanti atau hubungi pengelola laboratorium untuk informasi periode registrasi.</p></div> : <form className="portal-form" onSubmit={submit}><label>Pilih mata praktikum<select value={selected} onChange={event => setSelected(event.target.value)}>{items.map(item => <option value={item.id} key={item.id}>{item.code} — {item.name}</option>)}</select></label>{items.filter(item => item.id === selected).map(item => <div className="practicum-summary" key={item.id}><span className="status-pill">PENDAFTARAN AKTIF</span><h2>{item.name}</h2><p>{item.department} · {item.credits} SKS</p><div><span>Kuota</span><strong>{item._count?.registrations ?? '—'} / {item.quota} terdaftar</strong></div><div><span>Biaya</span><strong>Rp {Number(item.fee).toLocaleString('id-ID')}</strong></div></div>)}{error && <div className="form-alert" role="alert">{error}</div>}{message && <div className="form-success" role="status">{message}<Link href="/cek-status">Lihat status <ArrowRight size={13} /></Link></div>}<button className="button button-primary form-submit" disabled={busy || !selected}>{busy ? 'Mengirim…' : 'Kirim pendaftaran'} <ArrowRight size={16} /></button></form>}
    </div><aside className="registration-aside"><span className="eyebrow">SEBELUM MENDAFTAR</span><h2>Sudah siap?</h2><ul><li>Pastikan prasyarat mata praktikum sudah terpenuhi.</li><li>Periksa kuota yang tersedia dan informasi biaya.</li><li>Pantau status persetujuan melalui menu Cek Status.</li></ul><Link href="/#panduan">Baca panduan registrasi <ArrowRight size={14} /></Link></aside></div>
  </div>;
}
