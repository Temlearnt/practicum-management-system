'use client';

import { useState } from 'react';
import { BarChart3, Download } from 'lucide-react';

export type AnalyticsData = {
  gradeDistribution: Array<{ label: string; count: number }>;
  passRate: number;
  totalGraded: number;
  attendance: { PRESENT: number; LATE: number; ABSENT: number };
  byRumpun: Array<{ rumpun: string; count: number }>;
  revenue: { paid: number; refunded: number; pending: number };
  queues: {
    pendingRegistrations: number;
    pendingSubmissions: number;
    pendingLeaves: number;
    openAppeals: number;
  };
};

export function PortalAnalyticsPanel({ data }: { data: AnalyticsData | null }) {
  const [activeGrade, setActiveGrade] = useState<string | null>(null);
  const [activeRumpun, setActiveRumpun] = useState<string | null>(null);

  if (!data) return null;

  const maxGrade = Math.max(1, ...data.gradeDistribution.map((g) => g.count));
  const maxRumpun = Math.max(1, ...data.byRumpun.map((r) => r.count));
  const totalAtt = data.attendance.PRESENT + data.attendance.LATE + data.attendance.ABSENT;
  const attBase = Math.max(1, totalAtt);
  const presentRate = totalAtt > 0 ? Math.round(((data.attendance.PRESENT + data.attendance.LATE) / totalAtt) * 100) : 0;

  function exportCsv() {
    if (!data) return;
    const rows = [
      ['Kategori', 'Item', 'Nilai'],
      ['Ringkasan', 'Tingkat Kelulusan (%)', String(data.passRate)],
      ['Ringkasan', 'Total Dinilai', String(data.totalGraded)],
      ['Kehadiran', 'Hadir', String(data.attendance.PRESENT)],
      ['Kehadiran', 'Terlambat', String(data.attendance.LATE)],
      ['Kehadiran', 'Absen', String(data.attendance.ABSENT)],
      ['Pendapatan', 'Lunas (IDR)', String(data.revenue.paid)],
      ['Pendapatan', 'Pending (IDR)', String(data.revenue.pending)],
      ['Pendapatan', 'Refund (IDR)', String(data.revenue.refunded)],
      ...data.gradeDistribution.map((g) => ['Sebaran Nilai', g.label, String(g.count)]),
      ...data.byRumpun.map((r) => ['Peserta Rumpun', r.rumpun, String(r.count)]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sipram-analitik-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="portal-card">
      <div className="portal-card-title flex-wrap gap-2">
        <span className="inline-flex items-center gap-2">
          <BarChart3 size={17} className="text-[#08243a]" aria-hidden="true" />
          <span>Analitik Akademik & Pendapatan Laboratorium</span>
        </span>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-[#08243a] hover:border-[#08243a]"
        >
          <Download size={13} aria-hidden="true" />
          <span>Ekspor Analitik CSV</span>
        </button>
      </div>

      {/* KPI Strip */}
      <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-200 pt-4 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
          <dt className="text-[11px] font-medium text-slate-500">Tingkat Kelulusan</dt>
          <dd className="mono-num mt-1 text-xl font-extrabold text-[#1f5c43]">{data.passRate}%</dd>
          <p className="mono-num text-[11px] text-slate-500">{data.totalGraded} mahasiswa dinilai</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
          <dt className="text-[11px] font-medium text-slate-500">Rasio Kehadiran</dt>
          <dd className="mono-num mt-1 text-xl font-extrabold text-[#08243a]">{presentRate}%</dd>
          <p className="mono-num text-[11px] text-slate-500">{totalAtt} catatan presensi</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
          <dt className="text-[11px] font-medium text-slate-500">Pendapatan Lunas</dt>
          <dd className="mono-num mt-1 text-base font-extrabold text-[#1f5c43]">
            Rp {data.revenue.paid.toLocaleString('id-ID')}
          </dd>
          <p className="mono-num text-[11px] text-slate-500">
            Pending Rp {data.revenue.pending.toLocaleString('id-ID')}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
          <dt className="text-[11px] font-medium text-slate-500">Antrean Layanan</dt>
          <dd className="mono-num mt-1 text-xl font-extrabold text-[#e53b27]">
            {data.queues.pendingRegistrations +
              data.queues.pendingSubmissions +
              data.queues.pendingLeaves +
              data.queues.openAppeals}
          </dd>
          <p className="text-[11px] text-slate-500">Daftar · Laporan · Izin · Tiket</p>
        </div>
      </dl>

      <div className="mt-5 grid gap-6 border-t border-slate-200 pt-5 lg:grid-cols-2">
        {/* Interactive Grade Distribution */}
        <div>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Sebaran Nilai Huruf (A–E)
            </h3>
            {activeGrade && (
              <span className="mono-num text-[11px] font-semibold text-[#08243a]">
                {activeGrade}:{' '}
                {data.gradeDistribution.find((g) => g.label === activeGrade)?.count ?? 0} mhs (
                {data.totalGraded > 0
                  ? Math.round(
                      ((data.gradeDistribution.find((g) => g.label === activeGrade)?.count ?? 0) /
                        data.totalGraded) *
                        100,
                    )
                  : 0}
                %)
              </span>
            )}
          </div>
          <div className="mt-3 space-y-2">
            {data.gradeDistribution.map((g) => {
              const pct = Math.round((g.count / maxGrade) * 100);
              const share = data.totalGraded > 0 ? Math.round((g.count / data.totalGraded) * 100) : 0;
              const isSelected = activeGrade === g.label;
              return (
                <button
                  key={g.label}
                  type="button"
                  onMouseEnter={() => setActiveGrade(g.label)}
                  onFocus={() => setActiveGrade(g.label)}
                  onMouseLeave={() => setActiveGrade(null)}
                  onClick={() => setActiveGrade(isSelected ? null : g.label)}
                  className={`flex w-full items-center gap-2 rounded-lg px-1.5 py-1 text-left text-xs transition-colors ${
                    isSelected ? 'bg-[#F1F5F9]' : 'hover:bg-[#F8FAFC]'
                  }`}
                >
                  <span className="mono-num w-6 font-bold text-[#08243a]">{g.label}</span>
                  <div className="h-3.5 flex-1 overflow-hidden rounded bg-slate-100">
                    <div
                      className={`h-full rounded transition-all ${
                        isSelected ? 'bg-[#e53b27]' : 'bg-[#08243a]'
                      }`}
                      style={{ width: `${g.count > 0 ? Math.max(6, pct) : 0}%` }}
                    />
                  </div>
                  <span className="mono-num w-14 text-right font-semibold text-slate-600">
                    {g.count} ({share}%)
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Rumpun & Attendance */}
        <div className="space-y-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Peserta per Rumpun Lab
              </h3>
              {activeRumpun && (
                <span className="mono-num text-[11px] font-semibold text-[#e53b27]">
                  {activeRumpun}:{' '}
                  {data.byRumpun.find((r) => r.rumpun === activeRumpun)?.count ?? 0} peserta
                </span>
              )}
            </div>
            <div className="mt-3 space-y-2">
              {data.byRumpun.map((r) => {
                const pct = Math.round((r.count / maxRumpun) * 100);
                const isSelected = activeRumpun === r.rumpun;
                return (
                  <button
                    key={r.rumpun}
                    type="button"
                    onMouseEnter={() => setActiveRumpun(r.rumpun)}
                    onFocus={() => setActiveRumpun(r.rumpun)}
                    onMouseLeave={() => setActiveRumpun(null)}
                    onClick={() => setActiveRumpun(isSelected ? null : r.rumpun)}
                    className={`flex w-full items-center gap-2 rounded-lg px-1.5 py-1 text-left text-xs transition-colors ${
                      isSelected ? 'bg-[#F1F5F9]' : 'hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <span className="mono-num w-14 font-bold text-[#e53b27]">{r.rumpun}</span>
                    <div className="h-3.5 flex-1 overflow-hidden rounded bg-slate-100">
                      <div
                        className={`h-full rounded transition-all ${
                          isSelected ? 'bg-[#08243a]' : 'bg-[#e53b27]'
                        }`}
                        style={{ width: `${r.count > 0 ? Math.max(6, pct) : 0}%` }}
                      />
                    </div>
                    <span className="mono-num w-8 text-right font-semibold text-slate-600">
                      {r.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Proporsi Kehadiran ({totalAtt} catatan)
            </h3>
            <div className="mt-2.5 flex h-3.5 w-full overflow-hidden rounded bg-slate-100">
              <div
                className="bg-[#1f5c43]"
                style={{ width: `${(data.attendance.PRESENT / attBase) * 100}%` }}
                title={`Hadir: ${data.attendance.PRESENT}`}
              />
              <div
                className="bg-amber-500"
                style={{ width: `${(data.attendance.LATE / attBase) * 100}%` }}
                title={`Terlambat: ${data.attendance.LATE}`}
              />
              <div
                className="bg-[#b02a37]"
                style={{ width: `${(data.attendance.ABSENT / attBase) * 100}%` }}
                title={`Absen: ${data.attendance.ABSENT}`}
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-4 text-[11px] font-semibold">
              <span className="mono-num text-[#1f5c43]">Hadir: {data.attendance.PRESENT}</span>
              <span className="mono-num text-amber-700">Terlambat: {data.attendance.LATE}</span>
              <span className="mono-num text-red-700">Absen: {data.attendance.ABSENT}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
