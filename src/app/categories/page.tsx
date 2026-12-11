import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Breadcrumbs } from "@/components/ui";
import { getT } from "@/lib/i18n";

export const metadata = { title: "Catégories" };

export default async function CategoriesPage() {
  const { tr } = await getT();
  const [categories, tree, grouped] = await Promise.all([
    prisma.category.findMany({ where: { parentId: null }, orderBy: { position: "asc" }, include: { children: true } }),
    prisma.category.findMany({ select: { id: true, parentId: true } }),
    prisma.product.groupBy({ by: ["categoryId"], _count: { _all: true } }),
  ]);

  // Compteur de branche : le produit compte pour sa catégorie et pour tous ses parents.
  const direct = new Map(grouped.map((row) => [row.categoryId, row._count._all]));
  const childrenOf = new Map<string, string[]>();
  for (const category of tree) {
    if (!category.parentId) continue;
    childrenOf.set(category.parentId, [...(childrenOf.get(category.parentId) ?? []), category.id]);
  }
  const branchTotals = new Map<string, number>();
  const totalFor = (id: string): number => {
    const cached = branchTotals.get(id);
    if (cached !== undefined) return cached;
    const total = (direct.get(id) ?? 0) + (childrenOf.get(id) ?? []).reduce((sum, child) => sum + totalFor(child), 0);
    branchTotals.set(id, total);
    return total;
  };

  return (
    <div className="container-page py-8">
      <Breadcrumbs items={[{ label: tr("nav.home"), href: "/" }, { label: tr("nav.categories") }]} />
      <h1 className="font-heading text-2xl font-bold sm:text-3xl">{tr("categories.all")}</h1>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{tr("categories.subtitle")}</p>

      <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {categories.map((c) => (
          <section key={c.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <Link href={`/products?category=${c.slug}`} className="relative block h-36 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.image ?? ""} alt={c.name} loading="lazy" className="h-full w-full object-cover transition hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-brand-900/80 to-transparent" />
              <div className="absolute bottom-3 left-4 right-4">
                <h2 className="font-heading text-lg font-bold text-white">{c.name}</h2>
                <p className="text-xs text-white/70">{totalFor(c.id)} {tr("categories.productsCount")}</p>
              </div>
            </Link>
            <div className="flex flex-wrap gap-2 p-4">
              {c.children.length === 0 && <span className="text-xs text-slate-400">{tr("categories.comingSoon")}</span>}
              {c.children.map((s) => (
                <Link key={s.id} href={`/products?category=${s.slug}`} className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium hover:border-brand-400 hover:text-brand-600 dark:border-slate-700 dark:hover:text-brand-300">
                  {s.name}
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
