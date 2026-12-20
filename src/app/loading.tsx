// Shown instantly while a server page loads during client navigation.
export default function Loading() {
  return (
    <div className="container-page py-10" role="status" aria-live="polite" aria-label="Chargement">
      <div className="h-1 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div className="loading-bar h-full w-1/3 rounded-full bg-brand-600" />
      </div>
      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="animate-pulse">
            <div className="aspect-square rounded-xl bg-slate-100 dark:bg-slate-800" />
            <div className="mt-3 h-3 w-4/5 rounded bg-slate-100 dark:bg-slate-800" />
            <div className="mt-2 h-3 w-2/5 rounded bg-slate-100 dark:bg-slate-800" />
          </div>
        ))}
      </div>
    </div>
  );
}
