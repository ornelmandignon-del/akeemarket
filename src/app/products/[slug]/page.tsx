import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, Heart, MessageCircle, PackageCheck, RotateCcw, ShieldCheck, Truck } from "lucide-react";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { ProductGallery } from "@/components/product-gallery";
import { AddToCart } from "@/components/add-to-cart";
import { ProductCard } from "@/components/product-card";
import { Badge, Breadcrumbs, SectionHeader, StarRating, Alert } from "@/components/ui";
import { toggleWishlistAction, addReviewAction } from "@/app/actions/account";
import { dateLabel, DEFAULT_VENDOR_LOGO, formatPrice, parseImages } from "@/lib/utils";

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const params = await props.params;
  const product = await prisma.product.findUnique({ where: { slug: params.slug } });
  if (!product) return { title: "Produit introuvable" };
  return {
    title: product.seoTitle ?? product.name,
    description: product.seoDescription ?? product.shortDescription ?? product.description.slice(0, 155),
    openGraph: { title: product.name, description: product.shortDescription ?? undefined, images: parseImages(product.images).slice(0, 1) },
  };
}

export default async function ProductPage(
  props: { params: Promise<{ slug: string }>; searchParams: Promise<{ review?: string; error?: string }> }
) {
  const searchParams = await props.searchParams;
  const params = await props.params;
  const { tr } = await getT();
  const session = await getSession();

  const product = await prisma.product.findUnique({
    where: { slug: params.slug },
    include: {
      vendor: true,
      category: true,
      variants: true,
      reviews: { include: { user: true }, orderBy: { createdAt: "desc" } },
    },
  });
  if (!product) notFound();

  // Remonte toute la hiérarchie : une sous-catégorie garde toujours sa racine dans le fil d'Ariane,
  // quel que soit le nombre de niveaux (le include d'un seul parent suffisait au niveau 2 seulement).
  const ancestry: { name: string; slug: string }[] = [];
  for (let parentId = product.category.parentId; parentId; ) {
    const parent = await prisma.category.findUnique({ where: { id: parentId }, select: { name: true, slug: true, parentId: true } });
    if (!parent) break;
    ancestry.unshift({ name: parent.name, slug: parent.slug });
    parentId = parent.parentId;
  }

  await prisma.product.update({ where: { id: product.id }, data: { views: { increment: 1 } } }).catch(() => null);

  const [related, wished, purchased] = await Promise.all([
    prisma.product.findMany({ where: { categoryId: product.categoryId, id: { not: product.id }, status: "ACTIVE" }, include: { vendor: true }, take: 4 }),
    session ? prisma.wishlist.findFirst({ where: { userId: session.id, productId: product.id } }) : Promise.resolve(null),
    session ? prisma.orderItem.findFirst({ where: { productId: product.id, order: { userId: session.id, paymentStatus: "PAID" } } }) : Promise.resolve(null),
  ]);
  const images = parseImages(product.images);
  const back = `/products/${product.slug}`;
  const vendorHref = `/vendors/${product.vendor.slug}`;

  return (
    <div className="container-page py-8">
      <Breadcrumbs
        items={[
          { label: tr("nav.home"), href: "/" },
          { label: tr("nav.catalog"), href: "/products" },
          ...ancestry.map((item) => ({ label: item.name, href: `/products?category=${item.slug}` })),
          { label: product.category.name, href: `/products?category=${product.category.slug}` },
          { label: product.name },
        ]}
      />

      <div className="grid gap-8 lg:grid-cols-[1fr_1fr_320px]">
        <ProductGallery images={images} name={product.name} />

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href={vendorHref} className="text-xs font-semibold uppercase tracking-wide text-brand-600 hover:underline dark:text-brand-300">
              {product.vendor.shopName}
            </Link>
            {product.vendor.status === "APPROVED" && <Badge tone="success"><BadgeCheck className="h-3 w-3" /> {tr("product.verifiedSeller")}</Badge>}
          </div>
          <h1 className="mt-2 font-heading text-2xl font-bold leading-tight sm:text-3xl">{product.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <StarRating value={product.rating} showValue count={product.reviewCount} />
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs text-slate-500 dark:text-slate-400">{product.sold} {tr("product.sold")}</span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs text-slate-500 dark:text-slate-400">{product.views} {tr("product.views")}</span>
          </div>

          <div className="mt-4 flex items-end gap-3">
            <p className="font-heading text-3xl font-extrabold text-brand-700 dark:text-white">{formatPrice(product.price)}</p>
            {product.comparePrice && product.comparePrice > product.price && (
              <>
                <p className="pb-1 text-base text-slate-400 line-through">{formatPrice(product.comparePrice)}</p>
                <span className="mb-1 rounded-full bg-action-50 px-2 py-0.5 text-xs font-bold text-action-600 dark:bg-action-500/15 dark:text-action-300">
                  -{Math.round(((product.comparePrice - product.price) / product.comparePrice) * 100)}%
                </span>
              </>
            )}
          </div>

          <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{product.shortDescription ?? product.description}</p>

          <div className="mt-5 grid grid-cols-2 gap-2 text-xs">
            {[
              { icon: Truck, text: tr("product.shippingDays") },
              { icon: RotateCcw, text: tr("product.returnDays") },
              { icon: ShieldCheck, text: tr("product.securePayment") },
              {
                icon: PackageCheck,
                text:
                  product.stock <= 0
                    ? tr("product.outOfStockShort")
                    : product.stockTracked
                      ? `${product.stock} ${tr("product.inStockCount")}`
                      : tr("product.inStock"),
              },
            ].map((f) => (
              <span key={f.text} className="flex items-center gap-2 rounded-lg bg-mist px-2.5 py-2 text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                <f.icon className="h-4 w-4 text-brand-600 dark:text-brand-300" /> {f.text}
              </span>
            ))}
          </div>

          <div className="mt-5">
            <AddToCart productId={product.id} price={product.price} stock={product.stock} tracked={product.stockTracked} variants={product.variants} back={back} />
          </div>

          <div className="mt-4 flex flex-wrap gap-3 text-sm">
            <form action={toggleWishlistAction}>
              <input type="hidden" name="productId" value={product.id} />
              <input type="hidden" name="back" value={back} />
              <button className="flex items-center gap-2 text-slate-600 hover:text-action-500 dark:text-slate-300">
                <Heart className={wished ? "h-4 w-4 fill-action-500 text-action-500" : "h-4 w-4"} /> {wished ? tr("product.inWishlist") : tr("product.wishlist")}
              </button>
            </form>
            <Link href={`/account/messages?vendor=${product.vendorId}`} className="flex items-center gap-2 text-slate-600 hover:text-brand-600 dark:text-slate-300">
              <MessageCircle className="h-4 w-4" /> {tr("product.askQuestion")}
            </Link>
          </div>
        </div>

        {/* buy box / vendor */}
        <aside className="space-y-3">
          <div className="card p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{tr("product.soldBy")}</p>
            <Link href={vendorHref} className="mt-2 flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={product.vendor.logo || DEFAULT_VENDOR_LOGO} alt="" className="h-11 w-11 rounded-xl object-cover" />
              <span>
                <span className="flex items-center gap-1 text-sm font-bold text-ink dark:text-white">
                  {product.vendor.shopName} <BadgeCheck className="h-4 w-4 text-success-500" />
                </span>
                <span className="block text-xs text-slate-500 dark:text-slate-400">{product.vendor.city}, {product.vendor.country}</span>
              </span>
            </Link>
            <div className="mt-2"><StarRating value={product.vendor.rating} size={12} count={product.vendor.reviewCount} /></div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-center text-xs">
              <div className="rounded-lg bg-mist py-2 dark:bg-slate-950">
                <p className="font-bold text-brand-700 dark:text-brand-200">98 %</p>
                <p className="text-slate-500 dark:text-slate-400">{tr("product.positive")}</p>
              </div>
              <div className="rounded-lg bg-mist py-2 dark:bg-slate-950">
                <p className="font-bold text-brand-700 dark:text-brand-200">&lt; 24 h</p>
                <p className="text-slate-500 dark:text-slate-400">{tr("product.response")}</p>
              </div>
            </div>
            <Link href={vendorHref} className="btn-outline mt-3 w-full">{tr("product.viewShop")}</Link>
          </div>

          <div className="rounded-2xl border border-success-200 bg-success-50 p-4 text-xs text-success-800 dark:border-success-500/30 dark:bg-success-500/10 dark:text-success-200">
            <p className="font-semibold">{tr("product.returnPolicy")}</p>
            <p className="mt-1 leading-relaxed">{product.vendor.returnPolicy ?? tr("product.returnAccepted")}</p>
          </div>
        </aside>
      </div>

      {/* description + reviews */}
      <div className="mt-12 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <div>
          <h2 className="font-heading text-lg font-bold">{tr("product.description")}</h2>
          <div className="prose prose-sm mt-3 max-w-none whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {product.description}
          </div>
          <dl className="mt-6 grid gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-sm sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex justify-between gap-4 border-b border-slate-100 py-1 dark:border-slate-800"><dt className="text-slate-500">{tr("product.brand")}</dt><dd className="font-medium">{product.brand}</dd></div>
            <div className="flex justify-between gap-4 border-b border-slate-100 py-1 dark:border-slate-800"><dt className="text-slate-500">{tr("common.category")}</dt><dd className="font-medium">{product.category.name}</dd></div>
            <div className="flex justify-between gap-4 border-b border-slate-100 py-1 dark:border-slate-800"><dt className="text-slate-500">{tr("product.reference")}</dt><dd className="font-mono text-xs">{product.id.slice(-8).toUpperCase()}</dd></div>
            <div className="flex justify-between gap-4 py-1"><dt className="text-slate-500">{tr("product.shippedFrom")}</dt><dd className="font-medium">{product.vendor.country}</dd></div>
          </dl>
        </div>

        <div id="avis">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-heading text-lg font-bold">{tr("product.reviewsTitle")} ({product.reviews.length})</h2>
            <StarRating value={product.rating} showValue />
          </div>

          {searchParams.review && <Alert tone="success">{tr("product.reviewThanks")}</Alert>}
          {searchParams.error && <Alert>{tr("product.commentTooShort")}</Alert>}

          <div className="space-y-3">
            {product.reviews.length === 0 && <p className="text-sm text-slate-500">{tr("product.beFirstReview")}</p>}
            {product.reviews.map((r) => (
              <div key={r.id} className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold">{r.user.name}</p>
                  <span className="text-[11px] text-slate-400">{dateLabel(r.createdAt)}</span>
                </div>
                <StarRating value={r.rating} size={12} />
                {r.verified && <span className="mt-1 inline-block rounded-full bg-success-50 px-2 py-0.5 text-[10px] font-semibold text-success-700 dark:bg-success-500/15 dark:text-success-300">{tr("product.verifiedPurchase")}</span>}
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{r.comment}</p>
                {r.reply && (
                  <div className="mt-2 rounded-lg bg-mist p-2.5 text-xs text-slate-600 dark:bg-slate-950 dark:text-slate-300">
                    <span className="font-semibold text-brand-700 dark:text-brand-300">{tr("product.sellerReply")} </span>
                    {r.reply}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="card mt-4 p-4">
            <p className="font-heading text-sm font-bold">{tr("product.giveReview")}</p>
            {session ? (
              <>
                {!purchased && <p className="mt-1 text-xs text-amber-600">{tr("product.verifiedNote")}</p>}
                <form action={addReviewAction} className="mt-3 space-y-3">
                  <input type="hidden" name="productId" value={product.id} />
                  <input type="hidden" name="slug" value={product.slug} />
                  <fieldset>
                    <legend className="label">{tr("product.yourRating")}</legend>
                    <div className="flex gap-1">
                      {[5, 4, 3, 2, 1].map((n) => (
                        <label key={n} className="cursor-pointer">
                          <input type="radio" name="rating" value={n} defaultChecked={n === 5} className="peer sr-only" />
                          <span className="rounded-md px-1.5 py-0.5 text-sm text-slate-400 peer-checked:bg-amber-100 peer-checked:text-amber-700 dark:peer-checked:bg-amber-500/20">{n}★</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <textarea name="comment" rows={3} required minLength={5} placeholder="Votre expérience avec ce produit…" className="input" />
                  <button className="btn-dark w-full">{tr("product.publishReview")}</button>
                </form>
              </>
            ) : (
              <p className="mt-2 text-sm text-slate-500">
                <Link href={`/login?next=${encodeURIComponent(back)}`} className="link">{tr("auth.signIn")}</Link> {tr("product.loginToReview")}
              </p>
            )}
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-14">
          <SectionHeader title={tr("product.similar")} href={`/products?category=${product.category.slug}`} />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} back={back} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
