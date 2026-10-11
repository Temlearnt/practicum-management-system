'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, RefreshCw, ClipboardList, CircleAlert } from 'lucide-react';
import { API_ROOT, readApiError } from '@/lib/api';

type Registration = { id: string; status: string; registeredAt: string; practicum: { code: string; name: string; department: string; fee: number | string }; payments?: { status: string }[] };
const statusLabel: Record<string, string> = { PENDING: 'Menunggu persetujuan', APPROVED: 'Disetujui', PAID: 'Pembayaran terverifikasi', REJECTED: 'Belum disetujui', CANCELLED: 'Dibatalkan', COMPLETED: 'Selesai' };

export default function StatusPage() {
  const [rows, setRows] = useState<Registration[]>([]);
  const [hasToken, setHasToken] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    const token = localStorage.getItem('sipram_access_token');
    setHasToken(Boolean(token));
    if (!token) { setLoading(false); return; }
    setLoading(true); setError('');
    try {
      const response = await fetch(`${API_ROOT}/registrations/my`, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
      if (!response.ok) throw new Error(await readApiError(response));
      setRows(await response.json());
    } catch (err) { setError(err instanceof Error ? err.message : 'Status belum dapat dimuat.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  return <div className="portal-subpage"><div className="subpage-kicker">SIPRAM / CEK STATUS</div><div className="subpage-heading"><div><span className="eyebrow">PEMBARUAN PENDAFTARAN</span><h1>Cek status<br /><span>praktikum.</span></h1><p>Lihat perkembangan pendaftaran dan pembayaran yang terhubung ke akunmu.</p></div><div className="subpage-symbol"><ClipboardList size={31} /></div></div>
    <div className="portal-card status-card"><div className="portal-card-title"><span>RIWAYAT PENDAFTARAN</span>{hasToken && <button className="icon-button" onClick={() => void load()} disabled={loading} aria-label="Muat ulang"><RefreshCw size={16} className={loading ? 'spin-icon' : ''} /></button>}</div>
      {!hasToken ? <div className="empty-state"><CircleAlert size={23} /><h2>Masuk untuk melihat status</h2><p>Status pendaftaran hanya dapat dilihat oleh pemilik akun.</p><Link href="/login" className="button button-primary">Login <ArrowRight size={15} /></Link></div> : loading ? <p className="loading-copy">Memuat riwayat pendaftaran…</p> : error ? <div className="form-alert">{error}<button onClick={() => void load()}>Coba lagi</button></div> : rows.length === 0 ? <div className="empty-state"><h2>Belum ada pendaftaran</h2><p>Praktikum yang kamu daftarkan akan muncul di sini.</p><Link href="/registrasi" className="button button-primary">Cari praktikum <ArrowRight size={15} /></Link></div> : <div className="registration-list">{rows.map(row => <article className="registration-row" key={row.id}><div className="registration-row-icon"><ClipboardList size={18} /></div><div className="registration-row-main"><span>{row.practicum.code} · {row.practicum.department}</span><h2>{row.practicum.name}</h2><p>Terdaftar {new Date(row.registeredAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p></div><div className="registration-row-status"><span className={`status-pill status-${row.status.toLowerCase()}`}>{statusLabel[row.status] || row.status}</span><span>Rp {Number(row.practicum.fee).toLocaleString('id-ID')}</span></div></article>)}</div>}
    </div>
  </div>;
}
