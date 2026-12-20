export default function Loading() {
  return (
    <div
      className="portal-subpage flex min-h-[55vh] flex-col gap-5 py-10"
      aria-busy="true"
      aria-label="Memuat halaman SIPRAM"
    >
      <div className="h-8 w-56 animate-pulse rounded-lg bg-slate-200" />
      <div className="h-4 w-96 max-w-full animate-pulse rounded bg-slate-200/80" />
      <div className="mt-2 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        <div className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        <div className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      </div>
      <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
    </div>
  );
}
