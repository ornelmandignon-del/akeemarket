import Link from "next/link";
import { faqItems } from "@/lib/content";
import { Breadcrumbs } from "@/components/ui";

export const metadata = { title: "FAQ" };

export default function FaqPage() {
  return (
    <div className="container-page py-8">
      <Breadcrumbs items={[{ label: "Accueil", href: "/" }, { label: "FAQ" }]} />
      <div className="mx-auto max-w-3xl">
        <h1 className="font-heading text-3xl font-bold">Questions fréquentes</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Tout ce qu&apos;il faut savoir sur les commandes, la livraison et la vente.</p>

        <div className="mt-6 space-y-2.5">
          {faqItems.map((f) => (
            <details key={f.q} className="group rounded-xl border border-slate-200 bg-white p-4 open:shadow-card dark:border-slate-800 dark:bg-slate-900">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold">
                {f.q}
                <span className="text-brand-600 transition group-open:rotate-45 dark:text-brand-300">+</span>
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{f.a}</p>
            </details>
          ))}
        </div>

        <div className="mt-8 rounded-2xl bg-brand-50 p-5 text-sm dark:bg-brand-500/10">
          <p className="font-semibold text-brand-800 dark:text-brand-200">Vous ne trouvez pas votre réponse ?</p>
          <p className="mt-1 text-brand-700/80 dark:text-brand-200/70">Notre équipe répond sous 24 h ouvrées.</p>
          <Link href="/contact" className="btn-dark mt-3">Contacter le support</Link>
        </div>
      </div>
    </div>
  );
}
