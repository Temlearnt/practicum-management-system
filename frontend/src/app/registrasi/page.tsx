'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpenCheck,
  Check,
  CircleAlert,
  ClipboardCheck,
  Search,
} from 'lucide-react';
import { apiFetch, readApiError } from '@/lib/api';
import { useAuth } from '@/components/AuthProvider';
import { useToast } from '@/components/ToastProvider';
import { CardListSkeleton } from '@/components/Skeleton';

type Practicum = {
  id: string;
  code: string;
  name: string;
  description?: string;
  department: string;
  rumpun?: string;
  credits: number;
  quota: number;
  fee: string | number;
  status: string;
  _count?: { registrations: number; sessions?: number };
};

const RUMPUN_FILTERS = ['Semua', 'ELITS', 'ARSIP', 'MENTRI', 'FISKAL'] as const;

export default function RegistrationPage() {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const [items, setItems] = useState<Practicum[]>([]);
  const [selected, setSelected] = useState('');
  const [search, setSearch] = useState('');
  const [rumpunFilter, setRumpunFilter] = useState<(typeof RUMPUN_FILTERS)[number]>('Semua');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    apiFetch('/practicums?status=ACTIVE')
      .then(async (response) => {
        if (!response.ok) throw new Error(await readApiError(response));
        return response.json();
      })
      .then((data: Practicum[]) => {
        const list = Array.isArray(data) ? data : [];
        setItems(list);
        if (list[0]) setSelected((prev) => prev || list[0].id);
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Daftar praktikum belum dapat dimuat.'),
      )
      .finally(() => setLoading(false));
  }, []);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const matchesRumpun =
        rumpunFilter === 'Semua' ||
        (item.rumpun || '').toUpperCase() === rumpunFilter;
      const matchesQuery =
        !q ||
        item.code.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.department.toLowerCase().includes(q);
      return matchesRumpun && matchesQuery;
    });
  }, [items, rumpunFilter, search]);

  const selectedItem = useMemo(
    () => items.find((item) => item.id === selected) || filteredItems[0] || null,
    [items, filteredItems, selected],
  );

  const isStaff = Boolean(user && user.role !== 'MAHASISWA');

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!selectedItem || !user || user.role !== 'MAHASISWA') return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const response = await apiFetch('/registrations', {
        method: 'POST',
        body: JSON.stringify({ practicumId: selectedItem.id }),
      });
      if (!response.ok) throw new Error(await readApiError(response));
      const successText = `Pendaftaran ${selectedItem.code} (${selectedItem.name}) berhasil dikirim. Cek status pendaftaran untuk persetujuan Kalab dan pembayaran Midtrans.`;
      setMessage(successText);
      showToast('Pendaftaran praktikum berhasil dikirim.', 'success', selectedItem.code);
      setItems((prev) =>
        prev.map((it) =>
          it.id === selectedItem.id
            ? {
                ...it,
                _count: {
                  ...it._count,
                  registrations: (it._count?.registrations ?? 0) + 1,
                },
              }
            : it,
        ),
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Pendaftaran belum dapat diproses.';
      setError(msg);
      showToast(msg, 'error', 'Gagal Mendaftar');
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
          <p>
            Jelajahi mata praktikum aktif dari 4 rumpun laboratorium (ELITS, ARSIP, MENTRI,
            FISKAL). Masuk sebagai mahasiswa saat siap mengirim pendaftaran.
          </p>
        </div>
        <div className="subpage-symbol">
          <BookOpenCheck size={28} aria-hidden="true" />
        </div>
      </div>

      {loading ? (
        <CardListSkeleton count={6} />
      ) : items.length === 0 ? (
        <div className="portal-card">
          <div className="empty-state">
            <h2>Belum ada praktikum aktif</h2>
            <p>Periksa kembali nanti atau hubungi Kepala Lab untuk jadwal periode registrasi.</p>
          </div>
        </div>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[1.35fr_0.9fr]">
          {/* Left: Interactive Practicum Browser */}
          <section className="portal-card">
            <div className="portal-card-title">
              <span>01. Jelajahi Mata Praktikum Aktif ({filteredItems.length})</span>
              <ClipboardCheck size={18} aria-hidden="true" />
            </div>

            <div className="mt-4 space-y-3">
              <div className="relative">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari kode praktikum, nama mata kuliah, atau prodi…"
                  className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 text-sm text-[#08243a] focus:border-[#e53b27] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter rumpun">
                {RUMPUN_FILTERS.map((rf) => {
                  const active = rumpunFilter === rf;
                  return (
                    <button
                      key={rf}
                      type="button"
                      onClick={() => setRumpunFilter(rf)}
                      className={`min-h-[38px] whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[#08243a] text-white'
                          : 'border border-slate-200 bg-[#F8FAFC] text-slate-600 hover:border-slate-300 hover:text-[#08243a]'
                      }`}
                    >
                      {rf === 'Semua' ? 'Semua Rumpun' : rf}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 divide-y divide-slate-200 border-t border-slate-200">
              {filteredItems.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  Tidak ada praktikum yang cocok dengan filter pencarian.
                </p>
              ) : (
                filteredItems.map((item) => {
                  const isSelected = selectedItem?.id === item.id;
                  const registered = item._count?.registrations ?? 0;
                  const remaining = Math.max(0, item.quota - registered);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelected(item.id);
                        setError('');
                        setMessage('');
                      }}
                      className={`flex w-full items-start justify-between gap-4 px-3 py-4 text-left transition-colors ${
                        isSelected ? 'bg-[#F8FAFC]' : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="mono-num font-semibold text-[#e53b27]">
                            {item.code}
                          </span>
                          {item.rumpun && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-medium text-slate-600">
                                Rumpun {item.rumpun}
                              </span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className="mono-num">{item.credits} SKS</span>
                        </div>
                        <h2 className="mt-1 font-display text-base font-bold text-[#08243a]">
                          {item.name}
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-500">{item.department}</p>
                        {item.description && (
                          <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                            {item.description}
                          </p>
                        )}
                      </div>

                      <div className="shrink-0 text-right">
                        <strong className="mono-num block text-sm font-bold text-[#08243a]">
                          Rp {Number(item.fee).toLocaleString('id-ID')}
                        </strong>
                        <span
                          className={`mono-num mt-1 block text-xs ${
                            remaining <= 3 ? 'font-semibold text-[#e53b27]' : 'text-slate-500'
                          }`}
                        >
                          Sisa {remaining}/{item.quota} kuota
                        </span>
                        {isSelected && (
                          <span className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#1f5c43]">
                            <Check size={13} aria-hidden="true" />
                            Dipilih
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </section>

          {/* Right: Selected Summary & Submit */}
          <aside className="space-y-5 lg:sticky lg:top-24">
            <div className="portal-card">
              <div className="portal-card-title">
                <span>02. Konfirmasi Pendaftaran</span>
              </div>

              {selectedItem ? (
                <form className="mt-4 space-y-4" onSubmit={submit}>
                  <div>
                    <span className="mono-num text-xs font-semibold text-[#e53b27]">
                      {selectedItem.code}
                      {selectedItem.rumpun ? ` · Rumpun ${selectedItem.rumpun}` : ''}
                    </span>
                    <h2 className="mt-1 font-display text-xl font-bold text-[#08243a]">
                      {selectedItem.name}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">{selectedItem.department}</p>
                  </div>

                  <dl className="divide-y divide-slate-100 border-y border-slate-200 text-sm">
                    <div className="flex justify-between py-2.5">
                      <dt className="text-slate-500">Beban SKS</dt>
                      <dd className="mono-num font-semibold text-[#08243a]">
                        {selectedItem.credits} SKS
                      </dd>
                    </div>
                    <div className="flex justify-between py-2.5">
                      <dt className="text-slate-500">Kuota Terisi</dt>
                      <dd className="mono-num font-semibold text-[#08243a]">
                        {selectedItem._count?.registrations ?? 0} / {selectedItem.quota} peserta
                      </dd>
                    </div>
                    <div className="flex justify-between py-2.5">
                      <dt className="text-slate-500">Biaya Administrasi</dt>
                      <dd className="mono-num font-bold text-[#08243a]">
                        Rp {Number(selectedItem.fee).toLocaleString('id-ID')}
                      </dd>
                    </div>
                  </dl>

                  {error && (
                    <div className="form-alert" role="alert">
                      {error}
                    </div>
                  )}

                  {message && (
                    <div className="form-success" role="status">
                      <span>{message}</span>
                      <Link href="/cek-status">
                        <span>Buka Cek Status & Bayar Midtrans</span>
                        <ArrowRight size={13} aria-hidden="true" />
                      </Link>
                    </div>
                  )}

                  {authLoading ? null : !user ? (
                    <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3.5 text-xs text-slate-600">
                      <p className="mb-3 flex items-start gap-2 leading-relaxed">
                        <CircleAlert size={15} className="mt-0.5 shrink-0 text-[#e53b27]" aria-hidden="true" />
                        <span>Masuk dengan akun mahasiswa untuk mengirim pendaftaran praktikum ini.</span>
                      </p>
                      <Link href="/login" className="button button-primary w-full">
                        <span>Masuk / Daftar Akun</span>
                        <ArrowRight size={15} aria-hidden="true" />
                      </Link>
                    </div>
                  ) : isStaff ? (
                    <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3.5 text-xs text-slate-600">
                      <p className="mb-3 leading-relaxed">
                        Anda masuk sebagai <strong>{user.role}</strong>. Gunakan Portal Kerja untuk mengelola kelas dan persetujuan.
                      </p>
                      <Link href="/portal" className="button button-primary w-full">
                        <span>Buka Portal Kerja</span>
                        <ArrowRight size={15} aria-hidden="true" />
                      </Link>
                    </div>
                  ) : (
                    <button
                      type="submit"
                      className="button button-primary w-full"
                      disabled={
                        busy ||
                        !selectedItem ||
                        (selectedItem._count?.registrations ?? 0) >= selectedItem.quota
                      }
                    >
                      <span>
                        {busy
                          ? 'Mengirim pendaftaran…'
                          : (selectedItem._count?.registrations ?? 0) >= selectedItem.quota
                            ? 'Kuota Penuh'
                            : 'Kirim Pendaftaran'}
                      </span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  )}
                </form>
              ) : (
                <p className="mt-4 text-sm text-slate-500">
                  Pilih salah satu mata praktikum dari daftar di samping.
                </p>
              )}
            </div>

            <div className="registration-aside">
              <span className="eyebrow">Alur Setelah Daftar</span>
              <h2>Langkah berikutnya</h2>
              <ul>
                <li>Sistem otomatis memeriksa bentrok jadwal antar sesi praktikum.</li>
                <li>Kepala Lab memverifikasi kelayakan peserta & kuota ruang.</li>
                <li>Tagihan Midtrans (Snap, Virtual Account BNI, atau QRIS) aktif di Cek Status.</li>
                <li>Kartu Praktikum terbit otomatis begitu pelunasan terkonfirmasi.</li>
              </ul>
              <Link href="/panduan">
                <span>Baca panduan lengkap</span>
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
