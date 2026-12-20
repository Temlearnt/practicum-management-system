'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Award,
  Camera,
  CheckCircle2,
  FileCheck2,
  ListChecks,
  Printer,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { API_ROOT, readApiError } from '@/lib/api';
import { FileDropzone } from '@/components/FileDropzone';
import { QrScannerModal } from '@/components/QrScannerModal';

type UploadVerificationResult = {
  verified: boolean;
  mode: string;
  fileName: string;
  fileSize: number;
  fileSha3Hash: string;
  expectedSha3Hash?: string;
  pqcValid: boolean;
  pqcAlgorithm?: string;
  publicKeyFingerprint?: string;
  registryStatus?: string;
  certificateId?: string;
  tokenId?: string;
  sbtTxHash?: string;
  message: string;
  credential?: {
    id: string;
    tokenId: string;
    studentName: string;
    nim: string;
    practicumCode: string;
    practicumName: string;
    finalScore: number;
    letterGrade: string;
  };
};

type BatchVerifyItem = {
  query: string;
  found: boolean;
  id?: string;
  tokenId?: string;
  status: string;
  hybridValid?: boolean;
  studentName?: string;
  nim?: string;
  practicumCode?: string;
  letterGrade?: string;
};

export default function CertificateLookupPage() {
  const router = useRouter();
  const [tab, setTab] = useState<'id' | 'upload' | 'batch'>('id');
  const [certificateId, setCertificateId] = useState('');
  const [optionalId, setOptionalId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [result, setResult] = useState<UploadVerificationResult | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [batchInput, setBatchInput] = useState('cert-web-001\n1001');
  const [batchBusy, setBatchBusy] = useState(false);
  const [batchError, setBatchError] = useState('');
  const [batchResults, setBatchResults] = useState<{
    checked: number;
    validCount: number;
    results: BatchVerifyItem[];
  } | null>(null);

  function submitLookup(event: FormEvent) {
    event.preventDefault();
    if (certificateId.trim()) {
      router.push(`/verify/${encodeURIComponent(certificateId.trim())}`);
    }
  }

  function handleQrDetected(raw: string) {
    setScannerOpen(false);
    const cleaned = raw.trim();
    const match = cleaned.match(/\/verify\/([^/?#]+)/i);
    const targetId = match ? decodeURIComponent(match[1]) : cleaned;
    setCertificateId(targetId);
    router.push(`/verify/${encodeURIComponent(targetId)}`);
  }

  async function submitBatch(event: FormEvent) {
    event.preventDefault();
    const ids = batchInput
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (ids.length === 0) return;
    setBatchBusy(true);
    setBatchError('');
    try {
      const res = await fetch(`${API_ROOT}/certificates/batch-verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      setBatchResults(await res.json());
    } catch (err) {
      setBatchError(err instanceof Error ? err.message : 'Gagal memverifikasi batch sertifikat.');
    } finally {
      setBatchBusy(false);
    }
  }

  async function submitUpload(event: FormEvent) {
    event.preventDefault();
    if (!file) return;
    setBusy(true);
    setUploadError('');
    setResult(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (optionalId.trim()) {
        formData.append('certificateId', optionalId.trim());
      }
      const response = await fetch(`${API_ROOT}/certificates/verify-upload`, {
        method: 'POST',
        body: formData,
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        if (data?.fileSha3Hash) {
          setResult(data as UploadVerificationResult);
          return;
        }
        throw new Error(
          data?.message || (await readApiError(response)),
        );
      }
      setResult(data as UploadVerificationResult);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Gagal memeriksa berkas sertifikat.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="portal-subpage certificate-lookup">
      <div className="subpage-kicker">SIPRAM · Sertifikat PQC & Blockchain</div>
      <div className="certificate-hero">
        <div className="certificate-icon">
          <Award size={26} aria-hidden="true" />
        </div>
        <span className="eyebrow">Verifikasi Kriptografi Pasca-Kuantum</span>
        <h1>
          Periksa keaslian <span>sertifikat.</span>
        </h1>
        <p>
          Cek dengan ID Sertifikat atau unggah file sertifikat (PDF, PNG, JPG, atau kredensial{' '}
          <span className="mono-num">.sipram.json</span>) untuk verifikasi hash SHA3-256 dan
          tanda tangan ML-DSA-87.
        </p>

        {/* Clean Solid Tab Switcher */}
        <div className="mx-auto mt-6 inline-flex flex-wrap justify-center rounded-lg border border-slate-200 bg-[#F1F4F9] p-1">
          <button
            type="button"
            onClick={() => {
              setTab('id');
              setUploadError('');
            }}
            className={`min-h-[38px] whitespace-nowrap rounded-md px-3.5 text-xs font-semibold transition-colors ${
              tab === 'id'
                ? 'bg-[#08243a] text-white'
                : 'text-slate-600 hover:text-[#08243a]'
            }`}
          >
            Cek ID / Scan QR
          </button>
          <button
            type="button"
            onClick={() => setTab('upload')}
            className={`min-h-[38px] whitespace-nowrap rounded-md px-3.5 text-xs font-semibold transition-colors ${
              tab === 'upload'
                ? 'bg-[#08243a] text-white'
                : 'text-slate-600 hover:text-[#08243a]'
            }`}
          >
            Unggah File
          </button>
          <button
            type="button"
            onClick={() => setTab('batch')}
            className={`inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-md px-3.5 text-xs font-semibold transition-colors ${
              tab === 'batch'
                ? 'bg-[#08243a] text-white'
                : 'text-slate-600 hover:text-[#08243a]'
            }`}
          >
            <ListChecks size={13} aria-hidden="true" />
            <span>Batch HRD</span>
          </button>
        </div>

        {tab === 'id' ? (
          <form className="certificate-search" onSubmit={submitLookup}>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="certificate-id" className="!mb-0">
                ID Sertifikat atau Token SBT
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setScannerOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#08243a] hover:text-[#e53b27]"
                >
                  <Camera size={13} aria-hidden="true" /> Pindai QR
                </button>
                <button
                  type="button"
                  onClick={() => setCertificateId('cert-web-001')}
                  className="mono-num text-xs font-semibold text-[#e53b27] hover:underline"
                >
                  Contoh: cert-web-001
                </button>
              </div>
            </div>
            <div>
              <input
                id="certificate-id"
                required
                value={certificateId}
                onChange={(e) => setCertificateId(e.target.value)}
                placeholder="Contoh: cert-web-001 atau 1001"
              />
              <button className="button button-primary">
                <span>Cek sertifikat</span>
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            </div>
          </form>
        ) : tab === 'batch' ? (
          <form className="mx-auto mt-7 max-w-[580px] space-y-3 text-left" onSubmit={submitBatch}>
            <label htmlFor="batch-ids" className="block text-xs font-semibold text-[#08243a]">
              Masukkan hingga 15 ID sertifikat atau Token SBT (pisahkan baris baru atau koma)
            </label>
            <textarea
              id="batch-ids"
              rows={4}
              value={batchInput}
              onChange={(e) => setBatchInput(e.target.value)}
              placeholder={'cert-web-001\ncert-db-002\n1001'}
              className="mono-num w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#08243a] focus:border-[#e53b27] focus:outline-none"
            />
            {batchError && (
              <div className="form-alert text-xs" role="alert">
                {batchError}
              </div>
            )}
            <button
              type="submit"
              disabled={batchBusy}
              className="button button-primary w-full justify-center"
            >
              <ListChecks size={15} aria-hidden="true" />
              <span>{batchBusy ? 'Memeriksa…' : 'Verifikasi Semua Sekaligus'}</span>
            </button>
            {batchResults && (
              <div className="mt-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                <p className="text-xs font-bold text-[#08243a]">
                  Hasil Pemeriksaan:{' '}
                  <span className="mono-num text-[#1f5c43]">
                    {batchResults.validCount} Valid
                  </span>{' '}
                  dari <span className="mono-num">{batchResults.checked}</span> ID
                </p>
                <div className="mt-3 divide-y divide-slate-200 text-xs">
                  {batchResults.results.map((item) => (
                    <div key={item.query} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                      <div>
                        <span className="mono-num font-bold text-[#08243a]">{item.query}</span>
                        {item.found ? (
                          <p className="text-[11px] text-slate-600">
                            {item.studentName} ({item.nim}) · {item.practicumCode} · Nilai{' '}
                            {item.letterGrade}
                          </p>
                        ) : (
                          <p className="text-[11px] text-red-700">Tidak terdaftar di registri</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-bold ${
                            item.found && item.status === 'VALID' && item.hybridValid
                              ? 'text-[#1f5c43]'
                              : 'text-red-700'
                          }`}
                        >
                          {item.found
                            ? item.status === 'VALID' && item.hybridValid
                              ? 'VALID (Hybrid PQC)'
                              : item.status
                            : 'TIDAK ADA'}
                        </span>
                        {item.found && item.id && (
                          <Link
                            href={`/verify/${encodeURIComponent(item.id)}`}
                            className="font-semibold text-[#e53b27] hover:underline"
                          >
                            Detail →
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </form>
        ) : (
          <form className="mx-auto mt-7 max-w-[540px] space-y-4 text-left" onSubmit={submitUpload}>
            <div>
              <label
                htmlFor="certificate-file"
                className="mb-1.5 block text-xs font-semibold text-[#08243a]"
              >
                File Sertifikat (PDF, PNG, JPG, atau .sipram.json · Maks. 5 MB)
              </label>
              <FileDropzone
                id="certificate-file"
                accept=".pdf,.png,.jpg,.jpeg,.json"
                file={file}
                onFileChange={setFile}
                label="Pilih atau seret berkas sertifikat untuk diuji"
                hint="PDF, PNG, JPG, atau .sipram.json · maks 5 MB (SHA3-256 + ML-DSA-87)"
              />
            </div>

            <div>
              <label
                htmlFor="optional-cert-id"
                className="mb-1 block text-xs font-semibold text-[#08243a]"
              >
                ID Sertifikat Pembanding (opsional untuk file PDF/gambar)
              </label>
              <input
                id="optional-cert-id"
                value={optionalId}
                onChange={(e) => setOptionalId(e.target.value)}
                placeholder="Mis. cert-web-001 (kosongkan jika unggah .sipram.json)"
                className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-[#08243a] focus:border-[#e53b27] focus:outline-none"
              />
            </div>

            {uploadError && (
              <div className="form-alert" role="alert">
                {uploadError}
              </div>
            )}

            <button
              type="submit"
              disabled={busy || !file}
              className="button button-primary w-full disabled:opacity-60"
            >
              <FileCheck2 size={16} aria-hidden="true" />
              <span>{busy ? 'Memverifikasi SHA3-256 & ML-DSA-87…' : 'Verifikasi File Sekarang'}</span>
            </button>
          </form>
        )}

        {result && (
          <div
            className={`mx-auto mt-6 max-w-[640px] rounded-xl border p-5 text-left ${
              result.verified
                ? 'border-[#c5e8d8] bg-[#e8f7f0]'
                : 'border-[#f5c2c7] bg-[#fdf2f4]'
            }`}
          >
            <div className="flex items-start gap-3">
              {result.verified ? (
                <CheckCircle2 size={22} className="mt-0.5 shrink-0 text-[#1f5c43]" />
              ) : (
                <ShieldAlert size={22} className="mt-0.5 shrink-0 text-[#b02a37]" />
              )}
              <div className="min-w-0 flex-1">
                <h2
                  className={`font-display text-lg font-bold ${
                    result.verified ? 'text-[#1f5c43]' : 'text-[#b02a37]'
                  }`}
                >
                  {result.verified ? 'Sertifikat Asli & Terverifikasi PQC' : 'Verifikasi Gagal / Tidak Cocok'}
                </h2>
                <p className="mt-1 text-xs text-slate-700">{result.message}</p>

                <dl className="mt-3 grid gap-1.5 border-t border-slate-300/60 pt-3 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-600">File Diuji</dt>
                    <dd className="mono-num font-semibold text-[#08243a]">{result.fileName}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-600">SHA3-256 Berkas</dt>
                    <dd className="mono-num truncate font-semibold text-[#08243a]">
                      {result.fileSha3Hash}
                    </dd>
                  </div>
                  {result.publicKeyFingerprint && (
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-600">Algoritma & Key ID</dt>
                      <dd className="mono-num font-semibold text-[#08243a]">
                        {result.pqcAlgorithm} · {result.publicKeyFingerprint.slice(0, 16)}…
                      </dd>
                    </div>
                  )}
                  {result.credential && (
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-600">Pemilik & Nilai</dt>
                      <dd className="font-semibold text-[#08243a]">
                        {result.credential.studentName} ({result.credential.nim}) ·{' '}
                        {result.credential.practicumCode} ({result.credential.letterGrade})
                      </dd>
                    </div>
                  )}
                </dl>

                {result.certificateId && (
                  <div className="mt-4">
                    <Link
                      href={`/verify/${encodeURIComponent(result.certificateId)}`}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#08243a] px-3.5 text-xs font-semibold text-white hover:bg-[#e53b27]"
                    >
                      <span>Buka Halaman Sertifikat Resmi</span>
                      <ArrowRight size={13} aria-hidden="true" />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="certificate-assurance">
          <ShieldCheck size={15} aria-hidden="true" />
          <span>Dilindungi tanda tangan pasca-kuantum ML-DSA-87 (FIPS 204) & Polygon Amoy SBT</span>
        </div>
      </div>

      <div className="certificate-bottom">
        <div>
          <strong>Sudah menemukan sertifikat?</strong>
          <span>Unduh PDF resmi ber-QR Code, W3C VC, atau tambahkan langsung ke LinkedIn.</span>
        </div>
        <Printer size={19} aria-hidden="true" />
      </div>

      <QrScannerModal
        open={scannerOpen}
        title="Pindai QR Sertifikat"
        description="Arahkan kamera ke kode QR pada PDF atau layar sertifikat. Mendukung iPhone/Safari, Firefox, Chrome & Android."
        onDetected={handleQrDetected}
        onClose={() => setScannerOpen(false)}
      />
    </div>
  );
}
