import Link from "next/link";
import { BookOpen, LifeBuoy, MessageCircle, Package, ShieldCheck, Store } from "lucide-react";
import { Breadcrumbs } from "@/components/ui";

export const metadata = { title: "Centre d'aide" };

const topics = [
  { icon: Package, title: "Commandes & livraison", text: "Suivi, délais, colis perdu. Consultez vos commandes ou contactez le vendeur.", href: "/account/orders" },
  { icon: Store, title: "Vendre sur Akeemarket", text: "Ouvrir une boutique, KYC, commissions, portefeuille et versements.", href: "/become-a-seller" },
  { icon: ShieldCheck, title: "Paiement & sécurité", text: "Moyens de paiement, 3D Secure, litiges et remboursements.", href: "/faq" },
  { icon: MessageCircle, title: "Contacter le support", text: "Ouvrez un ticket ou utilisez la messagerie interne.", href: "/contact" },
];

export default function HelpPage() {
  return (
    <div className="container-page py-8">
      <Breadcrumbs items={[{ label: "Accueil", href: "/" }, { label: "Aide" }]} />
      <div className="rounded-3xl bg-gradient-to-r from-brand-700 to-brand-600 p-8 text-white">
        <span className="pill bg-white/15 text-white"><LifeBuoy className="h-3.5 w-3.5" /> Centre d&apos;aide</span>
        <h1 className="mt-3 font-heading text-3xl font-bold">Comment pouvons-nous aider ?</h1>
        <p className="mt-2 max-w-xl text-sm text-white/75">Réponses rapides, guides et support humain sous 24 h.</p>
        <Link href="/faq" className="btn mt-5 bg-white text-brand-700 hover:bg-brand-50"><BookOpen className="h-4 w-4" /> Consulter la FAQ</Link>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {topics.map((t) => (
          <Link key={t.title} href={t.href} className="card p-5 transition hover:border-brand-300 hover:shadow-card">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300"><t.icon className="h-5 w-5" /></span>
            <p className="mt-3 font-heading text-base font-bold">{t.title}</p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{t.text}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
