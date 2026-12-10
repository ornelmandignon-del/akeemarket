import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <p className="font-heading text-7xl font-extrabold text-brand-600 dark:text-brand-300">404</p>
      <h1 className="mt-3 font-heading text-2xl font-bold">Cette page est introuvable</h1>
      <p className="mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
        Le lien est peut-être expiré, ou le produit n&apos;est plus disponible. Retrouvez des milliers d&apos;articles dans le catalogue.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn-dark">Retour à l&apos;accueil</Link>
        <Link href="/products" className="btn-outline">Voir le catalogue</Link>
      </div>
    </div>
  );
}
