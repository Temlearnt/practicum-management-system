'use client';

import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Headphones,
  Mail,
  MessageSquare,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from './AuthProvider';
import { useFocusTrap } from '@/lib/useFocusTrap';

interface SuggestedLink {
  label: string;
  href: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  blocked?: boolean;
  needsEscalation?: boolean;
  modeNote?: string;
  citations?: Array<{ id: string; title: string; category: string }>;
  suggestedLinks?: SuggestedLink[];
  mailtoUrl?: string;
}

const QUICK_TOPICS = [
  'Cara mendaftar praktikum',
  'Pembayaran belum lunas',
  'Kendala QR presensi',
  'Cara unduh sertifikat',
  'Lupa kata sandi akun',
];

function renderSafeFormattedText(text: string) {
  return text.split('\n').map((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={idx} className="h-2" />;
    // Parse **bold** segments safely as React nodes (never dangerouslySetInnerHTML)
    const parts = trimmed.split(/(\*\*[^*]+\*\*)/g);
    return (
      <p key={idx} className="leading-relaxed">
        {parts.map((part, pIdx) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={pIdx} className="font-bold">
                {part.slice(2, -2)}
              </strong>
            );
          }
          return <span key={pIdx}>{part}</span>;
        })}
      </p>
    );
  });
}

export function SupportChatbotWidget() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<'chat' | 'escalate'>('chat');
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [unresolvedTurns, setUnresolvedTurns] = useState(0);
  const [lastMailto, setLastMailto] = useState('mailto:labft@unkris.ac.id?subject=%5BSIPRAM%20CS%5D%20Bantuan%20Praktikum');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Halo! Saya Asisten Layanan SIPRAM. Saya siap membantu kendala pendaftaran, pembayaran, jadwal, presensi QR, laporan, izin, nilai, sertifikat, dan akun Anda.',
    },
  ]);

  // Escalation form state
  const [escName, setEscName] = useState('');
  const [escEmail, setEscEmail] = useState('');
  const [escNim, setEscNim] = useState('');
  const [escSubject, setEscSubject] = useState('');
  const [escMessage, setEscMessage] = useState('');
  const [escBusy, setEscBusy] = useState(false);
  const [escResult, setEscResult] = useState<{
    ok: boolean;
    text: string;
    mailtoUrl?: string;
  } | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const closeWidget = useCallback(() => setOpen(false), []);
  const dialogRef = useFocusTrap<HTMLDivElement>(open, closeWidget);

  useEffect(() => {
    function handleOpenEvent() {
      setOpen(true);
      setView('chat');
    }
    window.addEventListener('sipram:open-cs', handleOpenEvent);
    return () => window.removeEventListener('sipram:open-cs', handleOpenEvent);
  }, []);

  useEffect(() => {
    if (user) {
      setEscName((prev) => prev || user.name || '');
      setEscEmail((prev) => prev || user.email || '');
      setEscNim((prev) => prev || user.nim || '');
    }
  }, [user]);

  useEffect(() => {
    if (open && view === 'chat') {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open, view, busy]);

  async function sendQuestion(rawText: string) {
    const clean = rawText.trim();
    if (!clean || busy) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: clean,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setBusy(true);

    try {
      const res = await apiFetch('/support/chat', {
        method: 'POST',
        body: JSON.stringify({ message: clean, unresolvedTurns }),
      });
      const data = (await res.json().catch(() => null)) as {
        answer?: string;
        message?: string;
        blocked?: boolean;
        needsEscalation?: boolean;
        modeNote?: string;
        citations?: Array<{ id: string; title: string; category: string }>;
        suggestedLinks?: SuggestedLink[];
        mailtoUrl?: string;
      } | null;

      if (data?.mailtoUrl) {
        setLastMailto(data.mailtoUrl);
      }

      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text:
              data?.message ||
              'Maaf, layanan sedang sibuk. Anda dapat langsung mengirim pesan atau email ke CS Lab FT UNKRIS.',
            needsEscalation: true,
            citations: data?.citations || [],
            suggestedLinks: data?.suggestedLinks || [],
            mailtoUrl: data?.mailtoUrl || lastMailto,
          },
        ]);
        return;
      }

      if (data?.needsEscalation) {
        setUnresolvedTurns((n) => n + 1);
      } else if (!data?.blocked) {
        setUnresolvedTurns(0);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data?.answer || 'Mohon maaf, silakan hubungi CS untuk bantuan lebih lanjut.',
          blocked: Boolean(data?.blocked),
          needsEscalation: Boolean(data?.needsEscalation),
          modeNote: data?.modeNote,
          citations: data?.citations || [],
          suggestedLinks: data?.suggestedLinks || [],
          mailtoUrl: data?.mailtoUrl || lastMailto,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: 'Koneksi sedang terputus. Silakan coba lagi atau langsung hubungi CS melalui email labft@unkris.ac.id.',
          needsEscalation: true,
          mailtoUrl: lastMailto,
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  function handleChatSubmit(event: FormEvent) {
    event.preventDefault();
    void sendQuestion(input);
  }

  function openEscalationForm() {
    const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user');
    if (lastUserMsg && !escMessage) {
      setEscMessage(lastUserMsg.text);
    }
    if (lastUserMsg && !escSubject) {
      setEscSubject(lastUserMsg.text.slice(0, 80));
    }
    setEscResult(null);
    setView('escalate');
  }

  async function handleEscalateSubmit(event: FormEvent) {
    event.preventDefault();
    setEscBusy(true);
    setEscResult(null);
    try {
      const res = await apiFetch('/support/escalate', {
        method: 'POST',
        body: JSON.stringify({
          name: escName.trim(),
          email: escEmail.trim(),
          nim: escNim.trim() || undefined,
          subject: escSubject.trim(),
          message: escMessage.trim(),
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        message?: string;
        mailtoUrl?: string;
      } | null;
      if (!res.ok) {
        setEscResult({
          ok: false,
          text: data?.message || 'Gagal mengirim pesan ke CS. Pastikan semua kolom terisi benar.',
        });
        return;
      }
      if (data?.mailtoUrl) setLastMailto(data.mailtoUrl);
      setEscResult({
        ok: true,
        text: data?.message || 'Pesan bantuan berhasil diteruskan ke CS Lab FT UNKRIS.',
        mailtoUrl: data?.mailtoUrl,
      });
      setEscSubject('');
      setEscMessage('');
    } catch {
      setEscResult({
        ok: false,
        text: 'Koneksi bermasalah. Silakan gunakan tombol Kirim Email langsung ke labft@unkris.ac.id.',
      });
    } finally {
      setEscBusy(false);
    }
  }

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Buka Asisten Bantuan CS SIPRAM"
          className="no-print fixed bottom-20 right-4 z-40 inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#C92F26] px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-[#A8241C] md:bottom-6 md:right-6"
        >
          <MessageSquare size={18} aria-hidden="true" />
          <span>Bantuan CS</span>
        </button>
      )}

      {open && (
        <div
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="false"
          aria-label="Asisten Bantuan CS SIPRAM"
          className="no-print fixed inset-x-3 bottom-20 z-[65] flex max-h-[min(78vh,620px)] flex-col overflow-hidden rounded-2xl border border-[var(--ln)] bg-[var(--surface-elevated)] text-[var(--ink)] shadow-2xl sm:inset-x-auto sm:right-5 sm:w-[400px] md:bottom-6 md:right-6"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-3 bg-[#00385D] px-5 py-4 text-white">
            <div className="flex items-center gap-2.5">
              {view === 'escalate' ? (
                <button
                  type="button"
                  onClick={() => setView('chat')}
                  aria-label="Kembali ke obrolan"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20"
                >
                  <ArrowLeft size={16} />
                </button>
              ) : (
                <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EC3E33] text-white">
                  <Headphones size={18} aria-hidden="true" />
                </div>
              )}
              <div>
                <h2 className="font-display text-base font-semibold leading-tight text-white">
                  {view === 'escalate' ? 'Hubungi CS Resmi' : 'Asisten CS SIPRAM'}
                </h2>
                <p className="text-xs text-slate-300">
                  {view === 'escalate'
                    ? 'Senin–Jumat, 08.00–16.00 WIB'
                    : 'Panduan resmi layanan praktikum'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={closeWidget}
              aria-label="Tutup jendela bantuan CS"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20"
            >
              <X size={18} />
            </button>
          </div>

          {view === 'chat' ? (
            <>
              <div className="flex-1 space-y-3 overflow-y-auto bg-[var(--surface)] px-4 py-4">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm ${
                        msg.role === 'user'
                          ? 'bg-[#00385D] text-white'
                          : msg.blocked
                            ? 'border border-amber-300 bg-amber-50 text-amber-950'
                            : 'border border-[var(--ln)] bg-[var(--surface-warm)] text-[var(--ink)]'
                      }`}
                    >
                      <div className="space-y-1">{renderSafeFormattedText(msg.text)}</div>

                      {msg.modeNote && (
                        <p className="mt-2 inline-flex items-center gap-1 text-[11px] text-[var(--mut)]">
                          <ShieldCheck size={12} aria-hidden="true" />
                          <span>{msg.modeNote}</span>
                        </p>
                      )}

                      {msg.citations && msg.citations.length > 0 && (
                        <p className="mt-2 border-t border-[var(--ln)] pt-2 text-[11px] text-[var(--mut)]">
                          Rujukan: {msg.citations.map((c) => c.title).join(' · ')}
                        </p>
                      )}

                      {msg.suggestedLinks && msg.suggestedLinks.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          {msg.suggestedLinks.map((lnk) => (
                            <Link
                              key={lnk.href}
                              href={lnk.href}
                              onClick={closeWidget}
                              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[var(--ln-strong)] bg-[var(--chip-bg)] px-2.5 text-xs font-semibold text-[var(--ink)] hover:border-[#00385D] hover:text-[var(--ac-text)]"
                            >
                              <span>{lnk.label}</span>
                              <ArrowRight size={12} aria-hidden="true" />
                            </Link>
                          ))}
                        </div>
                      )}

                      {msg.needsEscalation && (
                        <div className="mt-3 flex flex-wrap gap-2 border-t border-[var(--ln)] pt-2.5">
                          <button
                            type="button"
                            onClick={openEscalationForm}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#C92F26] px-3 text-xs font-semibold text-white hover:bg-[#A8241C]"
                          >
                            <Headphones size={13} aria-hidden="true" />
                            <span>Kirim Tiket CS</span>
                          </button>
                          <a
                            href={msg.mailtoUrl || lastMailto}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--ln-strong)] bg-[var(--surface-warm)] px-3 text-xs font-semibold text-[var(--ink)] hover:border-[#00385D]"
                          >
                            <Mail size={13} aria-hidden="true" />
                            <span>Email CS</span>
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {busy && (
                  <div className="flex justify-start">
                    <div className="rounded-2xl border border-[var(--ln)] bg-[var(--surface-warm)] px-4 py-3 text-xs text-[var(--mut)]">
                      Mencari panduan resmi SIPRAM…
                    </div>
                  </div>
                )}

                {messages.length === 1 && !busy && (
                  <div className="pt-1">
                    <p className="mb-2 text-xs font-medium text-[var(--mut)]">
                      Pilih topik yang sering ditanyakan:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_TOPICS.map((topic) => (
                        <button
                          key={topic}
                          type="button"
                          onClick={() => void sendQuestion(topic)}
                          className="min-h-[36px] rounded-lg border border-[var(--ln)] bg-[var(--surface-warm)] px-3 text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[#C92F26] hover:text-[var(--ac-text)]"
                        >
                          {topic}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              {/* Escalation bar */}
              <div className="flex items-center justify-between gap-2 border-t border-[var(--ln)] bg-[var(--surface-elevated)] px-4 py-2 text-xs text-[var(--mut)]">
                <span>Masih kesulitan?</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={openEscalationForm}
                    className="font-semibold text-[var(--ac-text)] hover:underline"
                  >
                    Chat/Tiket CS
                  </button>
                  <span aria-hidden="true">·</span>
                  <a
                    href={lastMailto}
                    className="font-semibold text-[var(--ink)] hover:underline"
                  >
                    Kirim Email
                  </a>
                </div>
              </div>

              {/* Input form */}
              <form
                onSubmit={handleChatSubmit}
                className="flex items-center gap-2 border-t border-[var(--ln)] bg-[var(--surface-elevated)] p-3"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  maxLength={500}
                  placeholder="Tanyakan kendala layanan SIPRAM…"
                  aria-label="Tulis pertanyaan atau kendala layanan SIPRAM"
                  className="h-11 flex-1 rounded-xl border border-[var(--ln-strong)] bg-[var(--surface-input)] px-3.5 text-sm text-[var(--ink)] placeholder:text-[var(--mut)] focus:border-[#00385D] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={busy || !input.trim()}
                  aria-label="Kirim pertanyaan"
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#C92F26] text-white transition-colors hover:bg-[#A8241C] disabled:opacity-50"
                >
                  <Send size={16} aria-hidden="true" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 overflow-y-auto bg-[var(--surface-elevated)] p-5">
              <p className="text-xs leading-relaxed text-[var(--mut)]">
                Ceritakan kendala Anda.{' '}
                {user
                  ? 'Tiket akan langsung diteruskan ke kotak masuk staf Laboratorium di Portal.'
                  : 'Anda juga dapat langsung mengirim email ke labft@unkris.ac.id.'}
              </p>

              <form onSubmit={handleEscalateSubmit} className="mt-4 space-y-3">
                <label className="block text-xs font-semibold text-[var(--ink)]">
                  Nama lengkap
                  <input
                    required
                    value={escName}
                    onChange={(e) => setEscName(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-[var(--ln-strong)] bg-[var(--surface-input)] px-3 text-sm text-[var(--ink)] focus:border-[#00385D] focus:outline-none"
                  />
                </label>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-semibold text-[var(--ink)]">
                    Email aktif
                    <input
                      required
                      type="email"
                      value={escEmail}
                      onChange={(e) => setEscEmail(e.target.value)}
                      className="mt-1 h-10 w-full rounded-lg border border-[var(--ln-strong)] bg-[var(--surface-input)] px-3 text-sm text-[var(--ink)] focus:border-[#00385D] focus:outline-none"
                    />
                  </label>
                  <label className="block text-xs font-semibold text-[var(--ink)]">
                    NIM (opsional)
                    <input
                      value={escNim}
                      onChange={(e) => setEscNim(e.target.value)}
                      className="mt-1 h-10 w-full rounded-lg border border-[var(--ln-strong)] bg-[var(--surface-input)] px-3 text-sm text-[var(--ink)] focus:border-[#00385D] focus:outline-none"
                    />
                  </label>
                </div>
                <label className="block text-xs font-semibold text-[var(--ink)]">
                  Judul kendala
                  <input
                    required
                    minLength={4}
                    value={escSubject}
                    onChange={(e) => setEscSubject(e.target.value)}
                    placeholder="Contoh: Status pembayaran belum berubah"
                    className="mt-1 h-10 w-full rounded-lg border border-[var(--ln-strong)] bg-[var(--surface-input)] px-3 text-sm text-[var(--ink)] placeholder:text-[var(--mut)] focus:border-[#00385D] focus:outline-none"
                  />
                </label>
                <label className="block text-xs font-semibold text-[var(--ink)]">
                  Uraian kendala
                  <textarea
                    required
                    minLength={10}
                    rows={3}
                    value={escMessage}
                    onChange={(e) => setEscMessage(e.target.value)}
                    placeholder="Tuliskan tanggal kejadian, mata praktikum, atau kendala yang dialami…"
                    className="mt-1 w-full rounded-lg border border-[var(--ln-strong)] bg-[var(--surface-input)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--mut)] focus:border-[#00385D] focus:outline-none"
                  />
                </label>

                {escResult && (
                  <div
                    role="status"
                    className={
                      escResult.ok
                        ? 'rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900'
                        : 'rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800'
                    }
                  >
                    <p>{escResult.text}</p>
                    {escResult.ok && escResult.mailtoUrl && (
                      <a
                        href={escResult.mailtoUrl}
                        className="mt-2 inline-flex items-center gap-1.5 font-bold underline"
                      >
                        <Mail size={13} aria-hidden="true" />
                        <span>Lanjutkan via Email (labft@unkris.ac.id)</span>
                      </a>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={escBusy}
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#C92F26] px-4 text-xs font-semibold text-white hover:bg-[#A8241C] disabled:opacity-60"
                  >
                    <Send size={14} aria-hidden="true" />
                    <span>{escBusy ? 'Mengirim…' : 'Kirim ke CS'}</span>
                  </button>
                  <a
                    href={lastMailto}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[var(--ln-strong)] px-4 text-xs font-semibold text-[var(--ink)] hover:border-[#00385D]"
                  >
                    <Mail size={14} aria-hidden="true" />
                    <span>Email Langsung</span>
                  </a>
                </div>
              </form>
            </div>
          )}
        </div>
      )}
    </>
  );
}
