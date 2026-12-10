import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/admin-shell";
import { Alert } from "@/components/ui";
import { saveCouponAction, deleteCouponAction } from "@/app/actions/admin";
import { formatPrice, dateLabel } from "@/lib/utils";

export const metadata = { title: "Codes promo" };

export default async function AdminCouponsPage(
  props: { searchParams: Promise<{ edit?: string; saved?: string; error?: string }> }
) {
  const searchParams = await props.searchParams;
  const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: "desc" } });
  const editing = searchParams.edit ? coupons.find((c) => c.id === searchParams.edit) : null;

  return (
    <AdminShell title="Codes promo" subtitle="Réductions globales en pourcentage ou montant fixe.">
      {searchParams.saved && <div className="mb-4"><Alert tone="success">Code promo enregistré.</Alert></div>}
      {searchParams.error && <div className="mb-4"><Alert>Code invalide (3 caractères minimum).</Alert></div>}

      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <div className="card overflow-x-auto">
          <table className="table-base">
            <thead><tr><th>Code</th><th>Type</th><th>Valeur</th><th>Min.</th><th>Utilisations</th><th>Statut</th><th className="text-right">Actions</th></tr></thead>
            <tbody>
              {coupons.map((c) => (
                <tr key={c.id}>
                  <td className="font-mono text-xs font-bold">{c.code}</td>
                  <td className="text-xs">{c.type}</td>
                  <td className="text-xs">{c.type === "PERCENT" ? `${c.value} %` : formatPrice(c.value)}</td>
                  <td className="text-xs text-slate-500">{formatPrice(c.minAmount)}</td>
                  <td className="text-xs">{c.usedCount}/{c.usageLimit}</td>
                  <td className="text-xs">
                    <span className={`pill ${c.active ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300" : "bg-slate-200 text-slate-700"}`}>
                      {c.active ? "actif" : "inactif"}
                    </span>
                    {c.expiresAt && <span className="ml-1 text-[10px] text-slate-400">exp. {dateLabel(c.expiresAt)}</span>}
                  </td>
                  <td>
                    <div className="flex justify-end gap-2">
                      <a href={`/admin/coupons?edit=${c.id}`} className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300">Modifier</a>
                      <form action={deleteCouponAction}>
                        <input type="hidden" name="id" value={c.id} />
                        <button className="text-xs text-slate-400 hover:text-red-600">Supprimer</button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card p-5">
          <h2 className="font-heading text-sm font-bold">{editing ? "Modifier le code" : "Créer un code"}</h2>
          <form action={saveCouponAction} className="mt-3 space-y-3">
            {editing && <input type="hidden" name="id" value={editing.id} />}
            <div>
              <label className="label" htmlFor="code">Code *</label>
              <input id="code" name="code" required className="input uppercase" defaultValue={editing?.code} placeholder="BIENVENUE10" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="type">Type</label>
                <select id="type" name="type" className="input" defaultValue={editing?.type ?? "PERCENT"}>
                  <option value="PERCENT">Pourcentage</option>
                  <option value="FIXED">Montant fixe</option>
                </select>
              </div>
              <div>
                <label className="label" htmlFor="value">Valeur *</label>
                <input id="value" name="value" type="number" step="0.01" min="0" required className="input" defaultValue={editing?.value ?? 10} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="minAmount">Panier min. (€)</label>
                <input id="minAmount" name="minAmount" type="number" min="0" className="input" defaultValue={editing?.minAmount ?? 0} />
              </div>
              <div>
                <label className="label" htmlFor="usageLimit">Limite d&apos;usage</label>
                <input id="usageLimit" name="usageLimit" type="number" min="1" className="input" defaultValue={editing?.usageLimit ?? 100} />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="expiresAt">Expiration</label>
              <input id="expiresAt" name="expiresAt" type="date" className="input" defaultValue={editing?.expiresAt ? new Date(editing.expiresAt).toISOString().slice(0, 10) : ""} />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="active" defaultChecked={editing ? editing.active : true} className="h-4 w-4 rounded border-slate-300 text-brand-600" /> Actif
            </label>
            <button className="btn-primary w-full">{editing ? "Enregistrer" : "Créer le code"}</button>
            {editing && <a href="/admin/coupons" className="block text-center text-xs text-slate-500 hover:underline">Annuler</a>}
          </form>
        </div>
      </div>
    </AdminShell>
  );
}
