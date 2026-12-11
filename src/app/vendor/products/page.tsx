import Link from "next/link";
import { Plus, Trash2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { VendorShell, getVendorContext } from "@/components/vendor-shell";
import { Alert, EmptyState, StatusPill } from "@/components/ui";
import { deleteProductAction } from "@/app/actions/vendor";
import { formatPrice, parseImages } from "@/lib/utils";

export const metadata = { title: "Produits" };

export default async function VendorProductsPage(
  props: { searchParams: Promise<{ saved?: string; deleted?: string; q?: string }> }
) {
  const searchParams = await props.searchParams;
  const { vendor } = await getVendorContext();
  const products = await prisma.product.findMany({
    where: { vendorId: vendor.id, ...(searchParams.q ? { name: { contains: searchParams.q } } : {}) },
    include: { category: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <VendorShell
      title="Mes produits"
      subtitle={`${products.length} produit(s) dans votre catalogue`}
      action={
        <div className="flex gap-2">
          <Link href="/vendor/products/import" className="btn-outline !py-2 !text-xs">Importer un CSV</Link>
          <Link href="/vendor/products/new" className="btn-primary !py-2 !text-xs"><Plus className="h-3.5 w-3.5" /> Nouveau produit</Link>
        </div>
      }
    >
      {searchParams.saved && <div className="mb-4"><Alert tone="success">Produit enregistré.</Alert></div>}
      {searchParams.deleted && <div className="mb-4"><Alert tone="success">Produit supprimé.</Alert></div>}

      <form method="get" className="mb-4 flex max-w-sm gap-2">
        <input name="q" defaultValue={searchParams.q} placeholder="Rechercher un produit…" className="input" aria-label="Rechercher un produit" />
        <button className="btn-outline shrink-0">Chercher</button>
      </form>

      {products.length === 0 ? (
        <EmptyState title="Aucun produit" description="Créez votre premier produit pour commencer à vendre." action={<Link href="/vendor/products/new" className="btn-primary">Créer un produit</Link>} />
      ) : (
        <div className="card overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr><th>Produit</th><th>Catégorie</th><th>Prix</th><th>Stock</th><th>Statut</th><th className="text-right">Actions</th></tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="flex items-center gap-2.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={parseImages(p.images)[0] ?? ""} alt="" className="h-10 w-10 rounded-lg object-cover" />
                      <div className="min-w-0">
                        <Link href={`/vendor/products/${p.id}`} className="line-clamp-1 max-w-[240px] font-medium hover:text-brand-600">{p.name}</Link>
                        <p className="text-[11px] text-slate-500">{p.sold} vendus · {p.views} vues</p>
                      </div>
                    </div>
                  </td>
                  <td className="text-xs text-slate-500">{p.category.name}</td>
                  <td className="font-semibold">{formatPrice(p.price)}</td>
                  <td>
                    {p.stockTracked ? (
                      <span className={p.stock === 0 ? "text-red-600" : p.stock <= 5 ? "text-amber-600" : ""}>{p.stock}</span>
                    ) : (
                      <span className="text-slate-400" title="La source ne donne pas de quantité">—</span>
                    )}
                  </td>
                  <td><StatusPill status={p.status} /></td>
                  <td>
                    <div className="flex items-center justify-end gap-2">
                      <Link href={`/vendor/products/${p.id}`} className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300">Modifier</Link>
                      <form action={deleteProductAction}>
                        <input type="hidden" name="id" value={p.id} />
                        <button className="text-slate-400 hover:text-red-600" aria-label={`Supprimer ${p.name}`}><Trash2 className="h-4 w-4" /></button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </VendorShell>
  );
}
