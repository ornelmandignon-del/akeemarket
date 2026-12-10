import Link from "next/link";
import { Logo } from "./logo";
import { Facebook, Instagram, Linkedin, Twitter, ArrowUpRight, Smartphone, Play } from "lucide-react";

const shopLinks = [
  { label: "Mode & Textiles", href: "/products?category=mode-textiles" },
  { label: "Électronique", href: "/products?category=electronique" },
  { label: "Maison & Déco", href: "/products?category=maison-deco" },
  { label: "Beauté & Soins", href: "/products?category=beaute-soins" },
  { label: "Artisanat", href: "/products?category=artisanat" },
];

const companyLinks = [
  { label: "À propos", href: "/about" },
  { label: "Devenir vendeur", href: "/become-a-seller" },
  { label: "Blog", href: "/blog" },
  { label: "Contact", href: "/contact" },
];

const helpLinks = [
  { label: "Centre d'aide", href: "/help" },
  { label: "Suivi de commande", href: "/account/orders" },
  { label: "Retours & remboursements", href: "/faq" },
];

export function Footer({ locale }: { locale: string }) {
  return (
    <footer className="mt-20 bg-[#0b0b0f] text-slate-400">
      <div className="container-page grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-[1.5fr_repeat(4,1fr)]">
        <div>
          <Logo light />
          <p className="mt-5 max-w-[260px] text-[13px] leading-relaxed text-slate-500">
            La marketplace multi-vendeurs qui connecte les créateurs et commerçants d&apos;Afrique et du monde à leurs clients.
          </p>
          <div className="mt-5 flex gap-2">
            {[Instagram, Facebook, Twitter, Linkedin].map((Icon, i) => (
              <a
                key={i}
                href="#"
                aria-label="Réseau social"
                className="grid h-9 w-9 place-items-center rounded-full border border-white/10 text-slate-400 transition hover:border-white/30 hover:text-white"
              >
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>
        </div>

        <div>
          <h3 className="mb-4 text-[13px] font-semibold text-white">Boutique</h3>
          <ul className="space-y-2.5 text-[13px]">
            {shopLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="transition hover:text-white">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-4 text-[13px] font-semibold text-white">Entreprise</h3>
          <ul className="space-y-2.5 text-[13px]">
            {companyLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="transition hover:text-white">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-4 text-[13px] font-semibold text-white">Aide</h3>
          <ul className="space-y-2.5 text-[13px]">
            {helpLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="transition hover:text-white">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-4 text-[13px] font-semibold text-white">L&apos;application</h3>
          <p className="text-[13px] leading-relaxed text-slate-500">Suivez vos commandes et vos boutiques favorites, où que vous soyez.</p>
          <div className="mt-4 space-y-2">
            {["App Store", "Google Play"].map((store) => (
              <a
                key={store}
                href="#"
                className="flex w-full max-w-[170px] items-center gap-2.5 rounded-lg border border-white/15 px-3 py-2 text-[11px] text-white transition hover:bg-white/5"
              >
                <span className="grid h-6 w-6 place-items-center rounded-md bg-white/10">
                  {store === "App Store" ? <Smartphone className="h-3.5 w-3.5" /> : <Play className="h-3 w-3 fill-current" />}
                </span>
                <span>
                  <span className="block text-[9px] uppercase tracking-wide text-slate-400">Télécharger sur</span>
                  <span className="block font-semibold">{store}</span>
                </span>
              </a>
            ))}
          </div>
          <Link href="/become-a-seller" className="mt-4 inline-flex items-center gap-1 text-[12px] font-semibold text-white hover:text-brand-300">
            Vendre sur Akeemarket <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-page flex flex-col items-center justify-between gap-3 py-5 text-[11.5px] text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} Akeemarket. Tous droits réservés.</p>
          <div className="flex items-center gap-5">
            <Link href="/legal/confidentialite" className="hover:text-white">Confidentialité</Link>
            <Link href="/legal/cgu" className="hover:text-white">CGU</Link>
            <Link href="/legal/mentions" className="hover:text-white">Mentions légales</Link>
            <Link href="/sitemap.xml" className="hover:text-white">Plan du site</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
