'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarDays, Clock3, MapPin } from 'lucide-react';
import { API_ROOT, readApiError } from '@/lib/api';

type Registration = { id: string; practicumId: string; practicum: { code: string; name: string } };
type Session = { id: string; sessionNumber: number; title: string; description?: string; scheduledAt: string; duration: number; location?: string; isOnline: boolean; meetingUrl?: string };
type ScheduleItem = Session & { practicum: { code: string; name: string } };

export default function SchedulePage() {
  const [hasToken, setHasToken] = useState(false);
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<ScheduleItem[]>([]);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    const token = localStorage.getItem('sipram_access_token'); setHasToken(Boolean(token));
    if (!token) { setLoading(false); return; }
    setLoading(true); setError('');
    try {
      const response = await fetch(`${API_ROOT}/registrations/my`, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
      if (!response.ok) throw new Error(await readApiError(response));
      const registrations = await response.json() as Registration[];
      const details = await Promise.all(registrations.map(async registration => {
        const detailResponse = await fetch(`${API_ROOT}/practicums/${registration.practicumId}`, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
        if (!detailResponse.ok) return [];
        const practicum = await detailResponse.json();
        return (practicum.sessions || []).map((session: Session) => ({ ...session, practicum: { code: practicum.code, name: practicum.name } }));
      }));
      setItems(details.flat().sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()));
    } catch (err) { setError(err instanceof Error ? err.message : 'Jadwal belum dapat dimuat.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  return <div className="portal-subpage"><div className="subpage-kicker">SIPRAM / JADWAL</div><div className="subpage-heading"><div><span className="eyebrow">RENCANAKAN SESI BELAJARMU</span><h1>Jadwal<br /><span>praktikum.</span></h1><p>Jadwal sesi dari praktikum yang terhubung ke akunmu.</p></div><div className="subpage-symbol"><CalendarDays size={31} /></div></div><div className="portal-card status-card"><div className="portal-card-title"><span>SESI PRAKTIKUM</span></div>
    {!hasToken ? <div className="empty-state"><h2>Masuk untuk melihat jadwal</h2><p>Jadwal personal tersedia setelah kamu login.</p><Link href="/login" className="button button-primary">Login <ArrowRight size={15} /></Link></div> : loading ? <p className="loading-copy">Memuat jadwal…</p> : error ? <div className="form-alert">{error}<button onClick={() => void load()}>Coba lagi</button></div> : items.length === 0 ? <div className="empty-state"><h2>Belum ada sesi terjadwal</h2><p>Sesi praktikum yang sudah dibuat pengajar akan tampil di sini.</p><Link href="/registrasi" className="button button-primary">Lihat registrasi <ArrowRight size={15} /></Link></div> : <div className="schedule-list">{items.map(item => <article className="schedule-item" key={item.id}><div className="schedule-date"><strong>{new Date(item.scheduledAt).toLocaleDateString('id-ID', { day: '2-digit' })}</strong><span>{new Date(item.scheduledAt).toLocaleDateString('id-ID', { month: 'short', year: 'numeric' })}</span></div><div className="schedule-item-info"><span>{item.practicum.code} · SESI {item.sessionNumber}</span><h2>{item.title}</h2><p>{item.practicum.name}</p><div className="schedule-meta"><span><Clock3 size={13} />{new Date(item.scheduledAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} · {item.duration} menit</span><span><MapPin size={13} />{item.isOnline ? 'Daring' : item.location || 'Lokasi menyusul'}</span></div></div>{item.isOnline && item.meetingUrl && <a className="schedule-join" href={item.meetingUrl} target="_blank" rel="noreferrer">Buka sesi <ArrowRight size={13} /></a>}</article>)}</div>}
  </div></div>;
}
