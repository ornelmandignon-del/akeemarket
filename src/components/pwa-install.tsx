"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { cn } from "@/lib/utils";

type InstallPrompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

/**
 * Bouton d'installation PWA. Le navigateur fournit l'invite native.
 * Si l'invite n'est pas disponible (déjà installée, navigateur sans support),
 * le bouton affiche la marche à suivre.
 */
export function PwaInstall({
  variant = "site",
  tone = "light",
  className,
}: {
  variant?: "site" | "admin";
  tone?: "light" | "dark";
  className?: string;
}) {
  const [promptEvent, setPromptEvent] = useState<InstallPrompt | null>(null);
  const [installed, setInstalled] = useState(false);
  const [note, setNote] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone) {
      setInstalled(true);
      return;
    }
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as InstallPrompt);
    };
    const onInstalled = () => {
      setInstalled(true);
      setPromptEvent(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) {
    return <span className={cn("pill bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300", className)}>Application installée</span>;
  }

  const label = variant === "admin" ? "Installer l'app admin" : "Installer l'application";

  return (
    <div className={cn("flex flex-col items-start gap-1", className)}>
      <button
        type="button"
        onClick={async () => {
          if (!promptEvent) {
            setNote((value) => !value);
            return;
          }
          await promptEvent.prompt();
          const choice = await promptEvent.userChoice;
          if (choice.outcome === "accepted") setInstalled(true);
          setPromptEvent(null);
        }}
        className={
          tone === "dark"
            ? "inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/10"
            : "btn-outline !px-3 !py-2 !text-xs"
        }
      >
        <Download className="h-3.5 w-3.5" /> {label}
      </button>
      {note && !promptEvent && (
        <p className={`max-w-[260px] text-[11px] leading-snug ${tone === "dark" ? "text-slate-400" : "text-slate-500 dark:text-slate-400"}`}>
          Ouvrez le menu du navigateur, puis « Installer l&apos;application » ou « Ajouter à l&apos;écran d&apos;accueil ».
        </p>
      )}
    </div>
  );
}
