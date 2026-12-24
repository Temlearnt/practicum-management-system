import type { Metadata } from 'next';
import Link from 'next/link';
import { Award, ArrowLeft, ExternalLink, FileDown, ShieldCheck } from 'lucide-react';
import { getDb } from '@/lib/mockDb';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: { nim: string };
}): Promise<Metadata> {
  const nim = decodeURIComponent(params.nim).trim();
  const db = getDb();
  const student = db.users.find((u) => u.nim === nim);
  if (!student) {
    return {
      title: `Portofolio Kredensial (${nim}) · SIPRAM FT UNKRIS`,
      description: 'Transkrip kredensial praktikum terverifikasi Fakultas Teknik UNKRIS.',
    };
  }
  const count = db.certificates.filter((c) => c.userId === student.id && c.status === 'VALID').length;
  return {
    title: `Portofolio Kredensial: ${student.name} (${nim}) · SIPRAM`,
    description: `${count} sertifikat praktikum resmi terverifikasi hybrid Ed25519 + ML-DSA-87 milik ${student.name} di Fakultas Teknik UNKRIS.`,
    openGraph: {
      title: `Portofolio Kredensial: ${student.name} (${nim})`,
      description: `${count} sertifikat praktikum terverifikasi di SIPRAM FT UNKRIS.`,
    },
  };
}

export default function StudentPortfolioPage({ params }: { params: { nim: string } }) {
  const nim = decodeURIComponent(params.nim).trim();
  const db = getDb();
  const student = db.users.find((u) => u.nim === nim && u.role === 'MAHASISWA');

  if (!student) {
    return (
      <div className="portal-subpage flex min-h-[60vh] items-center justify-center">
        <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <Award size={28} className="mx-auto text-slate-400" aria-hidden="true" />
          <h1 className="mt-4 font-display text-2xl font-bold text-[#08243a]">
            Portofolio Tidak Ditemukan
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Tidak ada data kredensial mahasiswa untuk NIM <span className="mono-num font-semibold">{nim}</span>.
          </p>
          <Link href="/sertifikat" className="button button-primary mt-6 inline-flex">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Cek Sertifikat</span>
          </Link>
        </section>
      </div>
    );
  }

  const certs = db.certificates
    .filter((c) => c.userId === student.id)
    .map((c) => {
      const practicum = db.practicums.find((p) => p.id === c.practicumId);
      return { cert: c, practicum };
    });
  const validCerts = certs.filter((item) => item.cert.status === 'VALID');
  const avgScore =
    validCerts.length > 0
      ? (validCerts.reduce((sum, item) => sum + Number(item.cert.finalScore || 0), 0) / validCerts.length).toFixed(2)
      : '—';

  return (
    <div className="portal-subpage">
      <div className="mb-5">
        <Link href="/sertifikat" className="back-link">
          <ArrowLeft size={15} aria-hidden="true" /> Kembali ke verifikasi sertifikat
        </Link>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="bg-[#08243a] px-6 py-8 text-white sm:px-8">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/80">
            <ShieldCheck size={14} className="text-[#4ade80]" aria-hidden="true" />
            Transkrip Kredensial Praktikum · Hybrid Ed25519 + ML-DSA-87
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight">
            {student.name}
          </h1>
          <p className="mono-num mt-1 text-sm text-white/75">
            NIM {student.nim} · Fakultas Teknik Universitas Krisnadwipayana
          </p>
          <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-white/15 pt-5 sm:grid-cols-3">
            <div>
              <dt className="text-xs text-white/65">Sertifikat Valid</dt>
              <dd className="mono-num mt-0.5 text-2xl font-extrabold">{validCerts.length}</dd>
            </div>
            <div>
              <dt className="text-xs text-white/65">Rata-Rata Nilai</dt>
              <dd className="mono-num mt-0.5 text-2xl font-extrabold">{avgScore}</dd>
            </div>
            <div>
              <dt className="text-xs text-white/65">Total Kredensial</dt>
              <dd className="mono-num mt-0.5 text-2xl font-extrabold">{certs.length}</dd>
            </div>
          </dl>
        </div>

        <div className="p-6 sm:p-8">
          <h2 className="font-display text-lg font-bold text-[#08243a]">
            Daftar Kredensial Terverifikasi
          </h2>
          {certs.length === 0 ? (
            <p className="mt-4 py-8 text-center text-sm text-slate-500">
              Belum ada sertifikat praktikum yang diterbitkan untuk mahasiswa ini.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-200 border-t border-slate-200">
              {certs.map(({ cert, practicum }) => (
                <article
                  key={cert.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-5"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="mono-num font-bold text-[#e53b27]">
                        {practicum?.code || 'FT'} · Token #{cert.tokenId}
                      </span>
                      <span
                        className={`font-bold ${
                          cert.status === 'VALID' ? 'text-[#1f5c43]' : 'text-red-700'
                        }`}
                      >
                        {cert.status}
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-base font-bold text-[#08243a]">
                      {practicum?.name || 'Praktikum Laboratorium'}
                    </h3>
                    <p className="mono-num mt-0.5 text-xs text-slate-600">
                      Nilai {Number(cert.finalScore).toFixed(2)} ({cert.letterGrade}) · Terbit{' '}
                      {new Date(cert.issuedAt).toLocaleDateString('id-ID', {
                        day: '2-digit',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/verify/${encodeURIComponent(cert.id)}`}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#08243a] px-3.5 text-xs font-semibold text-white hover:bg-[#e53b27]"
                    >
                      <ExternalLink size={13} aria-hidden="true" />
                      <span>Verifikasi</span>
                    </Link>
                    <a
                      href={`/api/v1/certificates/verify/${encodeURIComponent(cert.id)}?format=pdf`}
                      download
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-[#08243a] hover:border-[#08243a]"
                    >
                      <FileDown size={13} aria-hidden="true" />
                      <span>PDF</span>
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
