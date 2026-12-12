import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, CalendarDays, MapPin, MessageCircle, Package, RotateCcw } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ProductCard } from "@/components/product-card";
import { Breadcrumbs, EmptyState, StarRating } from "@/components/ui";
import { DEFAULT_VENDOR_BANNER, DEFAULT_VENDOR_LOGO } from "@/lib/utils";

export default async function VendorPage(
  props: { params: Promise<{ slug: string }>; searchParams: Promise<{ sort?: string }> }
) {
  const searchParams = await props.searchParams;
  const params = await props.params;
  const vendor = await prisma.vendor.findUnique({
    where: { slug: params.slug },
    include: {
      products: { where: { status: "ACTIVE" }, include: { vendor: true }, orderBy: searchParams.sort === "new" ? { createdAt: "desc" } : { sold: "desc" } },
      _count: { select: { products: true } },
    },
  });
  if (!vendor) notFound();

  const reviews = await prisma.review.findMany({ where: { product: { vendorId: vendor.id } }, include: { user: true, product: true }, orderBy: { createdAt: "desc" }, take: 5 });

  return (
    <div>
      <div className="relative h-44 overflow-hidden bg-brand-800 sm:h-56">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={vendor.banner ?? DEFAULT_VENDOR_BANNER} alt="" className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-900/45 via-transparent to-transparent" />
      </div>

      <div className="container-page">
        <div className="-mt-12 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={vendor.logo || DEFAULT_VENDOR_LOGO} alt={vendor.shopName} className="h-20 w-20 rounded-2xl border-4 border-white object-cover shadow dark:border-slate-900" />
          <div className="flex-1">
            <h1 className="flex flex-wrap items-center gap-2 font-heading text-2xl font-bold">
              {vendor.shopName}
              <span className="pill bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-300"><BadgeCheck className="h-3.5 w-3.5" /> Vérifié</span>
              {vendor.plan === "PRO" && <span className="pill bg-action-50 text-action-600 dark:bg-action-500/15 dark:text-action-300">Premium</span>}
            </h1>
            <p className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {vendor.city}, {vendor.country}</span>
              <span className="flex items-center gap-1"><CalendarDays className="h-3 w-3" /> Depuis {new Date(vendor.createdAt).getFullYear()}</span>
              <span className="flex items-center gap-1"><Package className="h-3 w-3" /> {vendor._count.products} produits</span>
            </p>
            <div className="mt-2"><StarRating value={vendor.rating} showValue count={vendor.reviewCount} /></div>
          </div>
          <Link href={`/account/messages?vendor=${vendor.userId}`} className="btn-outline">
            <MessageCircle className="h-4 w-4" /> Contacter
          </Link>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_300px]">
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-lg font-bold">Produits de la boutique</h2>
              <div className="flex gap-2 text-xs">
                <Link href={`/vendors/${vendor.slug}`} className={`rounded-full px-3 py-1 font-medium ${!searchParams.sort ? "bg-brand-600 text-white" : "border border-slate-300 dark:border-slate-700"}`}>Populaires</Link>
                <Link href={`/vendors/${vendor.slug}?sort=new`} className={`rounded-full px-3 py-1 font-medium ${searchParams.sort === "new" ? "bg-brand-600 text-white" : "border border-slate-300 dark:border-slate-700"}`}>Nouveautés</Link>
              </div>
            </div>
            {vendor.products.length === 0 ? (
              <EmptyState title="Boutique en préparation" description="Ce vendeur n'a pas encore publié de produit." />
            ) : (
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                {vendor.products.map((p) => (
                  <ProductCard key={p.id} product={{ ...p, vendor }} back={`/vendors/${vendor.slug}`} />
                ))}
              </div>
            )}
          </div>

          <aside className="space-y-4">
            <div className="card p-4">
              <h3 className="font-heading text-sm font-bold">À propos</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{vendor.description}</p>
            </div>
            <div className="card p-4">
              <h3 className="flex items-center gap-2 font-heading text-sm font-bold"><RotateCcw className="h-4 w-4" /> Retours</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{vendor.returnPolicy ?? "Retour sous 14 jours."}</p>
            </div>
            <div className="card p-4">
              <h3 className="font-heading text-sm font-bold">Derniers avis</h3>
              <div className="mt-2 space-y-3">
                {reviews.length === 0 && <p className="text-sm text-slate-500">Aucun avis pour le moment.</p>}
                {reviews.map((r) => (
                  <div key={r.id} className="border-b border-slate-100 pb-2 last:border-0 dark:border-slate-800">
                    <p className="text-xs font-semibold">{r.user.name}</p>
                    <StarRating value={r.rating} size={11} />
                    <p className="mt-1 line-clamp-3 text-xs text-slate-600 dark:text-slate-400">{r.comment}</p>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
