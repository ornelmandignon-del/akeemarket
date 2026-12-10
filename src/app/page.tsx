import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight, BadgeCheck, ChevronRight, CreditCard, Headphones, RotateCcw, Send, ShieldCheck, Truck,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { ProductCard } from "@/components/product-card";
import { subscribeNewsletter } from "@/app/actions/shop";

const collections = [
  {
    title: "Mode & Textiles",
    text: "Wax, bogolan et pièces cousues main.",
    href: "/products?category=mode-textiles",
    image: "/img/collection-mode.jpg",
  },
  {
    title: "Tech & Audio",
    text: "Le son, la montre et les accessoires du quotidien.",
    href: "/products?category=electronique",
    image: "/img/collection-tech.jpg",
  },
  {
    title: "Maison & Déco",
    text: "Des objets chaleureux, faits à la main.",
    href: "/products?category=maison-deco",
    image: "/img/collection-maison.jpg",
  },
];

export default async function HomePage({ searchParams }: { searchParams: { newsletter?: string } }) {
  const session = await getSession();

  const [categories, trending] = await Promise.all([
    prisma.category.findMany({ where: { parentId: null }, orderBy: { position: "asc" }, take: 6 }),
    prisma.product.findMany({ where: { status: "ACTIVE" }, include: { vendor: true }, orderBy: { sold: "desc" }, take: 6 }),
  ]);

  const wishlist = session
    ? await prisma.wishlist.findMany({ where: { userId: session.id }, select: { productId: true } })
    : [];
  const wished = new Set(wishlist.map((w) => w.productId));

  return (
    <div className="bg-white dark:bg-slate-950">
      {/* HERO */}
      <section className="relative overflow-hidden bg-[#05080f] text-white">
        <Image
          src="/img/hero.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-[70%_center] lg:object-right"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#05080f] via-[#05080f]/85 to-[#05080f]/10" />
        <div className="container-page relative py-14 sm:py-16 lg:py-20">
          <div className="max-w-[580px]">
            <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-white/55">
              Marketplace multi-vendeurs
            </p>
            <h1 className="mt-4 font-heading text-[34px] font-extrabold leading-[1.04] tracking-[-0.03em] sm:text-5xl lg:text-[58px]">
              Achetez malin,
              <br />
              vendez librement
            </h1>
            <p className="mt-5 max-w-[420px] text-[14px] leading-relaxed text-white/65">
              Mode, tech, maison et artisanat : des créateurs vérifiés, un paiement sécurisé et une livraison suivie partout en Europe.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/products"
                className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-[13px] font-semibold text-[#0b0b0f] transition hover:bg-white/90"
              >
                Découvrir la boutique <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/become-a-seller"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 px-6 py-3 text-[13px] font-semibold text-white transition hover:bg-white/10"
              >
                Vendre sur Akeemarket
              </Link>
            </div>
            <ul className="mt-10 flex flex-wrap gap-x-7 gap-y-4">
              {[
                { icon: Truck, label: "Livraison suivie" },
                { icon: ShieldCheck, label: "Paiement sécurisé" },
                { icon: BadgeCheck, label: "Vendeurs vérifiés" },
              ].map((f) => (
                <li key={f.label} className="flex items-center gap-2.5">
                  <span className="grid h-9 w-9 place-items-center rounded-full border border-white/20">
                    <f.icon className="h-4 w-4 text-white/80" strokeWidth={1.6} />
                  </span>
                  <span className="text-[12px] font-medium text-white/75">{f.label}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-1.5" aria-hidden>
          <span className="h-1.5 w-6 rounded-full bg-white" />
          <span className="h-1.5 w-1.5 rounded-full bg-white/35" />
          <span className="h-1.5 w-1.5 rounded-full bg-white/35" />
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="container-page pt-12">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="font-heading text-[22px] font-bold tracking-tight text-ink dark:text-white">Explorer par catégorie</h2>
          <Link href="/categories" className="shrink-0 text-[13px] font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-300">
            Tout voir →
          </Link>
        </div>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/products?category=${c.slug}`}
              className="group rounded-xl border border-slate-200/90 bg-white p-2 transition hover:border-slate-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="relative aspect-square overflow-hidden rounded-lg bg-[#f3f4f6]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.image ?? ""} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
              </div>
              <p className="mt-2.5 flex items-center justify-center gap-1 px-0.5 text-center text-[11.5px] font-semibold leading-tight text-ink dark:text-white">
                <span className="line-clamp-1">{c.name}</span>
                <ChevronRight className="h-3 w-3 shrink-0 text-slate-400" />
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* COLLECTIONS */}
      <section className="container-page pt-12">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="font-heading text-[22px] font-bold tracking-tight text-ink dark:text-white">Collections à la une</h2>
          <Link href="/categories" className="shrink-0 text-[13px] font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-300">
            Tout voir →
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((c) => (
            <Link key={c.title} href={c.href} className="group relative block h-[240px] overflow-hidden rounded-xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.image} alt={c.title} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/5" />
              <div className="absolute inset-x-0 bottom-0 p-5">
                <h3 className="font-heading text-[18px] font-bold leading-tight text-white">{c.title}</h3>
                <p className="mt-1 text-[12px] text-white/65">{c.text}</p>
                <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-white/40 px-4 py-1.5 text-[11.5px] font-semibold text-white transition group-hover:bg-white group-hover:text-ink">
                  Explorer <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* PROMOS */}
      <section className="container-page grid gap-3 pt-12 lg:grid-cols-[1.6fr_1fr]">
        <div className="relative grid overflow-hidden rounded-xl bg-[#eff1f4] sm:grid-cols-[1.1fr_.9fr] dark:bg-slate-900">
          <div className="relative z-10 p-6 sm:p-8">
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-500 dark:text-slate-400">Offre limitée</p>
            <h2 className="mt-3 font-heading text-[26px] font-extrabold leading-[1.15] tracking-tight text-ink sm:text-[32px] dark:text-white">
              Jusqu&apos;à <span className="text-action-500">-40 %</span>
              <br />
              sur nos sélections
            </h2>
            <p className="mt-2 text-[12.5px] text-slate-500 dark:text-slate-400">Code FLASH15 dès 50 € d&apos;achat, 5 jours seulement.</p>
            <Link href="/products?promo=1" className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#121418] px-4 py-2.5 text-[12px] font-semibold text-white transition hover:bg-brand-600">
              Voir les offres <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="relative min-h-[190px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/product-ecouteurs.webp" alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#eff1f4] to-transparent dark:from-slate-900" />
          </div>
        </div>

        <Link href="/products?category=electronique" className="group relative block min-h-[220px] overflow-hidden rounded-xl bg-brand-800">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/collection-tech.jpg" alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-50 transition duration-700 group-hover:scale-105" />
          <div className="absolute inset-0 bg-gradient-to-r from-brand-800 via-brand-800/85 to-transparent" />
          <div className="relative max-w-[230px] p-6 sm:p-8">
            <h2 className="font-heading text-[22px] font-extrabold leading-tight text-white">Passez au niveau supérieur</h2>
            <p className="mt-2 text-[12px] text-white/70">Audio, montres connectées et accessoires certifiés.</p>
            <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[11.5px] font-semibold text-brand-800">
              Voir la tech <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </Link>
      </section>

      {/* TRENDING */}
      <section className="container-page pt-12">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="font-heading text-[22px] font-bold tracking-tight text-ink dark:text-white">Les plus vendus</h2>
            <p className="mt-1 text-[13px] text-slate-500 dark:text-slate-400">Les pièces que la communauté choisit cette semaine.</p>
          </div>
          <Link href="/products?sort=popular" className="shrink-0 text-[13px] font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-300">
            Tout voir →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {trending.map((p) => (
            <ProductCard key={p.id} product={p} back="/" wishlisted={wished.has(p.id)} />
          ))}
        </div>
      </section>

      {/* TRUST */}
      <section className="container-page pt-10">
        <div className="grid gap-6 rounded-xl border border-slate-200/90 bg-white px-6 py-6 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800 dark:bg-slate-900">
          {[
            { icon: Truck, title: "Livraison offerte", sub: "Dès 80 € d'achat" },
            { icon: RotateCcw, title: "Retours 30 jours", sub: "Sans justification" },
            { icon: Headphones, title: "Support 7j/7", sub: "Une équipe qui répond" },
            { icon: CreditCard, title: "Paiement sécurisé", sub: "Stripe · PayPal · COD" },
          ].map((f) => (
            <div key={f.title} className="flex items-center gap-3">
              <f.icon className="h-6 w-6 shrink-0 text-brand-600 dark:text-brand-300" strokeWidth={1.6} />
              <div>
                <p className="text-[13px] font-semibold text-ink dark:text-white">{f.title}</p>
                <p className="text-[11.5px] text-slate-500 dark:text-slate-400">{f.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* NEWSLETTER */}
      <section id="newsletter" className="container-page pt-10">
        <div className="grid items-center gap-5 rounded-xl bg-[#f4f5f7] px-6 py-7 sm:grid-cols-[auto_1fr_auto] sm:px-8 dark:bg-slate-900">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-white text-brand-600 dark:bg-slate-800 dark:text-brand-300">
            <Send className="h-5 w-5" strokeWidth={1.7} />
          </span>
          <div>
            <p className="font-heading text-[15px] font-bold text-ink dark:text-white">Rejoignez la communauté Akeemarket</p>
            <p className="mt-0.5 text-[12.5px] text-slate-500 dark:text-slate-400">Nouvelles boutiques, promos et conseils, une fois par semaine.</p>
            {searchParams.newsletter && (
              <p className={`mt-1.5 text-[12px] font-medium ${searchParams.newsletter === "ok" ? "text-emerald-600" : "text-red-600"}`}>
                {searchParams.newsletter === "ok" ? "Inscription confirmée. Merci !" : "Adresse email invalide."}
              </p>
            )}
          </div>
          <form action={subscribeNewsletter} className="flex w-full gap-2 sm:w-[330px]">
            <input
              required
              type="email"
              name="email"
              placeholder="Votre adresse email"
              aria-label="Email newsletter"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-[12.5px] text-ink outline-none placeholder:text-slate-400 focus:border-brand-400 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <button type="submit" className="h-10 shrink-0 rounded-lg bg-brand-600 px-4 text-[12px] font-semibold text-white transition hover:bg-brand-700">
              S&apos;abonner
            </button>
          </form>
        </div>
      </section>

    </div>
  );
}
