import Link from "next/link";
import { ArrowRight, BadgeCheck, BarChart3, CreditCard, Package, ShieldCheck, Store, Wallet } from "lucide-react";

export const metadata = { title: "Devenir vendeur" };

const steps = [
  { n: 1, title: "Créez votre compte vendeur", text: "Email, mot de passe, nom de boutique. Moins de 2 minutes." },
  { n: 2, title: "Complétez votre KYC", text: "Identité, entreprise, IBAN. Validation par notre équipe sous 24 à 48 h." },
  { n: 3, title: "Publiez vos produits", text: "Fiches complètes, variantes, stocks et promotions. Import CSV disponible." },
  { n: 4, title: "Vendez et encaissez", text: "Commandes notifiées, expédition suivie, portefeuille crédité automatiquement." },
];

export default function BecomeSellerPage() {
  return (
    <div>
      <section className="hero-gradient text-white">
        <div className="container-page grid gap-10 py-16 lg:grid-cols-2 lg:items-center">
          <div>
            <span className="pill bg-white/15 text-white"><Store className="h-3.5 w-3.5" /> Espace vendeur</span>
            <h1 className="mt-4 font-heading text-4xl font-extrabold leading-tight">Ouvrez votre boutique sur Akeemarket.</h1>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/80">
              0 € d&apos;abonnement. 10 % de commission par vente. Un tableau de bord complet pour gérer produits, stocks, commandes et finances.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/register?vendeur=1" className="btn bg-action-400 px-6 py-3 text-white hover:bg-action-500">Créer ma boutique <ArrowRight className="h-4 w-4" /></Link>
              <Link href="/login" className="btn border border-white/25 bg-white/10 px-6 py-3 text-white hover:bg-white/20">J&apos;ai déjà un compte</Link>
            </div>
            <p className="mt-4 text-xs text-white/60">Déjà vendeur de démonstration ? vendeur@akeemarket.com / Vendeur123!</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: BarChart3, t: "Statistiques", d: "Ventes, conversion, panier moyen" },
              { icon: Package, t: "Catalogue", d: "CRUD produits, variantes, CSV" },
              { icon: Wallet, t: "Portefeuille", d: "Solde, retraits, historique" },
              { icon: ShieldCheck, t: "Confiance", d: "Badge vendeur vérifié" },
            ].map((c) => (
              <div key={c.t} className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                <c.icon className="h-5 w-5 text-success-300" />
                <p className="mt-2 text-sm font-semibold">{c.t}</p>
                <p className="text-[11px] text-white/60">{c.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-14">
        <h2 className="text-center font-heading text-2xl font-bold">Comment ça marche</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-4">
          {steps.map((s) => (
            <div key={s.n} className="relative rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-600 font-bold text-white">{s.n}</span>
              <p className="mt-3 font-heading text-sm font-bold">{s.title}</p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="tarifs" className="container-page pb-14">
        <h2 className="font-heading text-2xl font-bold">Tarifs simples et transparents</h2>
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <p className="font-heading text-lg font-bold">Gratuit</p>
            <p className="mt-1 text-3xl font-extrabold text-brand-700 dark:text-white">0 €<span className="text-sm font-medium text-slate-500">/mois</span></p>
            <ul className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              {["Jusqu'à 50 produits", "Commission 10 %", "Portefeuille et retraits", "Support email"].map((x) => (
                <li key={x} className="flex items-center gap-2"><BadgeCheck className="h-4 w-4 text-success-500" /> {x}</li>
              ))}
            </ul>
            <Link href="/register?vendeur=1" className="btn-outline mt-5 w-full">Commencer gratuitement</Link>
          </div>
          <div className="relative rounded-2xl border-2 border-brand-600 bg-brand-50/40 p-6 dark:bg-brand-500/5">
            <span className="absolute right-4 top-4 rounded-full bg-action-400 px-2.5 py-0.5 text-[11px] font-bold text-white">Populaire</span>
            <p className="font-heading text-lg font-bold">Premium</p>
            <p className="mt-1 text-3xl font-extrabold text-brand-700 dark:text-white">19 €<span className="text-sm font-medium text-slate-500">/mois</span></p>
            <ul className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              {["Produits illimités", "Commission réduite à 7 %", "Mise en avant boutique", "Export comptable + API", "Support prioritaire"].map((x) => (
                <li key={x} className="flex items-center gap-2"><BadgeCheck className="h-4 w-4 text-success-500" /> {x}</li>
              ))}
            </ul>
            <Link href="/register?vendeur=1" className="btn-primary mt-5 w-full">Passer en Premium</Link>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1.5"><CreditCard className="h-4 w-4" /> Aucune carte requise pour s&apos;inscrire</span>
          <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4" /> KYC sécurisé</span>
          <span className="flex items-center gap-1.5"><Wallet className="h-4 w-4" /> Versements sous 7 jours</span>
        </div>
      </section>
    </div>
  );
}
