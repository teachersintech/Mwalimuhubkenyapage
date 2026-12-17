export function SkeletonCard({ heightClass = 'h-72' }: { heightClass?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-xl bg-slate-200/70 border border-slate-200 animate-pulse ${heightClass}`}
    />
  );
}

export function SkeletonLine({ widthClass = 'w-full' }: { widthClass?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`h-4 rounded bg-slate-200/80 animate-pulse ${widthClass}`}
    />
  );
}
