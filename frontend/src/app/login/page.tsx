'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { apiFetch, readApiError } from '@/lib/api';
import { AuthUser, useAuth } from '@/components/AuthProvider';
import { useToast } from '@/components/ToastProvider';
import { getAddress } from 'viem';

type AuthResult = {
  accessToken: string;
  user: AuthUser;
};

interface Eip1193Provider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
}

const demoProfiles = [
  { label: 'Mahasiswa', email: 'mahasiswa001@student.kampus.ac.id' },
  { label: 'Asisten Lab', email: 'fajar.nugraha@kampus.ac.id' },
  { label: 'Dosen', email: 'andi.pratama@kampus.ac.id' },
  { label: 'Kepala Lab', email: 'ratna.puspitasari@kampus.ac.id' },
  { label: 'Dekanat', email: 'dekanat@ft.unkris.ac.id' },
] as const;

export default function LoginPage() {
  const router = useRouter();
  const { setSession } = useAuth();
  const { showToast } = useToast();

  const [creating, setCreating] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [siweBusy, setSiweBusy] = useState(false);
  const [error, setError] = useState('');
  const [forgotNotice, setForgotNotice] = useState('');
  const [mfaRequired, setMfaRequired] = useState(false);
  const [totpCode, setTotpCode] = useState('');
  const [form, setForm] = useState({ name: '', email: '', nim: '', password: '' });

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setForgotNotice('');
    try {
      if (forgotMode) {
        const res = await apiFetch('/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email: form.email }),
        });
        const body = await res.json().catch(() => null);
        if (!res.ok) throw new Error(body?.message || 'Gagal mengirim permintaan reset sandi.');
        setForgotNotice(
          body?.message ||
            'Jika akun terdaftar, permintaan reset sandi telah diteruskan ke Kepala Lab.',
        );
        return;
      }

      const endpoint = creating ? '/auth/register' : '/auth/login/email';
      const payload = creating
        ? { name: form.name, email: form.email, nim: form.nim, password: form.password }
        : {
            email: form.email,
            password: form.password,
            totpCode: mfaRequired ? totpCode.trim() : undefined,
          };

      const response = await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const errBody = (await response.json().catch(() => null)) as {
          message?: string;
          mfaRequired?: boolean;
        } | null;
        if (errBody?.mfaRequired) {
          setMfaRequired(true);
        }
        throw new Error(errBody?.message || 'Tidak dapat masuk ke akun.');
      }
      const result = (await response.json()) as AuthResult;
      setMfaRequired(false);
      setTotpCode('');
      setSession(result.user, result.accessToken);
      showToast(`Selamat datang, ${result.user.name}.`, 'success');
      router.push(result.user.role === 'MAHASISWA' ? '/cek-status' : '/portal');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tidak dapat menghubungi server.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSiweLogin() {
    setSiweBusy(true);
    setError('');
    try {
      const ethereum = (window as unknown as { ethereum?: Eip1193Provider }).ethereum;
      if (!ethereum) {
        throw new Error('Wallet Ethereum (MetaMask/Rabby) tidak terdeteksi di browser Anda.');
      }

      const accounts = (await ethereum.request({
        method: 'eth_requestAccounts',
      })) as string[];
      if (!accounts?.[0]) {
        throw new Error('Tidak ada akun wallet yang dipilih.');
      }

      const activeAddress = getAddress(accounts[0]);
      const chainHex = (await ethereum.request({ method: 'eth_chainId' })) as string;
      const chainId = Number.parseInt(chainHex || '0x13882', 16) || 80002;

      const nonceRes = await apiFetch(
        `/auth/siwe/nonce?address=${encodeURIComponent(activeAddress)}`,
      );
      if (!nonceRes.ok) throw new Error(await readApiError(nonceRes));
      const { nonce } = (await nonceRes.json()) as { nonce: string };

      const issuedAt = new Date().toISOString();
      const prepared = [
        `${window.location.host} wants you to sign in with your Ethereum account:`,
        activeAddress,
        '',
        'Masuk ke SIPRAM Fakultas Teknik UNKRIS dengan tanda tangan Web3.',
        '',
        `URI: ${window.location.origin}`,
        'Version: 1',
        `Chain ID: ${chainId}`,
        `Nonce: ${nonce}`,
        `Issued At: ${issuedAt}`,
      ].join('\n');
      const signature = (await ethereum.request({
        method: 'personal_sign',
        params: [prepared, activeAddress],
      })) as string;

      const verifyRes = await apiFetch('/auth/siwe/verify', {
        method: 'POST',
        body: JSON.stringify({ message: prepared, signature }),
      });
      if (!verifyRes.ok) throw new Error(await readApiError(verifyRes));

      const result = (await verifyRes.json()) as AuthResult;
      setSession(result.user, result.accessToken);
      router.push(result.user.role === 'MAHASISWA' ? '/cek-status' : '/portal');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Pastikan ekstensi wallet Web3 (MetaMask/Rabby) terpasang dan aktif.',
      );
    } finally {
      setSiweBusy(false);
    }
  }

  return (
    <div className="auth-page bg-[#F8FAFC]">
      <div className="auth-aside">
        <Link href="/" className="back-link">
          <ArrowLeft size={15} aria-hidden="true" /> Kembali ke beranda
        </Link>
        <div className="auth-aside-copy">
          <div className="auth-aside-brand">
            <img
              src="/assets/sipram/LOGO_LAB_FT_640x480.png"
              alt="Logo Laboratorium Fakultas Teknik UNKRIS"
              referrerPolicy="no-referrer"
            />
            <span className="eyebrow eyebrow-light">Portal Terpadu Fakultas Teknik</span>
          </div>
          <h1>
            Siapkan dirimu untuk <span>praktik.</span>
          </h1>
          <p>
            Akses registrasi praktikum, pembayaran Midtrans, presensi QR, penilaian berjenjang, dan
            sertifikat terproteksi kriptografi pasca-kuantum dari satu portal.
          </p>
        </div>
        <div className="auth-aside-bottom">
          <ShieldCheck size={17} aria-hidden="true" />
          <span>Sesi Terenkripsi · ML-DSA-87 & Polygon Amoy SBT</span>
        </div>
      </div>

      <div className="auth-main">
        <div className="w-full max-w-[460px] rounded-2xl border border-slate-200 bg-white p-7 sm:p-9">
          <div className="auth-icon">
            <LockKeyhole size={20} aria-hidden="true" />
          </div>
          <div className="eyebrow">
            {forgotMode
              ? 'Pemulihan Akses Akun'
              : creating
                ? 'Pendaftaran Akun Mahasiswa'
                : 'Masuk Portal Akademik'}
          </div>
          <h2 className="mt-2 font-display text-2xl font-bold text-[#08243a]">
            {forgotMode ? 'Lupa kata sandi?' : creating ? 'Buat akun SIPRAM' : 'Masuk ke akunmu'}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            {forgotMode
              ? 'Masukkan email kampus yang terdaftar. Permintaan reset sandi akan diteruskan ke Kepala Lab.'
              : creating
                ? 'Lengkapi data berikut untuk membuat akun mahasiswa baru.'
                : 'Masuk sebagai Mahasiswa, Asisten Lab, Dosen, Kepala Lab, atau Dekanat.'}
          </p>

          <form className="portal-form" onSubmit={submit}>
            {!forgotMode && creating && (
              <>
                <label>
                  Nama lengkap
                  <input
                    required
                    autoComplete="name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Nama sesuai identitas"
                  />
                </label>
                <label>
                  NIM
                  <input
                    required
                    autoComplete="off"
                    value={form.nim}
                    onChange={(e) => setForm({ ...form, nim: e.target.value })}
                    placeholder="Nomor induk mahasiswa"
                  />
                </label>
              </>
            )}
            <label>
              Email
              <input
                required
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="nama@kampus.ac.id"
              />
            </label>
            {!forgotMode && (
              <label>
                Kata sandi
                <div className="relative">
                  <input
                    required
                    type={showPassword ? 'text' : 'password'}
                    minLength={8}
                    autoComplete={creating ? 'new-password' : 'current-password'}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="Minimal 8 karakter"
                    className="pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                    className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-[#08243a]"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </label>
            )}
            {!creating && !forgotMode && mfaRequired && (
              <label>
                Kode Verifikasi 2FA (TOTP 6 digit)
                <input
                  required
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  className="mono-num tracking-[0.25em]"
                />
              </label>
            )}
            {error && (
              <div className="form-alert" role="alert">
                {error}
              </div>
            )}
            {forgotNotice && (
              <div className="form-success" role="status">
                {forgotNotice}
              </div>
            )}
            <button className="button button-primary form-submit" disabled={busy}>
              <span>
                {busy
                  ? 'Memproses…'
                  : forgotMode
                    ? 'Ajukan Reset Sandi'
                    : creating
                      ? 'Buat akun'
                      : 'Masuk'}
              </span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </form>

          {!creating && !forgotMode && (
            <div className="mt-3">
              <button
                type="button"
                onClick={() => void handleSiweLogin()}
                disabled={siweBusy}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-[#F8FAFC] px-4 text-sm font-semibold text-[#08243a] transition-colors hover:border-[#08243a] hover:bg-slate-100 disabled:opacity-60"
              >
                <Wallet size={16} className="text-[#e53b27]" aria-hidden="true" />
                <span>
                  {siweBusy ? 'Menunggu tanda tangan wallet…' : 'Masuk dengan Wallet Web3 (SIWE)'}
                </span>
              </button>
            </div>
          )}

          <div className="auth-switch flex flex-wrap items-center justify-between gap-2 pt-1">
            <div>
              {creating ? 'Sudah memiliki akun?' : 'Belum memiliki akun?'}{' '}
              <button
                type="button"
                onClick={() => {
                  setCreating(!creating);
                  setForgotMode(false);
                  setError('');
                  setForgotNotice('');
                }}
              >
                {creating ? 'Masuk' : 'Buat akun mahasiswa'}
              </button>
            </div>
            {!creating && (
              <button
                type="button"
                onClick={() => {
                  setForgotMode(!forgotMode);
                  setError('');
                  setForgotNotice('');
                }}
              >
                {forgotMode ? 'Kembali ke login' : 'Lupa kata sandi?'}
              </button>
            )}
          </div>

          {!creating && !forgotMode && (
            <div className="mt-6 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="text-xs font-semibold text-[#08243a]">
                  Akun Uji Coba Sandbox Preview
                </strong>
                <span className="mono-num text-[11px] text-slate-500">Sandi: Praktikum123!</span>
              </div>
              <p className="mt-1 text-[11px] leading-snug text-slate-500">
                Hanya aktif di lingkungan pratinjau/demo untuk menguji tiap peran pengguna.
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {demoProfiles.map((demo) => (
                  <button
                    key={demo.email}
                    type="button"
                    onClick={() => {
                      setForm({ ...form, email: demo.email, password: 'Praktikum123!' });
                      setError('');
                    }}
                    className={`min-h-[34px] rounded-md border px-2.5 text-xs font-medium transition-colors ${
                      form.email === demo.email
                        ? 'border-[#08243a] bg-[#08243a] text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-[#08243a] hover:text-[#08243a]'
                    }`}
                  >
                    {demo.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <Link className="auth-alt-link border-t border-slate-100 pt-4" href="/sertifikat">
            <span>Ingin memeriksa atau mengunggah file sertifikat?</span>
            <span className="auth-alt-cta">
              Cek sertifikat <ArrowRight size={13} aria-hidden="true" />
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}
