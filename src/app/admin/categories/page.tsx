import { Fragment } from "react";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/admin-shell";
import { Alert } from "@/components/ui";
import { saveCategoryAction, deleteCategoryAction } from "@/app/actions/admin";
import { branchCounts } from "@/lib/category-counts";

export const metadata = { title: "Catégories" };

export default async function AdminCategoriesPage(
  props: { searchParams: Promise<{ edit?: string; saved?: string; error?: string }> }
) {
  const searchParams = await props.searchParams;
  const [categories, grouped] = await Promise.all([
    prisma.category.findMany({ orderBy: [{ parentId: "asc" }, { position: "asc" }] }),
    prisma.product.groupBy({ by: ["categoryId"], _count: { _all: true } }),
  ]);

  const roots = categories.filter((c) => !c.parentId);
  // Une racine porte rarement des produits en direct : on affiche le total de la branche.
  const counts = branchCounts(categories, grouped);
  const editing = searchParams.edit ? categories.find((c) => c.id === searchParams.edit) : null;

  return (
    <AdminShell title="Catégories" subtitle="Arborescence du catalogue (catégories et sous-catégories).">
      {searchParams.saved && <div className="mb-4"><Alert tone="success">Catégorie enregistrée.</Alert></div>}
      {searchParams.error === "produits" && <div className="mb-4"><Alert>Impossible : cette catégorie contient des produits.</Alert></div>}
      {searchParams.error === "nom" && <div className="mb-4"><Alert>Le nom est obligatoire.</Alert></div>}

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="card overflow-x-auto">
          <table className="table-base">
            <thead><tr><th>Catégorie</th><th>Produits</th><th className="text-right">Actions</th></tr></thead>
            <tbody>
              {roots.map((c) => (
                <Fragment key={c.id}>
                  <tr className="bg-slate-50/60 dark:bg-slate-800/40">
                    <td className="text-sm font-semibold">{c.name} <span className="text-[10px] font-normal text-slate-400">/{c.slug}</span></td>
                    <td className="text-xs" title={`${counts.direct(c.id)} produit(s) directement dans cette catégorie`}>
                      {counts.total(c.id)}
                      {counts.direct(c.id) > 0 && categories.some((k) => k.parentId === c.id) && (
                        <span className="text-[10px] font-normal text-slate-400"> (dont {counts.direct(c.id)} direct)</span>
                      )}
                    </td>
                    <td>
                      {/* Sur mobile les actions passent l'une sous l'autre pour tenir dans l'écran. */}
                      <div className="flex flex-col items-end gap-1 sm:flex-row sm:justify-end sm:gap-2">
                        <a href={`/admin/categories?edit=${c.id}`} className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300">Modifier</a>
                        <form action={deleteCategoryAction}>
                          <input type="hidden" name="id" value={c.id} />
                          <button className="text-xs text-slate-400 hover:text-red-600">Supprimer</button>
                        </form>
                      </div>
                    </td>
                  </tr>
                  {categories.filter((s) => s.parentId === c.id).map((s) => (
                    <tr key={s.id}>
                      <td className="pl-7 text-sm text-slate-600 dark:text-slate-400">↳ {s.name}</td>
                      <td className="text-xs">{counts.direct(s.id)}</td>
                      <td>
                        <div className="flex flex-col items-end gap-1 sm:flex-row sm:justify-end sm:gap-2">
                          <a href={`/admin/categories?edit=${s.id}`} className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300">Modifier</a>
                          <form action={deleteCategoryAction}>
                            <input type="hidden" name="id" value={s.id} />
                            <button className="text-xs text-slate-400 hover:text-red-600">Supprimer</button>
                          </form>
                        </div>
                      </td>
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card p-5">
          <h2 className="font-heading text-sm font-bold">{editing ? "Modifier la catégorie" : "Nouvelle catégorie"}</h2>
          <form action={saveCategoryAction} className="mt-3 space-y-3">
            {editing && <input type="hidden" name="id" value={editing.id} />}
            <div>
              <label className="label" htmlFor="name">Nom *</label>
              <input id="name" name="name" required className="input" defaultValue={editing?.name} />
            </div>
            <div>
              <label className="label" htmlFor="parentId">Catégorie parente</label>
              <select id="parentId" name="parentId" className="input" defaultValue={editing?.parentId ?? ""}>
                <option value="">Aucune (catégorie racine)</option>
                {roots.filter((r) => r.id !== editing?.id).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="description">Description</label>
              <textarea id="description" name="description" rows={2} className="input" defaultValue={editing?.description ?? ""} />
            </div>
            <div>
              <label className="label" htmlFor="image">Image (URL)</label>
              <input id="image" name="image" className="input" defaultValue={editing?.image ?? ""} />
            </div>
            <div>
              <label className="label" htmlFor="imageFile">Ou téléverser une photo (PNG, JPG, WebP — 3 Mo max)</label>
              <input id="imageFile" name="imageFile" type="file" accept="image/png,image/jpeg,image/webp" className="input !py-2" />
              {editing?.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={editing.image} alt="" className="mt-2 h-20 w-full rounded-lg border border-slate-200 object-cover dark:border-slate-800" />
              )}
            </div>
            <div>
              <label className="label" htmlFor="position">Position</label>
              <input id="position" name="position" type="number" className="input" defaultValue={editing?.position ?? 0} />
            </div>
            <button className="btn-primary w-full">{editing ? "Enregistrer" : "Créer la catégorie"}</button>
            {editing && <a href="/admin/categories" className="block text-center text-xs text-slate-500 hover:underline">Annuler la modification</a>}
          </form>
        </div>
      </div>
    </AdminShell>
  );
}
