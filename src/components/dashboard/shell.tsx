"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type NavItem = { href: string; label: string; icon: ReactNode; exact?: boolean };

export function DashboardShell({
  title,
  subtitle,
  nav,
  user,
  badge,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  nav: NavItem[];
  user: { name: string; email: string; avatar: string | null };
  badge?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const links = (
    <nav className="space-y-0.5">
      {nav.map((item) => {
        const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            className={cn(
              "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition",
              active
                ? "bg-brand-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            )}
            aria-current={active ? "page" : undefined}
          >
            <span className={cn("grid h-4 w-4 place-items-center", active ? "text-white" : "text-slate-400")}>{item.icon}</span>
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="container-page py-6">
      <div className="grid gap-6 lg:grid-cols-[250px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-28 space-y-4">
            <div className="card p-4">
              <div className="flex items-center gap-2.5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-50 text-sm font-bold text-brand-700 dark:bg-brand-500/15 dark:text-brand-200">
                  {user.avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={user.avatar} alt="" className="h-10 w-10 rounded-full object-cover" />
                  ) : (
                    user.name.slice(0, 2).toUpperCase()
                  )}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink dark:text-white">{user.name}</p>
                  <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{user.email}</p>
                </div>
              </div>
              {badge && <span className="mt-2 inline-block rounded-full bg-action-50 px-2 py-0.5 text-[10px] font-bold text-action-600 dark:bg-action-500/15 dark:text-action-300">{badge}</span>}
            </div>
            <div className="card p-2">{links}</div>
            <Link href="/products" className="block rounded-xl border border-dashed border-slate-300 p-3 text-center text-xs font-medium text-slate-500 hover:border-brand-400 hover:text-brand-600 dark:border-slate-700">
              ← Retour à la boutique
            </Link>
          </div>
        </aside>

        <div className="min-w-0">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="font-heading text-xl font-bold sm:text-2xl">{title}</h1>
              {subtitle && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
            </div>
            <div className="flex items-center gap-2">
              {action}
              <button type="button" onClick={() => setOpen((v) => !v)} className="btn-outline !px-3 !py-2 lg:hidden" aria-label="Menu du tableau de bord" aria-expanded={open}>
                {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {open && <div className="card mb-4 p-2 lg:hidden">{links}</div>}
          {children}
        </div>
      </div>
    </div>
  );
}

export function StatCard({ label, value, sub, tone = "brand" }: { label: string; value: string; sub?: string; tone?: "brand" | "action" | "success" | "neutral" }) {
  const tones = {
    brand: "bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200",
    action: "bg-action-50 text-action-600 dark:bg-action-500/15 dark:text-action-300",
    success: "bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-300",
    neutral: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
  };
  return (
    <div className="card p-4">
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-1 font-heading text-2xl font-bold text-ink dark:text-white">{value}</p>
      {sub && <p className={`mt-2 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${tones[tone]}`}>{sub}</p>}
    </div>
  );
}
