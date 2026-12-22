import Link from "next/link";
import { notFound } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { ProductCard } from "@/components/product-card";
import { Breadcrumbs, EmptyState, Pagination } from "@/components/ui";
import { cn } from "@/lib/utils";
import { buildProductWhere } from "@/lib/product-search";
import type { Prisma } from "@prisma/client";

const PER_PAGE = 12;

type SP = { q?: string; category?: string; vendor?: string; min?: string; max?: string; rating?: string; sort?: string; page?: string; promo?: string; stock?: string };

export const metadata = { title: "Catalogue" };

export default async function ProductsPage(props: { searchParams: Promise<SP> }) {
  const searchParams = await props.searchParams;
  const { tr } = await getT();
  const session = await getSession();
  const page = Math.max(1, Number(searchParams.page ?? 1));
  const sort = searchParams.sort ?? "popular";
  const q = (searchParams.q ?? "").trim();

  // Un slug de catégorie inconnu donne une 404, jamais tout le catalogue.
  const categorySlug = searchParams.category?.trim();
  const category = categorySlug
    ? await prisma.category.findUnique({ where: { slug: categorySlug }, include: { children: true } })
    : null;
  if (categorySlug && !category) notFound();

  // Chemin complet : on remonte la hiérarchie jusqu'à la racine.
  const ancestry: { name: string; slug: string }[] = [];
  for (let parentId = category?.parentId ?? null; parentId; ) {
    const parent = await prisma.category.findUnique({
      where: { id: parentId },
      select: { name: true, slug: true, parentId: true },
    });
    if (!parent) break;
    ancestry.unshift({ name: parent.name, slug: parent.slug });
    parentId = parent.parentId;
  }
  const categoryIds = category ? [category.id, ...category.children.map((c) => c.id)] : undefined;
  const vendor = searchParams.vendor ? await prisma.vendor.findUnique({ where: { slug: searchParams.vendor } }) : null;

  const where = buildProductWhere({
    q,
    categoryIds,
    vendorId: vendor?.id,
    minPrice: searchParams.min ? Number(searchParams.min) : undefined,
    maxPrice: searchParams.max ? Number(searchParams.max) : undefined,
    rating: searchParams.rating ? Number(searchParams.rating) : undefined,
    inStockOnly: searchParams.stock === "1",
    promoOnly: searchParams.promo === "1",
  });

  const orderBy: Prisma.ProductOrderByWithRelationInput =
    sort === "new" ? { createdAt: "desc" } : sort === "price-asc" ? { price: "asc" } : sort === "price-desc" ? { price: "desc" } : sort === "rating" ? { rating: "desc" } : { sold: "desc" };

  const [products, total, allCategories, allVendors, wishlist] = await Promise.all([
    prisma.product.findMany({ where, include: { vendor: true }, orderBy, skip: (page - 1) * PER_PAGE, take: PER_PAGE }),
    prisma.product.count({ where }),
    prisma.category.findMany({ where: { parentId: null }, orderBy: { position: "asc" }, include: { children: true } }),
    prisma.vendor.findMany({ where: { status: "APPROVED" }, orderBy: { shopName: "asc" } }),
    session ? prisma.wishlist.findMany({ where: { userId: session.id }, select: { productId: true } }) : Promise.resolve([]),
  ]);
  const wished = new Set(wishlist.map((w) => w.productId));
  const pages = Math.ceil(total / PER_PAGE);

  const params = new URLSearchParams(Object.entries(searchParams).filter(([, v]) => v) as [string, string][]);
  const hrefFor = (p: number) => {
    const sp = new URLSearchParams(params);
    sp.set("page", String(p));
    return `/products?${sp.toString()}`;
  };
  const back = `/products?${params.toString()}`;
  const activeFilters = Object.entries(searchParams).filter(([k, v]) => v && k !== "page" && k !== "sort");

  return (
    <div className="container-page py-8">
      <Breadcrumbs
        items={[
          { label: tr("nav.home"), href: "/" },
          { label: tr("nav.catalog"), href: "/products" },
          ...ancestry.map((item) => ({ label: item.name, href: `/products?category=${item.slug}` })),
          ...(category ? [{ label: category.name }] : []),
        ]}
      />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold sm:text-3xl">{q ? `${tr("products.resultsFor")} « ${q} »` : category ? category.name : tr("products.allCatalog")}</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{total} {tr("common.results")}</p>
        </div>
        <div className="flex items-center gap-2">
          <form method="get" className="flex items-center gap-2">
            {Object.entries(searchParams).map(([k, v]) => (k !== "sort" && k !== "page" && v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
            <label htmlFor="sort" className="sr-only">{tr("products.sort")}</label>
            <select id="sort" name="sort" defaultValue={sort} className="input !w-auto !py-2 text-sm" aria-label={tr("products.sort")}>
              <option value="popular">{tr("products.sortPopular")}</option>
              <option value="new">{tr("products.sortNew")}</option>
              <option value="price-asc">{tr("products.sortPriceAsc")}</option>
              <option value="price-desc">{tr("products.sortPriceDesc")}</option>
              <option value="rating">{tr("products.sortRating")}</option>
            </select>
            <button type="submit" className="btn-outline !py-2">{tr("common.ok")}</button>
          </form>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <aside className="space-y-4">
          <div className="card p-4">
            <p className="mb-3 flex items-center gap-2 font-heading text-sm font-bold">
              <SlidersHorizontal className="h-4 w-4" /> {tr("common.filters")}
            </p>
            <form method="get" className="space-y-3">
              {q && <input type="hidden" name="q" value={q} />}
              {searchParams.promo && <input type="hidden" name="promo" value={searchParams.promo} />}
              <div>
                <label className="label" htmlFor="f-cat">{tr("common.category")}</label>
                <select id="f-cat" name="category" defaultValue={searchParams.category ?? ""} className="input !py-2 text-sm">
                  <option value="">{tr("products.categoryAll")}</option>
                  {allCategories.map((c) => (
                    <optgroup key={c.id} label={c.name}>
                      <option value={c.slug}>{tr("products.allCategory")} {c.name}</option>
                      {c.children.map((s) => (
                        <option key={s.id} value={s.slug}>{s.name}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="f-vendor">{tr("common.vendor")}</label>
                <select id="f-vendor" name="vendor" defaultValue={searchParams.vendor ?? ""} className="input !py-2 text-sm">
                  <option value="">{tr("products.allVendor")}</option>
                  {allVendors.map((v) => (
                    <option key={v.id} value={v.slug}>{v.shopName}</option>
                  ))}
                </select>
              </div>
              <div>
                <span className="label">{tr("common.price")} (€)</span>
                <div className="flex gap-2">
                  <input name="min" type="number" min={0} placeholder={tr("common.min")} defaultValue={searchParams.min} className="input !py-2 text-sm" aria-label="Prix minimum" />
                  <input name="max" type="number" min={0} placeholder={tr("common.max")} defaultValue={searchParams.max} className="input !py-2 text-sm" aria-label="Prix maximum" />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="f-rating">{tr("common.rating")}</label>
                <select id="f-rating" name="rating" defaultValue={searchParams.rating ?? ""} className="input !py-2 text-sm">
                  <option value="">{tr("products.categoryAll")}</option>
                  <option value="4">{tr("products.rating4Plus")}</option>
                  <option value="3">{tr("products.rating3Plus")}</option>
                </select>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="stock" value="1" defaultChecked={searchParams.stock === "1"} className="h-4 w-4 rounded border-slate-300 text-brand-600" />
{tr("products.inStockOnly")}
              </label>
              <button type="submit" className="btn-dark w-full">{tr("cart.apply")}</button>
              <Link href="/products" className="block text-center text-xs text-slate-500 hover:underline">{tr("common.reset")}</Link>
            </form>
          </div>

          <div className="card hidden p-4 lg:block">
            <p className="mb-2 font-heading text-sm font-bold">{tr("nav.categories")}</p>
            <ul className="space-y-1 text-sm">
              {allCategories.map((c) => (
                <li key={c.id}>
                  <Link href={`/products?category=${c.slug}`} className={cn("block rounded px-2 py-1 hover:bg-slate-50 dark:hover:bg-slate-800", searchParams.category === c.slug && "bg-brand-50 font-semibold text-brand-700 dark:bg-brand-500/15 dark:text-brand-200")}>
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <div>
          {activeFilters.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-2">
              {activeFilters.map(([k, v]) => (
                <Link key={k} href={`/products?${new URLSearchParams(Object.entries(searchParams).filter(([key, val]) => key !== k && key !== "page" && val) as [string, string][]).toString()}`} className="pill bg-brand-50 text-brand-700 hover:bg-brand-100 dark:bg-brand-500/15 dark:text-brand-200">
                  {k === "category" && category ? category.name : `${k}: ${v}`} <X className="h-3 w-3" />
                </Link>
              ))}
            </div>
          )}
          {products.length === 0 ? (
            <EmptyState title={tr("products.noResults")} description={tr("products.noResultsDesc")} action={<Link href="/products" className="btn-dark">{tr("products.resetFilters")}</Link>} />
          ) : (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
              {products.map((p, i) => (
                <ProductCard key={p.id} product={p} back={back} wishlisted={wished.has(p.id)} priority={i < 2} />
              ))}
            </div>
          )}
          <Pagination page={page} pages={pages} hrefFor={hrefFor} />
        </div>
      </div>
    </div>
  );
}
