'use client';

export function SkeletonLine({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-md bg-slate-200/80 ${className}`}
    />
  );
}

export function CardListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Memuat data">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-xl border border-slate-200 bg-white p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <SkeletonLine className="h-4 w-20" />
            <SkeletonLine className="h-4 w-16" />
          </div>
          <SkeletonLine className="mt-4 h-5 w-4/5" />
          <SkeletonLine className="mt-2 h-3.5 w-full" />
          <SkeletonLine className="mt-1.5 h-3.5 w-3/4" />
          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
            <SkeletonLine className="h-4 w-24" />
            <SkeletonLine className="h-9 w-24 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5" aria-busy="true" aria-label="Memuat tabel">
      <SkeletonLine className="h-8 w-full rounded-lg" />
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="grid grid-cols-4 gap-3 pt-1">
          <SkeletonLine className="h-4 w-full" />
          <SkeletonLine className="h-4 w-5/6" />
          <SkeletonLine className="h-4 w-2/3" />
          <SkeletonLine className="h-4 w-1/2" />
        </div>
      ))}
    </div>
  );
}
