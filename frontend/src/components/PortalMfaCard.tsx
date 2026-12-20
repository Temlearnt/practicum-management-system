'use client';

import { useCallback, useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { apiFetch, readApiError } from '@/lib/api';
import { useToast } from '@/components/ToastProvider';

export function PortalMfaCard() {
  const { showToast } = useToast();
  const [enabled, setEnabled] = useState(false);
  const [setupData, setSetupData] = useState<{ secret: string; qrDataUrl: string } | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await apiFetch('/auth/mfa');
    if (res.ok) {
      const data = (await res.json()) as { enabled: boolean };
      setEnabled(Boolean(data.enabled));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function startSetup() {
    setBusy(true);
    try {
      const res = await apiFetch('/auth/mfa', { method: 'POST' });
      if (!res.ok) throw new Error(await readApiError(res));
      const data = (await res.json()) as { secret: string; qrDataUrl: string };
      setSetupData(data);
      setCode('');
      showToast('Pindai kode QR menggunakan aplikasi Authenticator (Google/Authy/1Password).', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memulai setup 2FA.', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function toggleMfa(action: 'enable' | 'disable') {
    if (code.trim().length < 6) {
      showToast('Masukkan kode OTP 6 digit dari aplikasi authenticator.', 'error');
      return;
    }
    setBusy(true);
    try {
      const res = await apiFetch('/auth/mfa', {
        method: 'PATCH',
        body: JSON.stringify({ action, code: code.trim() }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      const data = (await res.json()) as { enabled: boolean; message: string };
      setEnabled(Boolean(data.enabled));
      setSetupData(null);
      setCode('');
      showToast(data.message, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Kode OTP tidak valid.', 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="portal-card">
      <div className="portal-card-title">
        <span>Verifikasi Dua Langkah (TOTP 2FA)</span>
        <ShieldCheck
          size={18}
          className={enabled ? 'text-[#1f5c43]' : 'text-slate-400'}
          aria-hidden="true"
        />
      </div>
      <p className="mt-2 text-xs leading-relaxed text-slate-600">
        Status saat ini:{' '}
        <strong className={enabled ? 'text-[#1f5c43]' : 'text-amber-700'}>
          {enabled ? 'Aktif (dilindungi TOTP RFC 6238)' : 'Belum diaktifkan'}
        </strong>
        . Sangat disarankan bagi Dosen, Kepala Lab, dan Dekanat sebelum mengesahkan nilai atau
        menerbitkan sertifikat.
      </p>

      {!enabled && !setupData && (
        <button
          type="button"
          disabled={busy}
          onClick={() => void startSetup()}
          className="button button-primary mt-4 h-10 text-xs"
        >
          <span>{busy ? 'Menyiapkan…' : 'Aktifkan 2FA (TOTP)'}</span>
        </button>
      )}

      {!enabled && setupData && (
        <div className="mt-4 flex flex-col gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 sm:flex-row sm:items-center">
          <img
            src={setupData.qrDataUrl}
            alt="QR Code setup 2FA TOTP"
            className="h-36 w-36 shrink-0 rounded-lg border border-slate-200 bg-white p-1"
          />
          <div className="min-w-0 flex-1 space-y-2.5 text-xs">
            <p className="text-slate-700">
              Pindai QR dengan Google Authenticator, Microsoft Authenticator, atau Authy, atau
              masukkan kunci manual berikut:
            </p>
            <code className="mono-num block break-all rounded border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-[#08243a]">
              {setupData.secret}
            </code>
            <div className="flex flex-wrap items-center gap-2">
              <input
                inputMode="numeric"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Kode 6 digit"
                className="mono-num h-9 w-36 rounded-md border border-slate-300 bg-white px-3 text-xs tracking-[0.2em]"
              />
              <button
                type="button"
                disabled={busy || code.length < 6}
                onClick={() => void toggleMfa('enable')}
                className="min-h-[36px] rounded-md bg-[#1f5c43] px-3.5 text-xs font-semibold text-white disabled:opacity-50"
              >
                Verifikasi & Aktifkan
              </button>
            </div>
          </div>
        </div>
      )}

      {enabled && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <input
            inputMode="numeric"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="Kode OTP 6 digit"
            className="mono-num h-9 w-40 rounded-md border border-slate-300 bg-white px-3 text-xs tracking-[0.2em]"
          />
          <button
            type="button"
            disabled={busy || code.length < 6}
            onClick={() => void toggleMfa('disable')}
            className="min-h-[36px] rounded-md border border-red-200 bg-red-50 px-3.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
          >
            Nonaktifkan 2FA
          </button>
        </div>
      )}
    </section>
  );
}
