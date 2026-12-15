'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  Award,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Lock,
  Printer,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { API_ROOT, readApiError } from '@/lib/api';

type Certificate = {
  id: string;
  tokenId?: string;
  status: string;
  revokeReason?: string;
  finalScore: number | string;
  letterGrade: string;
  issuedAt?: string;
  createdAt?: string;
  metadataUrl?: string;
  metadataIpfsHash?: string;
  documentSha3Hash?: string;
  pqcAlgorithm?: string;
  pqcSignature?: string;
  pqcPublicKeyFingerprint?: string;
  sbtContractAddress?: string;
  sbtChainId?: number;
  sbtTxHash?: string;
  qrCodeDataUrl?: string;
  pqcVerification?: {
    signatureValid: boolean;
    digestSha3Hex: string;
    algorithm: string;
    hashAlgorithm: string;
    publicKeyFingerprint: string;
    keySource: string;
    kemAlgorithm: string;
    kemEnvelopePreview: {
      algorithm: string;
      kemFingerprint: string;
    };
  };
  student?: { name: string; nim?: string; walletAddress?: string };
  practicum?: { name: string; code: string; department?: string };
};

export default function VerifyPage() {
  const params = useParams<{ tokenId: string }>();
  const certificateId = params.tokenId;
  const [certificate, setCertificate] = useState<Certificate | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!certificateId) return;
    fetch(`${API_ROOT}/certificates/verify/${encodeURIComponent(certificateId)}`, {
      cache: 'no-store',
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(await readApiError(response));
        return response.json();
      })
      .then(setCertificate)
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Sertifikat tidak dapat diperiksa.'),
      )
      .finally(() => setLoading(false));
  }, [certificateId]);

  async function copyVerificationLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Clipboard fallback unavailable
    }
  }

  if (loading) {
    return (
      <div className="portal-subpage">
        <p className="loading-copy">Memverifikasi tanda tangan ML-DSA-87 & status sertifikat…</p>
      </div>
    );
  }

  if (error || !certificate) {
    return (
      <div className="portal-subpage verify-error">
        <Link href="/sertifikat" className="back-link">
          <ArrowLeft size={15} aria-hidden="true" /> Kembali ke cek sertifikat
        </Link>
        <div className="empty-state">
          <ShieldCheck size={26} aria-hidden="true" />
          <h1>Sertifikat belum ditemukan</h1>
          <p>{error || 'ID sertifikat tidak cocok dengan catatan yang tersedia.'}</p>
          <Link href="/sertifikat" className="button button-primary">
            Coba ID atau File Lain
          </Link>
        </div>
      </div>
    );
  }

  const issued = certificate.issuedAt || certificate.createdAt;
  const pqcOk = certificate.pqcVerification?.signatureValid ?? false;
  const isRevoked = certificate.status === 'REVOKED';

  return (
    <div className="portal-subpage verify-page">
      <Link href="/sertifikat" className="back-link no-print">
        <ArrowLeft size={15} aria-hidden="true" /> Kembali ke cek sertifikat
      </Link>
      <div className="verify-toolbar no-print">
        <div>
          <span className="eyebrow">Hasil Verifikasi PQC & Blockchain</span>
          <h1>{isRevoked ? 'Sertifikat dicabut.' : 'Sertifikat terverifikasi.'}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void copyVerificationLink()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-[#08243a] transition-colors hover:border-[#08243a]"
          >
            {copiedLink ? (
              <>
                <Check size={16} className="text-[#1f5c43]" aria-hidden="true" />
                <span>Tautan Tersalin</span>
              </>
            ) : (
              <>
                <Copy size={16} aria-hidden="true" />
                <span>Salin Tautan</span>
              </>
            )}
          </button>
          <a
            href={`${API_ROOT}/certificates/verify/${encodeURIComponent(certificate.id)}?format=vc`}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-[#08243a] transition-colors hover:border-[#08243a]"
          >
            <Download size={16} aria-hidden="true" />
            <span>Unduh .sipram.json</span>
          </a>
          <button type="button" className="button button-primary" onClick={() => window.print()}>
            <Printer size={16} aria-hidden="true" />
            <span>Cetak sertifikat</span>
          </button>
        </div>
      </div>

      <article className="certificate-paper">
        <div className="certificate-paper-border">
          <div className="certificate-paper-brand">
            <img
              src="/assets/sipram/LOGO_LAB_FT_640x480.png"
              alt="Logo Laboratorium Fakultas Teknik UNKRIS"
              className="h-9 w-auto object-contain"
              referrerPolicy="no-referrer"
            />
            <span>
              SIPRAM
              <small>Laboratorium Fakultas Teknik UNKRIS</small>
            </span>
          </div>

          <div className="certificate-paper-seal">
            <Award size={28} aria-hidden="true" />
          </div>
          <span className="certificate-paper-kicker">Sertifikat Penyelesaian Praktikum</span>
          <h2>
            Sertifikat <span>Praktikum</span>
          </h2>
          <p className="certificate-recipient-intro">Dengan ini menyatakan bahwa</p>
          <h3>{certificate.student?.name || 'Mahasiswa'}</h3>
          {certificate.student?.nim && (
            <p className="certificate-nim mono-num">NIM {certificate.student.nim}</p>
          )}
          <p className="certificate-description">telah menyelesaikan kegiatan praktikum</p>
          <strong className="certificate-practicum">
            {certificate.practicum?.name || 'Praktikum'}
            {certificate.practicum?.code ? ` · ${certificate.practicum.code}` : ''}
          </strong>
          <div className="certificate-score">
            <div>
              <span>Nilai Akhir</span>
              <strong className="mono-num">
                {Number(certificate.finalScore).toLocaleString('id-ID')}
              </strong>
            </div>
            <i aria-hidden="true" />
            <div>
              <span>Predikat</span>
              <strong>{certificate.letterGrade}</strong>
            </div>
            {certificate.qrCodeDataUrl && (
              <>
                <i aria-hidden="true" />
                <div>
                  <span>Pindai QR</span>
                  <img
                    src={certificate.qrCodeDataUrl}
                    alt={`QR verifikasi ${certificate.id}`}
                    className="mx-auto h-16 w-16 border border-slate-200 bg-white p-0.5"
                  />
                </div>
              </>
            )}
          </div>
          <div className="certificate-paper-footer">
            <div>
              <span>ID Sertifikat · SBT</span>
              <strong className="mono-num">
                {certificate.id} {certificate.tokenId ? `(#${certificate.tokenId})` : ''}
              </strong>
            </div>
            <div>
              <span>Tanggal Terbit</span>
              <strong>
                {issued
                  ? new Date(issued).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })
                  : '—'}
              </strong>
            </div>
            <div className="certificate-signature">
              <span>Status & PQC</span>
              <strong style={isRevoked ? { color: '#b02a37' } : undefined}>
                {isRevoked ? (
                  <ShieldAlert size={14} aria-hidden="true" />
                ) : (
                  <CheckCircle2 size={14} aria-hidden="true" />
                )}{' '}
                {certificate.status} · {pqcOk ? 'ML-DSA-87 OK' : 'UNVERIFIED'}
              </strong>
            </div>
          </div>
        </div>
      </article>

      {/* Post-Quantum & Soulbound Token Cryptographic Proof Panel */}
      <section className="portal-card no-print mt-6">
        <div className="portal-card-title">
          <span>Bukti Kriptografi Pasca-Kuantum (PQC) & Blockchain SBT</span>
          <Lock size={16} aria-hidden="true" />
        </div>
        <dl className="mt-4 grid gap-4 border-t border-slate-200 pt-4 text-xs sm:grid-cols-2">
          <div>
            <dt className="font-semibold text-slate-500">Tanda Tangan Digital PQC</dt>
            <dd className="mt-1 font-bold text-[#08243a]">
              {certificate.pqcVerification?.algorithm || 'ML-DSA-87 (NIST FIPS 204)'}
            </dd>
            <dd className="mono-num mt-1 text-[#1f5c43]">
              {pqcOk ? 'SIGNATURE VERIFIED (256-bit quantum security)' : 'SIGNATURE MISMATCH'}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500">Enkapsulasi Kunci Transport</dt>
            <dd className="mt-1 font-bold text-[#08243a]">
              {certificate.pqcVerification?.kemAlgorithm || 'ML-KEM-1024 (NIST FIPS 203)'}
            </dd>
            <dd className="mono-num mt-1 text-slate-600">
              KEM ID: {certificate.pqcVerification?.kemEnvelopePreview?.kemFingerprint || '—'}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500">Sidik Jari Dokumen (SHA3-256)</dt>
            <dd className="mono-num mt-1 break-all font-semibold text-[#08243a]">
              {certificate.documentSha3Hash || '—'}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500">Jangkar Soulbound Token (Polygon Amoy)</dt>
            <dd className="mono-num mt-1 break-all font-semibold text-[#08243a]">
              {certificate.sbtContractAddress || '—'} (Chain {certificate.sbtChainId || 80002})
            </dd>
            <dd className="mono-num mt-1 truncate text-slate-500">
              Tx: {certificate.sbtTxHash || '—'}
            </dd>
          </div>
          <div className="border-t border-slate-200 pt-3 sm:col-span-2">
            <dt className="font-semibold text-slate-500">
              Cuplikan Tanda Tangan ML-DSA-87 · Key Fingerprint{' '}
              <span className="mono-num">{certificate.pqcPublicKeyFingerprint}</span>
            </dt>
            <dd className="mono-num mt-1 break-all text-slate-600">
              {certificate.pqcSignature ? `${certificate.pqcSignature.slice(0, 140)}…` : '—'}
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
