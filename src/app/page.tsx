import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight, ChevronRight, CreditCard, Headphones, RotateCcw, Send, Truck,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { ProductCard } from "@/components/product-card";
import { subscribeNewsletter } from "@/app/actions/shop";

const FALLBACK_COLLECTION_IMAGE = "/img/collection-mode.jpg";

// Photos réelles pour « Explorer par catégorie » : plus d'illustrations vectorielles.
const CATEGORY_TILE_PHOTO: Record<string, string> = {
  electromenagers: "/img/categories/photos/electromenagers.jpg",
  "training-fitness": "/img/categories/photos/training-fitness.jpg",
  electronique: "/img/categories/photos/electronique.jpg",
  gadgets: "/img/categories/photos/gadgets.jpg",
  divers: "/img/categories/photos/divers.jpg",
};

export default async function HomePage(props: { searchParams: Promise<{ newsletter?: string }> }) {
  const searchParams = await props.searchParams;
  const session = await getSession();
  const { tr } = await getT();

  const [categories, popular] = await Promise.all([
    prisma.category.findMany({ where: { parentId: null }, orderBy: { position: "asc" }, take: 6 }),
    // Tri stable : ventes, puis note, puis nom. Sans ça l'ordre dépend de l'insertion en base.
    prisma.product.findMany({
      where: { status: "ACTIVE" },
      include: { vendor: true, category: { select: { id: true, parentId: true } } },
      orderBy: [{ sold: "desc" }, { rating: "desc" }, { name: "asc" }],
      take: 60,
    }),
  ]);

  // « Les plus vendus » : 6 produits, 2 par catégorie racine au maximum.
  // Évite une bande remplie par une seule catégorie, qui répète les sections du dessous.
  const perRoot = new Map<string, number>();
  const trending = popular.filter((product) => {
    const rootId = product.category.parentId ?? product.category.id;
    const used = perRoot.get(rootId) ?? 0;
    if (used >= 2) return false;
    perRoot.set(rootId, used + 1);
    return true;
  }).slice(0, 6);
  const trendingIds = trending.map((p) => p.id);

  // Une sélection par catégorie racine, sans les produits déjà montrés dans « Les plus vendus ».
  const categorySections = (
    await Promise.all(
      categories.slice(0, 4).map(async (category) => ({
        category,
        products: await prisma.product.findMany({
          where: { status: "ACTIVE", id: { notIn: trendingIds }, category: { OR: [{ id: category.id }, { parentId: category.id }] } },
          include: { vendor: true },
          orderBy: [{ sold: "desc" }, { name: "asc" }],
          take: 4,
        }),
      })),
    )
  ).filter((section) => section.products.length > 0);

  // Toutes les racines, Divers compris : 5 cartes au plus.
  const collections = categories.slice(0, 5).map((c) => ({
    title: c.name,
    text: c.description ?? `Notre sélection ${c.name.toLowerCase()}.`,
    href: `/products?category=${c.slug}`,
    image: CATEGORY_TILE_PHOTO[c.slug] ?? c.image ?? FALLBACK_COLLECTION_IMAGE,
  }));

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
              {tr("hero.title")}
            </h1>
            <p className="mt-5 max-w-[420px] text-[14px] leading-relaxed text-white/65">
              {tr("hero.subtitle")}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/products"
                className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-[13px] font-semibold text-[#0b0b0f] transition hover:bg-white/90"
              >
                {tr("hero.cta")} <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/become-a-seller"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 px-6 py-3 text-[13px] font-semibold text-white transition hover:bg-white/10"
              >
                {tr("hero.cta2")}
              </Link>
            </div>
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
        {/* Flex centré : 2, 3 puis 5 par ligne, la dernière ligne se centre au lieu de laisser une case vide. */}
        <div className="flex flex-wrap justify-center gap-3">
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/products?category=${c.slug}`}
              className="group w-[calc((100%-0.75rem)/2)] shrink-0 rounded-xl border border-slate-200/90 bg-white p-2 transition hover:border-slate-300 hover:shadow-sm sm:w-[calc((100%-1.5rem)/3)] lg:w-[calc((100%-3rem)/5)] dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="relative aspect-square overflow-hidden rounded-lg bg-[#f3f4f6]">
                <Image
                  src={CATEGORY_TILE_PHOTO[c.slug] ?? c.image ?? ""}
                  alt=""
                  fill
                  sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 200px"
                  unoptimized={!(CATEGORY_TILE_PHOTO[c.slug] ?? c.image ?? "").startsWith("/")}
                  className="object-cover transition duration-500 group-hover:scale-105"
                />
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
        <div className="flex flex-wrap justify-center gap-3">
          {collections.map((c) => (
            <Link key={c.title} href={c.href} className="group relative block h-[240px] w-full shrink-0 overflow-hidden rounded-xl sm:w-[calc((100%-0.75rem)/2)] lg:w-[calc((100%-1.5rem)/3)] xl:w-[calc((100%-3rem)/5)]">
              <Image
                src={c.image}
                alt={c.title}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 380px"
                unoptimized={!c.image.startsWith("/")}
                className="object-cover transition duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-black/5" />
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
          {trending.map((p, i) => (
            <ProductCard key={p.id} product={p} back="/" wishlisted={wished.has(p.id)} priority={i < 2} />
          ))}
        </div>
      </section>

      {/* SECTIONS PAR CATÉGORIE */}
      {categorySections.map((section) => (
        <section key={section.category.id} className="container-page pt-12">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <h2 className="font-heading text-[22px] font-bold tracking-tight text-ink dark:text-white">{section.category.name}</h2>
              <p className="mt-1 text-[13px] text-slate-500 dark:text-slate-400">{section.category.description ?? `Notre sélection ${section.category.name.toLowerCase()}.`}</p>
            </div>
            <Link href={`/products?category=${section.category.slug}`} className="shrink-0 text-[13px] font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-300">
              Tout voir →
            </Link>
          </div>
          {/* Flex centré : 2, 3 puis 4 par ligne. À 3 par ligne (768 px) la 4e carte passe dessous et se centre. */}
          <div className="flex flex-wrap justify-center gap-3">
            {section.products.map((p) => (
              <div key={p.id} className="w-[calc((100%-0.75rem)/2)] shrink-0 sm:w-[calc((100%-1.5rem)/3)] lg:w-[calc((100%-2.25rem)/4)]">
                <ProductCard product={p} back="/" wishlisted={wished.has(p.id)} />
              </div>
            ))}
          </div>
        </section>
      ))}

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
            <p className="mt-0.5 text-[12.5px] text-slate-600 dark:text-slate-400">Nouvelles boutiques, promos et conseils, une fois par semaine.</p>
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
