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
  ExternalLink,
  FileDown,
  Globe,
  Lock,
  Printer,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { API_ROOT, readApiError } from '@/lib/api';
import { useToast } from '@/components/ToastProvider';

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
  pqcKeyId?: string;
  pqcSignature?: string;
  pqcPublicKeyFingerprint?: string;
  ed25519Fingerprint?: string;
  sbtContractAddress?: string;
  sbtChainId?: number;
  sbtTxHash?: string;
  qrCodeDataUrl?: string;
  links?: {
    vcUrl: string;
    pdfUrl: string;
    crlUrl: string;
  };
  pqcVerification?: {
    signatureValid: boolean;
    ed25519Valid?: boolean;
    hybridValid?: boolean;
    digestSha3Hex: string;
    algorithm: string;
    hybridAlgorithm?: string;
    hashAlgorithm: string;
    keyId?: string;
    issuerDid?: string;
    publicKeyFingerprint: string;
    ed25519Fingerprint?: string;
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

const copy = {
  id: {
    back: 'Kembali ke cek sertifikat',
    loading: 'Memverifikasi tanda tangan hybrid Ed25519 + ML-DSA-87 & status sertifikat…',
    notFoundTitle: 'Sertifikat belum ditemukan',
    notFoundFallback: 'ID sertifikat tidak cocok dengan catatan yang tersedia.',
    retry: 'Coba ID atau File Lain',
    eyebrow: 'Hasil Verifikasi PQC Hybrid & Blockchain',
    revokedTitle: 'Sertifikat dicabut.',
    verifiedTitle: 'Sertifikat terverifikasi.',
    copyLink: 'Salin Tautan',
    copied: 'Tautan Tersalin',
    copyOk: 'Tautan verifikasi publik berhasil disalin.',
    copyErr: 'Tidak dapat menyalin tautan secara otomatis.',
    pdf: 'Unduh PDF Resmi',
    vc: 'Unduh W3C VC',
    linkedin: 'Tambah ke LinkedIn',
    print: 'Cetak',
    certKicker: 'Sertifikat Penyelesaian Praktikum',
    certHeadingA: 'Sertifikat',
    certHeadingB: 'Praktikum',
    intro: 'Dengan ini menyatakan bahwa',
    completed: 'telah menyelesaikan kegiatan praktikum',
    finalScore: 'Nilai Akhir',
    grade: 'Predikat',
    scanQr: 'Pindai QR',
    certIdLabel: 'ID Sertifikat · SBT',
    issuedLabel: 'Tanggal Terbit',
    statusLabel: 'Status & PQC',
    proofTitle: 'Bukti Kriptografi Hybrid (Ed25519 + ML-DSA-87) & Blockchain SBT',
    sigLabel: 'Tanda Tangan Digital Hybrid',
    classicalLabel: 'Klasik (Ed25519)',
    pqcLabel: 'Pasca-Kuantum (ML-DSA-87)',
    kemLabel: 'Enkapsulasi Kunci Transport',
    sha3Label: 'Sidik Jari Dokumen (SHA3-256)',
    sbtLabel: 'Jangkar Soulbound Token (Polygon Amoy)',
    sigSnippetLabel: 'Cuplikan Tanda Tangan ML-DSA-87',
    crlLink: 'Lihat Daftar Pencabutan (CRL) & Kunci Publik DID',
    revokedBanner: 'Alasan Pencabutan:',
  },
  en: {
    back: 'Back to certificate check',
    loading: 'Verifying hybrid Ed25519 + ML-DSA-87 signatures & certificate status…',
    notFoundTitle: 'Certificate not found',
    notFoundFallback: 'The certificate ID does not match any issued record.',
    retry: 'Try another ID or file',
    eyebrow: 'Hybrid PQC & Blockchain Verification Result',
    revokedTitle: 'Certificate revoked.',
    verifiedTitle: 'Certificate verified.',
    copyLink: 'Copy Link',
    copied: 'Link Copied',
    copyOk: 'Public verification link copied to clipboard.',
    copyErr: 'Unable to copy the link automatically.',
    pdf: 'Download Official PDF',
    vc: 'Download W3C VC',
    linkedin: 'Add to LinkedIn',
    print: 'Print',
    certKicker: 'Certificate of Laboratory Completion',
    certHeadingA: 'Practicum',
    certHeadingB: 'Certificate',
    intro: 'This is to certify that',
    completed: 'has successfully completed the laboratory practicum',
    finalScore: 'Final Score',
    grade: 'Grade',
    scanQr: 'Scan QR',
    certIdLabel: 'Certificate ID · SBT',
    issuedLabel: 'Issued Date',
    statusLabel: 'Status & PQC',
    proofTitle: 'Hybrid Cryptographic Proof (Ed25519 + ML-DSA-87) & Blockchain SBT',
    sigLabel: 'Hybrid Digital Signatures',
    classicalLabel: 'Classical (Ed25519)',
    pqcLabel: 'Post-Quantum (ML-DSA-87)',
    kemLabel: 'Transport Key Encapsulation',
    sha3Label: 'Document Digest (SHA3-256)',
    sbtLabel: 'Soulbound Token Anchor (Polygon Amoy)',
    sigSnippetLabel: 'ML-DSA-87 Signature Excerpt',
    crlLink: 'View Revocation List (CRL) & Public DID Keys',
    revokedBanner: 'Revocation Reason:',
  },
} as const;

export default function VerifyPage() {
  const params = useParams<{ tokenId: string }>();
  const { showToast } = useToast();
  const certificateId = params.tokenId;
  const [lang, setLang] = useState<'id' | 'en'>('id');
  const [certificate, setCertificate] = useState<Certificate | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);

  const t = copy[lang];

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
        setError(err instanceof Error ? err.message : copy.id.notFoundFallback),
      )
      .finally(() => setLoading(false));
  }, [certificateId]);

  async function copyVerificationLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      showToast(t.copyOk, 'success');
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      showToast(t.copyErr, 'error');
    }
  }

  if (loading) {
    return (
      <div className="portal-subpage">
        <p className="loading-copy">{t.loading}</p>
      </div>
    );
  }

  if (error || !certificate) {
    return (
      <div className="portal-subpage verify-error">
        <Link href="/sertifikat" className="back-link">
          <ArrowLeft size={15} aria-hidden="true" /> {t.back}
        </Link>
        <div className="empty-state">
          <ShieldCheck size={26} aria-hidden="true" />
          <h1>{t.notFoundTitle}</h1>
          <p>{error || t.notFoundFallback}</p>
          <Link href="/sertifikat" className="button button-primary">
            {t.retry}
          </Link>
        </div>
      </div>
    );
  }

  const issued = certificate.issuedAt || certificate.createdAt;
  const pqcOk = certificate.pqcVerification?.signatureValid ?? false;
  const edOk = certificate.pqcVerification?.ed25519Valid ?? false;
  const isRevoked = certificate.status === 'REVOKED';
  const vcHref =
    certificate.links?.vcUrl ||
    `${API_ROOT}/certificates/verify/${encodeURIComponent(certificate.id)}?format=vc`;
  const pdfHref = `${
    certificate.links?.pdfUrl ||
    `${API_ROOT}/certificates/verify/${encodeURIComponent(certificate.id)}?format=pdf`
  }${certificate.links?.pdfUrl?.includes('?') ? '&' : '?'}lang=${lang}`;
  const crlHref = certificate.links?.crlUrl || `${API_ROOT}/certificates/crl`;
  const issuedDateObj = new Date(certificate.issuedAt || certificate.createdAt || Date.now());
  const linkedInParams = new URLSearchParams({
    startTask: 'CERTIFICATION_NAME',
    name: `${certificate.practicum?.name || 'Praktikum Laboratorium'}${certificate.practicum?.code ? ` (${certificate.practicum.code})` : ''}`,
    organizationName: 'Fakultas Teknik Universitas Krisnadwipayana',
    issueYear: String(issuedDateObj.getUTCFullYear() || 2026),
    issueMonth: String((issuedDateObj.getUTCMonth() || 0) + 1),
    certId: certificate.id,
    certUrl:
      typeof window !== 'undefined'
        ? window.location.href
        : `https://sipram.ft-unkris.ac.id/verify/${encodeURIComponent(certificate.id)}`,
  });
  const linkedInUrl = `https://www.linkedin.com/profile/add?${linkedInParams.toString()}`;

  return (
    <div className="portal-subpage verify-page">
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link href="/sertifikat" className="back-link !mb-0">
          <ArrowLeft size={15} aria-hidden="true" /> {t.back}
        </Link>
        <div
          className="inline-flex overflow-hidden rounded-lg border border-slate-300 bg-white"
          role="group"
          aria-label="Language switcher"
        >
          <span className="inline-flex items-center px-2.5 text-slate-500" aria-hidden="true">
            <Globe size={14} />
          </span>
          <button
            type="button"
            onClick={() => setLang('id')}
            className={`min-h-[34px] px-3 text-xs font-semibold transition-colors ${
              lang === 'id' ? 'bg-[#08243a] text-white' : 'text-slate-600 hover:text-[#08243a]'
            }`}
          >
            ID
          </button>
          <button
            type="button"
            onClick={() => setLang('en')}
            className={`min-h-[34px] px-3 text-xs font-semibold transition-colors ${
              lang === 'en' ? 'bg-[#08243a] text-white' : 'text-slate-600 hover:text-[#08243a]'
            }`}
          >
            EN
          </button>
        </div>
      </div>

      <div className="verify-toolbar no-print">
        <div>
          <span className="eyebrow">{t.eyebrow}</span>
          <h1>{isRevoked ? t.revokedTitle : t.verifiedTitle}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void copyVerificationLink()}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-[#08243a] transition-colors hover:border-[#08243a]"
          >
            {copiedLink ? (
              <>
                <Check size={15} className="text-[#1f5c43]" aria-hidden="true" />
                <span>{t.copied}</span>
              </>
            ) : (
              <>
                <Copy size={15} aria-hidden="true" />
                <span>{t.copyLink}</span>
              </>
            )}
          </button>
          {!isRevoked && (
            <a
              href={linkedInUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#0a66c2]/30 bg-[#0a66c2]/5 px-3.5 text-xs font-semibold text-[#0a66c2] transition-colors hover:bg-[#0a66c2] hover:text-white"
            >
              <ExternalLink size={14} aria-hidden="true" />
              <span>{t.linkedin}</span>
            </a>
          )}
          <a
            href={pdfHref}
            download
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-[#08243a] transition-colors hover:border-[#08243a]"
          >
            <FileDown size={15} aria-hidden="true" />
            <span>{t.pdf}</span>
          </a>
          <a
            href={vcHref}
            download
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-[#08243a] transition-colors hover:border-[#08243a]"
          >
            <Download size={15} aria-hidden="true" />
            <span>{t.vc}</span>
          </a>
          <button type="button" className="button button-primary !min-h-[42px] !text-xs" onClick={() => window.print()}>
            <Printer size={15} aria-hidden="true" />
            <span>{t.print}</span>
          </button>
        </div>
      </div>

      {isRevoked && certificate.revokeReason && (
        <div className="form-alert no-print mb-5" role="alert">
          <strong>{t.revokedBanner}</strong> {certificate.revokeReason}
        </div>
      )}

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
          <span className="certificate-paper-kicker">{t.certKicker}</span>
          <h2>
            {t.certHeadingA} <span>{t.certHeadingB}</span>
          </h2>
          <p className="certificate-recipient-intro">{t.intro}</p>
          <h3>{certificate.student?.name || 'Mahasiswa'}</h3>
          {certificate.student?.nim && (
            <p className="certificate-nim mono-num">NIM {certificate.student.nim}</p>
          )}
          <p className="certificate-description">{t.completed}</p>
          <strong className="certificate-practicum">
            {certificate.practicum?.name || 'Praktikum'}
            {certificate.practicum?.code ? ` · ${certificate.practicum.code}` : ''}
          </strong>
          <div className="certificate-score">
            <div>
              <span>{t.finalScore}</span>
              <strong className="mono-num">
                {Number(certificate.finalScore).toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')}
              </strong>
            </div>
            <i aria-hidden="true" />
            <div>
              <span>{t.grade}</span>
              <strong>{certificate.letterGrade}</strong>
            </div>
            {certificate.qrCodeDataUrl && (
              <>
                <i aria-hidden="true" />
                <div>
                  <span>{t.scanQr}</span>
                  <img
                    src={certificate.qrCodeDataUrl}
                    alt={`QR ${certificate.id}`}
                    className="mx-auto h-16 w-16 border border-slate-200 bg-white p-0.5"
                  />
                </div>
              </>
            )}
          </div>
          <div className="certificate-paper-footer">
            <div>
              <span>{t.certIdLabel}</span>
              <strong className="mono-num">
                {certificate.id} {certificate.tokenId ? `(#${certificate.tokenId})` : ''}
              </strong>
            </div>
            <div>
              <span>{t.issuedLabel}</span>
              <strong>
                {issued
                  ? new Date(issued).toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-GB', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })
                  : '—'}
              </strong>
            </div>
            <div className="certificate-signature">
              <span>{t.statusLabel}</span>
              <strong style={isRevoked ? { color: '#b02a37' } : undefined}>
                {isRevoked ? (
                  <ShieldAlert size={14} aria-hidden="true" />
                ) : (
                  <CheckCircle2 size={14} aria-hidden="true" />
                )}{' '}
                {certificate.status} · {pqcOk ? 'HYBRID OK' : 'UNVERIFIED'}
              </strong>
            </div>
          </div>
        </div>
      </article>

      <section className="portal-card no-print mt-6">
        <div className="portal-card-title flex-wrap gap-2">
          <span>{t.proofTitle}</span>
          <a
            href={crlHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#e53b27] hover:underline"
          >
            <Lock size={14} aria-hidden="true" />
            <span>{t.crlLink}</span>
          </a>
        </div>
        <dl className="mt-4 grid gap-4 border-t border-slate-200 pt-4 text-xs sm:grid-cols-2">
          <div>
            <dt className="font-semibold text-slate-500">{t.sigLabel}</dt>
            <dd className="mt-1 font-bold text-[#08243a]">
              {certificate.pqcVerification?.hybridAlgorithm || 'Hybrid Ed25519 + ML-DSA-87 (FIPS 204)'}
            </dd>
            <dd className="mono-num mt-1 space-y-0.5 text-[11px]">
              <span className={`block font-semibold ${pqcOk ? 'text-[#1f5c43]' : 'text-red-700'}`}>
                {t.pqcLabel}: {pqcOk ? 'VERIFIED (256-bit quantum security)' : 'MISMATCH'}
              </span>
              <span className={`block font-semibold ${edOk ? 'text-[#1f5c43]' : 'text-slate-500'}`}>
                {t.classicalLabel}: {edOk ? 'VERIFIED' : 'LEGACY / UNSET'}
              </span>
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500">{t.kemLabel}</dt>
            <dd className="mt-1 font-bold text-[#08243a]">
              {certificate.pqcVerification?.kemAlgorithm || 'ML-KEM-1024 (NIST FIPS 203)'}
            </dd>
            <dd className="mono-num mt-1 text-slate-600">
              KEM ID: {certificate.pqcVerification?.kemEnvelopePreview?.kemFingerprint || '—'}
            </dd>
            <dd className="mono-num mt-0.5 truncate text-[11px] text-slate-500">
              Key ID: {certificate.pqcVerification?.keyId || certificate.pqcKeyId || '—'}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500">{t.sha3Label}</dt>
            <dd className="mono-num mt-1 break-all font-semibold text-[#08243a]">
              {certificate.documentSha3Hash || '—'}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-500">{t.sbtLabel}</dt>
            <dd className="mono-num mt-1 break-all font-semibold text-[#08243a]">
              {certificate.sbtContractAddress || '—'} (Chain {certificate.sbtChainId || 80002})
            </dd>
            <dd className="mono-num mt-1 truncate text-slate-500">
              Tx: {certificate.sbtTxHash || '—'}
            </dd>
          </div>
          <div className="border-t border-slate-200 pt-3 sm:col-span-2">
            <dt className="font-semibold text-slate-500">
              {t.sigSnippetLabel} · Key Fingerprint{' '}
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
