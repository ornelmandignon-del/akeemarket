"use client";

import { useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LOCALES } from "@/lib/i18n-shared";
import { setLocaleAction } from "@/app/actions/shop";
import { cn } from "@/lib/utils";

export function LocaleSwitcher({ locale, compact = false }: { locale: string; compact?: boolean }) {
  const [pending, start] = useTransition();
  const pathname = usePathname();
  const router = useRouter();

  return (
    <div className={cn("flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800", pending && "opacity-60")} role="group" aria-label="Langue">
      {LOCALES.map((l) => (
        <button
          key={l.code}
          type="button"
          onClick={() => start(async () => { await setLocaleAction(l.code, pathname); router.refresh(); })}
          className={cn(
            "rounded-md px-2 py-1 text-[11px] font-semibold uppercase tracking-wide transition",
            locale === l.code ? "bg-white text-brand-700 shadow-sm dark:bg-slate-950 dark:text-brand-200" : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
          )}
          aria-pressed={locale === l.code}
          title={l.label}
        >
          {compact ? l.flag : l.label}
        </button>
      ))}
    </div>
  );
}
