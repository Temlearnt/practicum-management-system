'use client';

import { BarChart3 } from 'lucide-react';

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
  if (!data) return null;

  const maxGrade = Math.max(1, ...data.gradeDistribution.map((g) => g.count));
  const maxRumpun = Math.max(1, ...data.byRumpun.map((r) => r.count));
  const totalAtt = data.attendance.PRESENT + data.attendance.LATE + data.attendance.ABSENT;
  const attBase = Math.max(1, totalAtt);

  return (
    <section className="portal-card">
      <div className="portal-card-title flex-wrap gap-2">
        <span>Analitik Akademik & Pendapatan Laboratorium</span>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1f5c43]">
          <BarChart3 size={15} aria-hidden="true" />
          <span className="mono-num">Kelulusan {data.passRate}% ({data.totalGraded} dinilai)</span>
        </span>
      </div>

      <div className="mt-4 grid gap-6 border-t border-slate-200 pt-4 lg:grid-cols-2">
        {/* Grade Distribution */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Sebaran Nilai Huruf (A–E)
          </h3>
          <div className="mt-3 space-y-2">
            {data.gradeDistribution.map((g) => {
              const pct = Math.round((g.count / maxGrade) * 100);
              return (
                <div key={g.label} className="flex items-center gap-2 text-xs">
                  <span className="mono-num w-6 font-bold text-[#08243a]">{g.label}</span>
                  <div className="h-3.5 flex-1 overflow-hidden rounded bg-slate-100">
                    <div
                      className="h-full rounded bg-[#08243a] transition-all"
                      style={{ width: `${g.count > 0 ? Math.max(6, pct) : 0}%` }}
                    />
                  </div>
                  <span className="mono-num w-8 text-right font-semibold text-slate-600">
                    {g.count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Rumpun & Attendance */}
        <div className="space-y-5">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Peserta per Rumpun Lab
            </h3>
            <div className="mt-3 space-y-2">
              {data.byRumpun.map((r) => {
                const pct = Math.round((r.count / maxRumpun) * 100);
                return (
                  <div key={r.rumpun} className="flex items-center gap-2 text-xs">
                    <span className="mono-num w-14 font-bold text-[#e53b27]">{r.rumpun}</span>
                    <div className="h-3.5 flex-1 overflow-hidden rounded bg-slate-100">
                      <div
                        className="h-full rounded bg-[#e53b27] transition-all"
                        style={{ width: `${r.count > 0 ? Math.max(6, pct) : 0}%` }}
                      />
                    </div>
                    <span className="mono-num w-8 text-right font-semibold text-slate-600">
                      {r.count}
                    </span>
                  </div>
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

          <dl className="grid grid-cols-3 gap-2 border-t border-slate-200 pt-3 text-xs">
            <div>
              <dt className="text-slate-500">Lunas</dt>
              <dd className="mono-num mt-0.5 font-bold text-[#1f5c43]">
                Rp {data.revenue.paid.toLocaleString('id-ID')}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Pending</dt>
              <dd className="mono-num mt-0.5 font-bold text-[#08243a]">
                Rp {data.revenue.pending.toLocaleString('id-ID')}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Refund</dt>
              <dd className="mono-num mt-0.5 font-bold text-amber-700">
                Rp {data.revenue.refunded.toLocaleString('id-ID')}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
