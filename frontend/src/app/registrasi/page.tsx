'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpenCheck, CircleAlert, ClipboardCheck } from 'lucide-react';
import { apiFetch, readApiError } from '@/lib/api';
import { useAuth } from '@/components/AuthProvider';

type Practicum = {
  id: string;
  code: string;
  name: string;
  department: string;
  rumpun?: string;
  credits: number;
  quota: number;
  fee: string | number;
  status: string;
  _count?: { registrations: number };
};

export default function RegistrationPage() {
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<Practicum[]>([]);
  const [selected, setSelected] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    apiFetch('/practicums?status=ACTIVE')
      .then(async (response) => {
        if (!response.ok) throw new Error(await readApiError(response));
        return response.json();
      })
      .then((data: Practicum[]) => {
        const list = Array.isArray(data) ? data : [];
        setItems(list);
        if (list[0]) setSelected(list[0].id);
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Daftar praktikum belum dapat dimuat.'),
      )
      .finally(() => setLoading(false));
  }, [authLoading, user]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!selected) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const response = await apiFetch('/registrations', {
        method: 'POST',
        body: JSON.stringify({ practicumId: selected }),
      });
      if (!response.ok) throw new Error(await readApiError(response));
      setMessage('Pendaftaran berhasil dikirim. Cek status pendaftaranmu untuk persetujuan dan pembayaran.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Pendaftaran belum dapat diproses.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="portal-subpage">
      <div className="subpage-kicker">SIPRAM · Registrasi</div>
      <div className="subpage-heading">
        <div>
          <span className="eyebrow">Pendaftaran Semester Berjalan</span>
          <h1>
            Registrasi <span>praktikum.</span>
          </h1>
          <p>Pilih praktikum aktif, kirim pendaftaran, lalu pantau statusnya dari akunmu.</p>
        </div>
        <div className="subpage-symbol">
          <BookOpenCheck size={28} aria-hidden="true" />
        </div>
      </div>

      <div className="registration-layout">
        <div className="portal-card">
          <div className="portal-card-title">
            <span>01. Pilih Mata Praktikum</span>
            <ClipboardCheck size={18} aria-hidden="true" />
          </div>
          {authLoading || (user && loading) ? (
            <p className="loading-copy">Memuat praktikum aktif…</p>
          ) : !user ? (
            <div className="empty-state">
              <CircleAlert size={22} aria-hidden="true" />
              <h2>Masuk untuk melanjutkan</h2>
              <p>
                Registrasi praktikum terhubung dengan akun mahasiswa agar status, pembayaran, dan
                kartu praktikum tersimpan.
              </p>
              <Link href="/login" className="button button-primary">
                <span>Masuk atau buat akun</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          ) : user.role !== 'MAHASISWA' ? (
            <div className="empty-state">
              <CircleAlert size={22} aria-hidden="true" />
              <h2>Akun Pengelola Terdeteksi</h2>
              <p>
                Anda masuk sebagai {user.role}. Gunakan Portal Kerja untuk mengelola persetujuan,
                nilai, dan penerbitan sertifikat.
              </p>
              <Link href="/portal" className="button button-primary">
                <span>Buka Portal Kerja</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          ) : items.length === 0 ? (
            <div className="empty-state">
              <h2>Belum ada praktikum aktif</h2>
              <p>
                Periksa kembali nanti atau hubungi Kepala Lab untuk informasi periode registrasi.
              </p>
            </div>
          ) : (
            <form className="portal-form" onSubmit={submit}>
              <label>
                Pilih mata praktikum
                <select value={selected} onChange={(event) => setSelected(event.target.value)}>
                  {items.map((item) => (
                    <option value={item.id} key={item.id}>
                      {item.code} — {item.name}
                    </option>
                  ))}
                </select>
              </label>
              {items
                .filter((item) => item.id === selected)
                .map((item) => (
                  <div className="practicum-summary" key={item.id}>
                    <div className="status-meta">
                      <span>Pendaftaran Aktif</span>
                      <span aria-hidden="true">·</span>
                      <span className="mono-num">{item.code}</span>
                      {item.rumpun && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Rumpun {item.rumpun}</span>
                        </>
                      )}
                    </div>
                    <h2>{item.name}</h2>
                    <p>
                      {item.department} · <span className="mono-num">{item.credits} SKS</span>
                    </p>
                    <div>
                      <span>Kuota</span>
                      <strong className="mono-num">
                        {item._count?.registrations ?? '—'} / {item.quota} terdaftar
                      </strong>
                    </div>
                    <div>
                      <span>Biaya</span>
                      <strong className="mono-num">
                        Rp {Number(item.fee).toLocaleString('id-ID')}
                      </strong>
                    </div>
                  </div>
                ))}
              {error && (
                <div className="form-alert" role="alert">
                  {error}
                </div>
              )}
              {message && (
                <div className="form-success" role="status">
                  {message}
                  <Link href="/cek-status">
                    <span>Lihat status & bayar VA/QRIS</span>
                    <ArrowRight size={13} aria-hidden="true" />
                  </Link>
                </div>
              )}
              <button className="button button-primary form-submit" disabled={busy || !selected}>
                <span>{busy ? 'Mengirim…' : 'Kirim pendaftaran'}</span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </form>
          )}
        </div>

        <aside className="registration-aside">
          <span className="eyebrow">Sebelum Mendaftar</span>
          <h2>Sudah siap?</h2>
          <ul>
            <li>Pastikan prasyarat mata praktikum sudah terpenuhi.</li>
            <li>Pendaftaran akan diverifikasi Kepala Lab sebelum tagihan VA BNI / QRIS diterbitkan.</li>
            <li>Pantau status persetujuan dan cetak Kartu Praktikum melalui menu Cek Status.</li>
          </ul>
          <Link href="/panduan">
            <span>Baca panduan pendaftaran</span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </aside>
      </div>
    </div>
  );
}
