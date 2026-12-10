"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <p className="font-heading text-7xl font-extrabold text-action-500">500</p>
      <h1 className="mt-3 font-heading text-2xl font-bold">Une erreur est survenue</h1>
      <p className="mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">Réessayez. Si le problème persiste, contactez le support.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button onClick={reset} className="btn-dark">Réessayer</button>
        <Link href="/" className="btn-outline">Accueil</Link>
      </div>
    </div>
  );
}
