'use client';

import React from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  CheckCircle2,
  ExternalLink,
  Award,
  ArrowLeft,
  Calendar,
  User,
  GraduationCap,
  Hash,
  Share2,
} from 'lucide-react';

interface VerifyPageProps {
  params: {
    tokenId: string;
  };
}

export default function VerifyPage({ params }: VerifyPageProps) {
  const { tokenId } = params;

  // Mock verified certificate data corresponding to on-chain CertificateSBT
  const cert = {
    tokenId: tokenId || '1',
    studentName: 'Budi Santoso',
    nim: '2110511045',
    practicumName: 'Praktikum Rekayasa Bioproses',
    practicumCode: 'TK-301',
    finalScore: 88.5,
    letterGrade: 'A',
    status: 'VALID',
    issuedDate: '15 Januari 2026',
    issuer: 'Laboratorium Bioproses FTUI',
    issuerAddress: '0x71C840C1A1c73a87Fa528D98C4cba8f07F3bE04E',
    recipientAddress: '0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc',
    txHash: '0x92f8cb831f24d77685642a8435d21bbf9e6587fae51ef34a179c3a377038e219',
    ipfsMetadata: 'ipfs://bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi',
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-xs font-semibold text-gray-400 hover:text-white transition mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Kembali ke Beranda
      </Link>

      <div className="glass-panel rounded-3xl p-8 sm:p-10 border border-indigo-500/20 shadow-2xl relative overflow-hidden">
        {/* Verification banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-white/5 gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">Terverifikasi On-Chain</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span className="text-xs text-gray-400">Polygon Amoy Testnet</span>
              </div>
              <h1 className="text-2xl font-bold text-white mt-0.5">Sertifikat Kelulusan Asli</h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              STATUS: {cert.status}
            </span>
          </div>
        </div>

        {/* Certificate Card Preview */}
        <div className="mt-8 p-8 rounded-2xl bg-gradient-to-br from-indigo-950/40 via-gray-900/60 to-slate-950/80 border border-indigo-500/30 text-center relative">
          <div className="inline-block px-3 py-1 rounded-md bg-indigo-500/20 text-indigo-300 font-mono text-xs font-semibold mb-4 border border-indigo-500/30">
            SOULBOUND TOKEN (SBT) #{cert.tokenId}
          </div>

          <h2 className="text-3xl font-extrabold text-white tracking-tight">{cert.studentName}</h2>
          <p className="text-sm text-gray-400 font-mono mt-1">NIM: {cert.nim}</p>

          <p className="text-xs text-gray-300 max-w-md mx-auto mt-4">
            Telah menyelesaikan seluruh modul teori dan praktikum laboratorium dengan hasil memuaskan:
          </p>

          <div className="text-xl font-bold text-indigo-300 mt-2">{cert.practicumName}</div>
          <div className="text-xs text-gray-400 font-mono">Kode: {cert.practicumCode}</div>

          <div className="mt-6 flex items-center justify-center gap-8">
            <div className="text-center">
              <div className="text-xs text-gray-400 uppercase tracking-wider">Nilai Akhir</div>
              <div className="text-2xl font-extrabold text-white mt-0.5">{cert.finalScore}</div>
            </div>
            <div className="h-8 w-px bg-white/10" />
            <div className="text-center">
              <div className="text-xs text-gray-400 uppercase tracking-wider">Grade</div>
              <div className="text-2xl font-extrabold text-emerald-400 mt-0.5">{cert.letterGrade}</div>
            </div>
          </div>
        </div>

        {/* Technical Ledger Proofs */}
        <div className="mt-8 space-y-4">
          <h3 className="text-sm font-bold text-gray-200 uppercase tracking-wider">Bukti Kriptografis Blockchain</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
            <div className="p-4 rounded-xl bg-gray-900/80 border border-gray-800 space-y-1">
              <span className="text-gray-500 block">Transaction Hash (Mint):</span>
              <a
                href={`https://amoy.polygonscan.com/tx/${cert.txHash}`}
                target="_blank"
                rel="noreferrer"
                className="text-indigo-400 hover:underline flex items-center gap-1 break-all"
              >
                {cert.txHash.slice(0, 24)}...
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
            </div>

            <div className="p-4 rounded-xl bg-gray-900/80 border border-gray-800 space-y-1">
              <span className="text-gray-500 block">IPFS Metadata (Pinata):</span>
              <span className="text-sky-400 break-all">{cert.ipfsMetadata.slice(0, 32)}...</span>
            </div>

            <div className="p-4 rounded-xl bg-gray-900/80 border border-gray-800 space-y-1">
              <span className="text-gray-500 block">Penerbit (Issuer):</span>
              <span className="text-gray-300">{cert.issuer}</span>
            </div>

            <div className="p-4 rounded-xl bg-gray-900/80 border border-gray-800 space-y-1">
              <span className="text-gray-500 block">Tanggal Penerbitan:</span>
              <span className="text-gray-300">{cert.issuedDate}</span>
            </div>
          </div>
        </div>

        {/* HRD / Recruiter note */}
        <div className="mt-8 p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-start gap-3 text-xs text-indigo-200">
          <Award className="w-5 h-5 shrink-0 mt-0.5 text-indigo-400" />
          <div>
            <strong>Informasi untuk Tim HRD / Perekrut:</strong> Sertifikat ini menggunakan standar ERC-721 Soulbound Token. Token ini terikat secara permanen pada wallet mahasiswa dan tidak dapat dipalsukan, ditransfer, atau dimanipulasi oleh pihak mana pun.
          </div>
        </div>
      </div>
    </div>
  );
}
