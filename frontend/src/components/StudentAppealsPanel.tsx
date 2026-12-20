'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { HelpCircle, Send } from 'lucide-react';
import { apiFetch, readApiError } from '@/lib/api';
import { useToast } from '@/components/ToastProvider';

type AppealTicket = {
  id: string;
  category: 'GRADE_APPEAL' | 'PAYMENT' | 'TECHNICAL' | 'OTHER';
  subject: string;
  message: string;
  status: 'OPEN' | 'IN_REVIEW' | 'RESOLVED';
  response?: string;
  createdAt: string;
  practicum?: { code: string; name: string } | null;
};

export function StudentAppealsPanel({
  practicums,
}: {
  practicums: Array<{ id: string; code: string; name: string }>;
}) {
  const { showToast } = useToast();
  const [tickets, setTickets] = useState<AppealTicket[]>([]);
  const [category, setCategory] = useState<AppealTicket['category']>('GRADE_APPEAL');
  const [practicumId, setPracticumId] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await apiFetch('/appeals');
    if (res.ok) {
      setTickets(await res.json());
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiFetch('/appeals', {
        method: 'POST',
        body: JSON.stringify({
          category,
          practicumId: practicumId || undefined,
          subject: subject.trim(),
          message: message.trim(),
        }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      setSubject('');
      setMessage('');
      showToast('Tiket bantuan / banding nilai berhasil dikirim.', 'success');
      await load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengirim tiket.', 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="portal-card mt-6">
      <div className="portal-card-title">
        <span>Banding Nilai & Pusat Bantuan (Helpdesk)</span>
        <HelpCircle size={18} aria-hidden="true" />
      </div>
      <div className="mt-4 grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleSubmit} className="portal-form !mt-0">
          <div className="grid gap-3 sm:grid-cols-2">
            <label>
              Kategori
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as AppealTicket['category'])}
              >
                <option value="GRADE_APPEAL">Banding / Koreksi Nilai</option>
                <option value="PAYMENT">Kendala Pembayaran Midtrans</option>
                <option value="TECHNICAL">Kendala Teknis / Sertifikat</option>
                <option value="OTHER">Lainnya</option>
              </select>
            </label>
            <label>
              Praktikum terkait (opsional)
              <select value={practicumId} onChange={(e) => setPracticumId(e.target.value)}>
                <option value="">Umum / tidak spesifik</option>
                {practicums.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Subjek
            <input
              required
              minLength={4}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Mis. Permintaan klarifikasi skor laporan Modul 2"
            />
          </label>
          <label>
            Uraian lengkap
            <textarea
              required
              minLength={10}
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tuliskan kronologi atau bukti singkat agar staf dapat memproses lebih cepat…"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="button button-primary w-full justify-center"
          >
            <Send size={14} aria-hidden="true" />
            <span>{busy ? 'Mengirim…' : 'Kirim Tiket'}</span>
          </button>
        </form>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Riwayat Tiket Saya ({tickets.length})
          </h3>
          {tickets.length === 0 ? (
            <p className="mt-3 rounded-lg border border-slate-200 bg-[#F8FAFC] px-4 py-6 text-center text-xs text-slate-500">
              Belum ada tiket bantuan atau banding nilai yang diajukan.
            </p>
          ) : (
            <div className="mt-2 divide-y divide-slate-200 border-t border-slate-200 text-xs">
              {tickets.slice(0, 6).map((t) => (
                <div key={t.id} className="py-3">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-[#08243a]">{t.subject}</strong>
                    <span
                      className={`font-semibold ${
                        t.status === 'RESOLVED'
                          ? 'text-[#1f5c43]'
                          : t.status === 'IN_REVIEW'
                            ? 'text-amber-700'
                            : 'text-[#e53b27]'
                      }`}
                    >
                      {t.status}
                    </span>
                  </div>
                  <p className="mt-0.5 text-slate-600">{t.message}</p>
                  {t.response && (
                    <p className="mt-1.5 rounded-md bg-[#F8FAFC] px-2.5 py-1.5 text-slate-700">
                      <strong>Tanggapan:</strong> {t.response}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
