import Link from "next/link";
import { cn, STATUS_STYLES, STATUS_LABELS, ORDER_STATUS_LABELS } from "@/lib/utils";
import type { ReactNode } from "react";

export function Badge({ children, tone = "brand", className }: { children: ReactNode; tone?: "brand" | "action" | "success" | "neutral"; className?: string }) {
  const tones = {
    brand: "bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200",
    action: "bg-action-50 text-action-600 dark:bg-action-500/15 dark:text-action-300",
    success: "bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-300",
    neutral: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  };
  return <span className={cn("pill", tones[tone], className)}>{children}</span>;
}

export function StatusPill({ status, order = false }: { status: string; order?: boolean }) {
  const label = (order ? ORDER_STATUS_LABELS : STATUS_LABELS)[status] ?? status;
  return <span className={cn("pill", STATUS_STYLES[status] ?? STATUS_STYLES.DRAFT)}>{label}</span>;
}

export function StarRating({ value, size = 14, showValue = false, count }: { value: number; size?: number; showValue?: boolean; count?: number }) {
  const stars = [1, 2, 3, 4, 5];
  return (
    <span className="inline-flex items-center gap-1" role="img" aria-label={`${value.toFixed(1)} / 5`}>
      <span className="flex">
        {stars.map((s) => (
          <svg key={s} width={size} height={size} viewBox="0 0 20 20" className={s <= Math.round(value) ? "text-amber-400" : "text-slate-300 dark:text-slate-600"} fill="currentColor" aria-hidden="true">
            <path d="M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9 4.8 17.6l1-5.8L1.6 7.7l5.8-.8L10 1.6z" />
          </svg>
        ))}
      </span>
      {showValue && <span className="text-xs font-medium text-slate-600 dark:text-slate-400">{value.toFixed(1)}</span>}
      {typeof count === "number" && <span className="text-xs text-slate-500 dark:text-slate-400">({count})</span>}
    </span>
  );
}

export function SectionHeader({ title, subtitle, href, linkLabel = "Tout voir" }: { title: string; subtitle?: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        <h2 className="font-heading text-xl font-bold text-ink dark:text-white sm:text-2xl">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{subtitle}</p>}
      </div>
      {href && (
        <Link href={href} className="shrink-0 text-sm font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-300">
          {linkLabel} →
        </Link>
      )}
    </div>
  );
}

export function EmptyState({ icon, title, description, action }: { icon?: ReactNode; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/60 px-6 py-14 text-center dark:border-slate-700 dark:bg-slate-900/40">
      {icon && <div className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">{icon}</div>}
      <p className="font-heading text-base font-semibold text-ink dark:text-white">{title}</p>
      {description && <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Pagination({ page, pages, hrefFor }: { page: number; pages: number; hrefFor: (p: number) => string }) {
  if (pages <= 1) return null;
  const list = Array.from({ length: pages }, (_, i) => i + 1).filter((p) => p === 1 || p === pages || Math.abs(p - page) <= 1);
  return (
    <nav className="mt-8 flex items-center justify-center gap-1.5" aria-label="Pagination">
      {page > 1 && (
        <Link href={hrefFor(page - 1)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800" aria-label="Page précédente">
          ←
        </Link>
      )}
      {list.map((p, i, arr) => (
        <span key={p} className="flex items-center gap-1.5">
          {i > 0 && arr[i - 1] !== p - 1 && <span className="px-1 text-slate-400">…</span>}
          <Link
            href={hrefFor(p)}
            aria-current={p === page ? "page" : undefined}
            className={cn(
              "min-w-9 rounded-lg border px-3 py-2 text-center text-sm",
              p === page
                ? "border-brand-600 bg-brand-600 font-semibold text-white"
                : "border-slate-300 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            )}
          >
            {p}
          </Link>
        </span>
      ))}
      {page < pages && (
        <Link href={hrefFor(page + 1)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800" aria-label="Page suivante">
          →
        </Link>
      )}
    </nav>
  );
}

export function Alert({ tone = "error", children }: { tone?: "error" | "success" | "info"; children: ReactNode }) {
  const tones = {
    error: "border-red-200 bg-red-50 text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300",
    success: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
    info: "border-brand-200 bg-brand-50 text-brand-700 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-200",
  };
  return <div className={cn("rounded-xl border px-4 py-3 text-sm", tones[tone])}>{children}</div>;
}

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Fil d'ariane" className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
      {items.map((it, i) => (
        <span key={i} className="flex items-center gap-1.5">
          {i > 0 && <span className="text-slate-300 dark:text-slate-600">/</span>}
          {it.href ? (
            <Link href={it.href} className="hover:text-brand-600 dark:hover:text-brand-300">
              {it.label}
            </Link>
          ) : (
            <span className="text-slate-700 dark:text-slate-200">{it.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
