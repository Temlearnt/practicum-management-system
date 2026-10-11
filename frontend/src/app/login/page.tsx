'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, LockKeyhole, ShieldCheck } from 'lucide-react';
import { API_ROOT, readApiError } from '@/lib/api';

type AuthResult = { accessToken: string; refreshToken: string; user: { name: string; email: string; role: string } };

export default function LoginPage() {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', email: '', nim: '', password: '' });

  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const endpoint = creating ? 'auth/register' : 'auth/login/email';
      const payload = creating ? { ...form, role: 'MAHASISWA' } : { email: form.email, password: form.password };
      const response = await fetch(`${API_ROOT}/${endpoint}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (!response.ok) throw new Error(await readApiError(response));
      const result = await response.json() as AuthResult;
      localStorage.setItem('sipram_access_token', result.accessToken);
      localStorage.setItem('sipram_refresh_token', result.refreshToken);
      localStorage.setItem('sipram_user', JSON.stringify(result.user));
      router.push('/cek-status');
    } catch (err) { setError(err instanceof Error ? err.message : 'Tidak dapat menghubungi server.'); }
    finally { setBusy(false); }
  }

  return <div className="auth-page"><div className="auth-aside"><Link href="/" className="back-link"><ArrowLeft size={15} /> Kembali ke beranda</Link><div className="auth-aside-copy"><span className="eyebrow eyebrow-light">SIPRAM / PORTAL MAHASISWA</span><h1>Siapkan dirimu<br />untuk <span>praktik.</span></h1><p>Akses registrasi praktikum, jadwal sesi, status pendaftaran, dan sertifikatmu dari satu tempat.</p></div><div className="auth-aside-bottom"><ShieldCheck size={17} /><span>AKSES AKADEMIK YANG AMAN & TERINTEGRASI</span></div></div>
    <div className="auth-main"><div className="auth-card"><div className="auth-icon"><LockKeyhole size={20} /></div><div className="eyebrow">{creating ? 'AKUN MAHASISWA' : 'SELAMAT DATANG KEMBALI'}</div><h2>{creating ? 'Buat akun SIPRAM' : 'Masuk ke akunmu'}</h2><p className="auth-description">{creating ? 'Lengkapi data berikut untuk membuat akun mahasiswa.' : 'Gunakan email dan kata sandi yang terdaftar.'}</p>
      <form className="portal-form" onSubmit={submit}>
        {creating && <><label>Nama lengkap<input required autoComplete="name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Nama sesuai identitas" /></label><label>NIM<input required autoComplete="off" value={form.nim} onChange={e => setForm({ ...form, nim: e.target.value })} placeholder="Nomor induk mahasiswa" /></label></>}
        <label>Email<input required type="email" autoComplete="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="nama@kampus.ac.id" /></label>
        <label>Kata sandi<input required type="password" minLength={8} autoComplete={creating ? 'new-password' : 'current-password'} value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder="Minimal 8 karakter" /></label>
        {error && <div className="form-alert" role="alert">{error}</div>}
        <button className="button button-primary form-submit" disabled={busy}>{busy ? 'Memproses…' : creating ? 'Buat akun' : 'Masuk'} <ArrowRight size={16} /></button>
      </form>
      <div className="auth-switch">{creating ? 'Sudah memiliki akun?' : 'Belum memiliki akun?'} <button onClick={() => { setCreating(!creating); setError(''); }}>{creating ? 'Masuk' : 'Buat akun'}</button></div>
      <div className="auth-footnote">Dengan masuk, kamu dapat melihat jadwal dan status pendaftaran yang terhubung ke akunmu.</div>
      <Link className="auth-alt-link" href="/sertifikat">Ingin memeriksa sertifikat publik? <span>Cek sertifikat <ArrowRight size={13} /></span></Link>
    </div></div></div>;
}
