import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/admin-shell";
import { Alert, StatusPill } from "@/components/ui";
import { moderateProductAction } from "@/app/actions/admin";
import { formatPrice, parseImages } from "@/lib/utils";

export const metadata = { title: "Modération produits" };

export default async function AdminProductsPage(props: { searchParams: Promise<{ status?: string; saved?: string }> }) {
  const searchParams = await props.searchParams;
  const products = await prisma.product.findMany({
    where: searchParams.status ? { status: searchParams.status } : {},
    include: { vendor: true, category: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <AdminShell title="Modération produits" subtitle={`${products.length} produit(s)`}>
      {searchParams.saved && <div className="mb-4"><Alert tone="success">Produit mis à jour.</Alert></div>}
      <div className="mb-4 flex flex-wrap gap-2">
        {["", "DRAFT", "ACTIVE", "REJECTED"].map((s) => (
          <Link key={s || "all"} href={s ? `/admin/products?status=${s}` : "/admin/products"} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${(searchParams.status ?? "") === s ? "bg-brand-600 text-white" : "border border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300"}`}>
            {s || "Tous"}
          </Link>
        ))}
      </div>

      <div className="card overflow-x-auto">
        <table className="table-base">
          <thead><tr><th>Produit</th><th>Vendeur</th><th>Catégorie</th><th>Prix</th><th>Stock</th><th>Statut</th><th className="text-right">Actions</th></tr></thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td>
                  <div className="flex items-center gap-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={parseImages(p.images)[0] ?? ""} alt="" className="h-9 w-9 rounded-lg object-cover" />
                    <Link href={`/products/${p.slug}`} className="line-clamp-1 max-w-[220px] text-sm font-medium hover:text-brand-600">{p.name}</Link>
                  </div>
                </td>
                <td className="text-xs">{p.vendor.shopName}</td>
                <td className="text-xs text-slate-500">{p.category.name}</td>
                <td className="text-xs font-semibold">{formatPrice(p.price)}</td>
                <td className="text-xs">{p.stockTracked ? p.stock : "—"}</td>
                <td><StatusPill status={p.status} /></td>
                <td>
                  <div className="flex justify-end gap-1.5">
                    <form action={moderateProductAction}>
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="status" value="ACTIVE" />
                      <button className="rounded border border-emerald-200 px-2 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50" disabled={p.status === "ACTIVE"}>Publier</button>
                    </form>
                    <form action={moderateProductAction}>
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="status" value="REJECTED" />
                      <button className="rounded border border-red-200 px-2 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50" disabled={p.status === "REJECTED"}>Refuser</button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
