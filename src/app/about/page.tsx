import Link from "next/link";
import { Globe2, HeartHandshake, Sparkles, Truck } from "lucide-react";
import { Breadcrumbs } from "@/components/ui";

export const metadata = { title: "À propos" };

export default function AboutPage() {
  return (
    <div className="container-page py-8">
      <Breadcrumbs items={[{ label: "Accueil", href: "/" }, { label: "À propos" }]} />
      <div className="hero-gradient rounded-3xl p-8 text-white sm:p-12">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-action-300">Notre mission</p>
        <h1 className="mt-3 max-w-2xl font-heading text-3xl font-bold leading-tight sm:text-4xl">
          Donner à chaque créateur une vitrine, à chaque acheteur une raison de faire confiance.
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/80">
          Akeemarket est née d&apos;un constat simple : les artisans et commerçants africains ont des produits exceptionnels, mais peu d&apos;outils pour vendre en ligne en toute sécurité. Nous avons construit une marketplace complète : boutiques vérifiées, paiements sécurisés, logistique suivie et support en français, anglais et italien.
        </p>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: Sparkles, k: "200+", t: "boutiques accompagnées" },
          { icon: Globe2, k: "12", t: "pays desservis" },
          { icon: Truck, k: "98 %", t: "colis livrés à temps" },
          { icon: HeartHandshake, k: "10 %", t: "commission, sans abonnement" },
        ].map((s) => (
          <div key={s.t} className="card p-5">
            <s.icon className="h-5 w-5 text-action-500" />
            <p className="mt-3 font-heading text-2xl font-bold">{s.k}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{s.t}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        {[
          { t: "Confiance", d: "Chaque vendeur passe un contrôle KYC. Les avis ne sont publiés qu'après un achat vérifié." },
          { t: "Craft", d: "Nous mettons en avant le fait main, les matières naturelles et les savoir-faire locaux." },
          { t: "Simplicité", d: "Une inscription, trois espaces, un support qui répond en français, anglais et italien." },
        ].map((v) => (
          <div key={v.t} className="rounded-2xl border border-slate-200 p-6 dark:border-slate-800">
            <h2 className="font-heading text-lg font-bold text-brand-700 dark:text-brand-200">{v.t}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{v.d}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <p className="font-heading text-xl font-bold">Rejoignez l&apos;aventure Akeemarket</p>
          <p className="text-sm text-slate-500 dark:text-slate-400">Achetez, vendez, créez : la marketplace est à vous.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/products" className="btn-outline">Explorer</Link>
          <Link href="/become-a-seller" className="btn-primary">Devenir vendeur</Link>
        </div>
      </div>
    </div>
  );
}
