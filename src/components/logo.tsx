import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "grid place-items-center rounded-xl bg-gradient-to-br from-brand-600 via-brand-600 to-brand-800 text-white shadow-sm ring-1 ring-white/10",
        className
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 32" fill="none" className="h-[62%] w-[62%]">
        <path d="M16 4.5 25.5 27.5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M16 4.5 6.5 27.5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M9.5 19.5h13" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M12 19.5c0 4 1.8 6 4 6s4-2 4-6" stroke="#FF6B35" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export function Logo({ compact = false, light = false }: { compact?: boolean; light?: boolean }) {
  return (
    <span className="flex flex-col leading-none">
      <span
        className={cn(
          "font-heading text-[26px] font-extrabold tracking-[-0.045em]",
          light ? "text-white" : "text-[#0f1115] dark:text-white"
        )}
      >
        Akeemarket<span className="text-brand-500">.</span>
      </span>
      {!compact && (
        <span
          className={cn(
            "mt-1 text-[8px] font-semibold uppercase leading-none tracking-[0.16em]",
            light ? "text-white/45" : "text-slate-500 dark:text-slate-400"
          )}
        >
          Achetez malin, vendez librement
        </span>
      )}
    </span>
  );
}
