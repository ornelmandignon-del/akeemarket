import Link from "next/link";
import { BadgeCheck, MapPin } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Breadcrumbs, StarRating } from "@/components/ui";
import { DEFAULT_VENDOR_LOGO, DEFAULT_VENDOR_BANNER } from "@/lib/utils";

export const metadata = { title: "Vendeurs" };

export default async function VendorsPage() {
  const vendors = await prisma.vendor.findMany({
    where: { status: "APPROVED" },
    orderBy: { rating: "desc" },
    include: { _count: { select: { products: true } } },
  });

  return (
    <div className="container-page py-8">
      <Breadcrumbs items={[{ label: "Accueil", href: "/" }, { label: "Vendeurs" }]} />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold sm:text-3xl">Nos vendeurs</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{vendors.length} boutiques vérifiées par Akeemarket.</p>
        </div>
        <Link href="/become-a-seller" className="btn-primary">Devenir vendeur</Link>
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {vendors.map((v) => (
          <article key={v.id} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-card dark:border-slate-800 dark:bg-slate-900">
            <Link href={`/vendors/${v.slug}`} className="block">
              <div className="relative h-28 overflow-hidden bg-brand-800">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={v.banner ?? DEFAULT_VENDOR_BANNER} alt="" loading="lazy" className="h-full w-full object-cover transition group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-brand-900/50 to-transparent" />
                {v.plan === "PRO" && <span className="absolute right-3 top-3 rounded-full bg-action-400 px-2 py-0.5 text-[10px] font-bold text-white">PRO</span>}
              </div>
            </Link>
            <div className="px-4 pb-4">
              <div className="flex items-end justify-between">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={v.logo || DEFAULT_VENDOR_LOGO} alt={v.shopName} className="-mt-7 h-14 w-14 rounded-xl border-2 border-white object-cover shadow dark:border-slate-900" loading="lazy" />
                <StarRating value={v.rating} size={13} count={v.reviewCount} />
              </div>
              <Link href={`/vendors/${v.slug}`} className="mt-2 flex items-center gap-1 font-heading text-base font-bold hover:text-brand-600 dark:hover:text-brand-300">
                {v.shopName} <BadgeCheck className="h-4 w-4 text-success-500" />
              </Link>
              <p className="mt-1 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400"><MapPin className="h-3 w-3" /> {v.city}, {v.country}</p>
              <p className="mt-2 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">{v.description}</p>
              <div className="mt-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>{v._count.products} produits</span>
                <span>Depuis {new Date(v.createdAt).getFullYear()}</span>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
