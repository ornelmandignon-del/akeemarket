import Link from "next/link";
import { Logo } from "./logo";
import { Facebook, Instagram, Linkedin, Twitter, ArrowUpRight, Smartphone, Play } from "lucide-react";
import { t, type Locale } from "@/lib/i18n";
import { prisma } from "@/lib/prisma";
import { PwaInstall } from "@/components/pwa-install";

export async function Footer({ locale }: { locale: string }) {
  const L = locale as Locale;
  const tr = (key: Parameters<typeof t>[1]) => t(L, key);

  // Les liens boutique suivent les catégories réellement en base.
  const categories = await prisma.category.findMany({
    where: { parentId: null },
    orderBy: { position: "asc" },
    select: { name: true, slug: true },
    take: 5,
  });
  const shopLinks = categories.map((c) => ({ label: c.name, href: `/products?category=${c.slug}` }));

  const companyLinks = [
    { label: tr("footer.about"), href: "/about" },
    { label: tr("nav.becomeSeller"), href: "/become-a-seller" },
    { label: tr("nav.blog"), href: "/blog" },
    { label: "Contact", href: "/contact" },
  ];

  const helpLinks = [
    { label: tr("nav.help"), href: "/help" },
    { label: "Suivi de commande", href: "/account/orders" },
    { label: "Retours & remboursements", href: "/faq" },
  ];

  return (
    <footer className="mt-20 bg-[#0b0b0f] text-slate-400">
      <div className="container-page grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-[1.5fr_repeat(4,1fr)]">
        <div>
          <Logo light />
          <p className="mt-5 max-w-[260px] text-[13px] leading-relaxed text-slate-500">
            {tr("footer.tagline")}
          </p>
          <div className="mt-5 flex gap-2">
            {[Instagram, Facebook, Twitter, Linkedin].map((Icon, i) => (
              <a
                key={i}
                href="#"
                aria-label={tr("footer.socialAria")}
                className="grid h-9 w-9 place-items-center rounded-full border border-white/10 text-slate-400 transition hover:border-white/30 hover:text-white"
              >
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>
        </div>

        <div>
          <h3 className="mb-4 text-[13px] font-semibold text-white">{tr("footer.shopHeading")}</h3>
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
          <h3 className="mb-4 text-[13px] font-semibold text-white">{tr("footer.companyHeading")}</h3>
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
          <h3 className="mb-4 text-[13px] font-semibold text-white">{tr("footer.helpHeading")}</h3>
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
          <h3 className="mb-4 text-[13px] font-semibold text-white">{tr("footer.appHeading")}</h3>
          <p className="text-[13px] leading-relaxed text-slate-500">{tr("footer.appDesc")}</p>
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
                  <span className="block text-[9px] uppercase tracking-wide text-slate-400">{tr("footer.downloadOn")}</span>
                  <span className="block font-semibold">{store}</span>
                </span>
              </a>
            ))}
          </div>
          <PwaInstall variant="site" tone="dark" className="mt-3" />
          <Link href="/become-a-seller" className="mt-4 inline-flex items-center gap-1 text-[12px] font-semibold text-white hover:text-brand-300">
            {tr("footer.sellOn")} <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-page flex flex-col items-center justify-between gap-3 py-5 text-[11.5px] text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} Akeemarket. {tr("footer.rights")}</p>
          <div className="flex items-center gap-5">
            <Link href="/legal/confidentialite" className="hover:text-white">{tr("footer.confidentiality")}</Link>
            <Link href="/legal/cgu" className="hover:text-white">{tr("footer.terms")}</Link>
            <Link href="/legal/mentions" className="hover:text-white">{tr("footer.legalMentions")}</Link>
            <Link href="/sitemap.xml" className="hover:text-white">{tr("footer.sitemap")}</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
