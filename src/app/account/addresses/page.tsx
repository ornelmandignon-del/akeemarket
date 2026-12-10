import { MapPin, Star, Trash2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { AccountShell } from "@/components/account-shell";
import { Alert } from "@/components/ui";
import { addAddressAction, deleteAddressAction, setDefaultAddressAction } from "@/app/actions/account";

export const metadata = { title: "Mes adresses" };

export default async function AddressesPage(props: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const searchParams = await props.searchParams;
  const session = await requireUser(undefined, "/account/addresses");
  const addresses = await prisma.address.findMany({ where: { userId: session.id }, orderBy: { isDefault: "desc" } });

  return (
    <AccountShell title="Mes adresses" subtitle="Gérez vos adresses de livraison et de facturation.">
      {searchParams.saved && <div className="mb-4"><Alert tone="success">Adresse enregistrée.</Alert></div>}
      {searchParams.error && <div className="mb-4"><Alert>Champs obligatoires manquants.</Alert></div>}

      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-3">
          {addresses.length === 0 && <p className="card p-4 text-sm text-slate-500">Aucune adresse enregistrée.</p>}
          {addresses.map((a) => (
            <div key={a.id} className="card flex items-start gap-3 p-4">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300"><MapPin className="h-4 w-4" /></span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  {a.label}
                  {a.isDefault && <span className="pill bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-300">Par défaut</span>}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {a.fullName} · {a.phone}<br />{a.line1}{a.line2 ? `, ${a.line2}` : ""}<br />{a.postalCode} {a.city}, {a.country}
                </p>
              </div>
              <div className="flex flex-col items-end gap-2">
                {!a.isDefault && (
                  <form action={setDefaultAddressAction}>
                    <input type="hidden" name="id" value={a.id} />
                    <button className="text-xs text-brand-600 hover:underline dark:text-brand-300" title="Définir par défaut"><Star className="h-4 w-4" /></button>
                  </form>
                )}
                <form action={deleteAddressAction}>
                  <input type="hidden" name="id" value={a.id} />
                  <button className="text-xs text-slate-400 hover:text-red-600" aria-label="Supprimer"><Trash2 className="h-4 w-4" /></button>
                </form>
              </div>
            </div>
          ))}
        </div>

        <div className="card p-5">
          <h2 className="font-heading text-sm font-bold">Ajouter une adresse</h2>
          <form action={addAddressAction} className="mt-3 space-y-3">
            <div>
              <label className="label" htmlFor="label">Libellé</label>
              <input id="label" name="label" className="input" placeholder="Domicile, Bureau…" defaultValue="Domicile" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="fullName">Nom complet</label>
                <input id="fullName" name="fullName" required className="input" defaultValue={session.name} />
              </div>
              <div>
                <label className="label" htmlFor="phone">Téléphone</label>
                <input id="phone" name="phone" required className="input" />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="line1">Adresse</label>
              <input id="line1" name="line1" required className="input" />
            </div>
            <div>
              <label className="label" htmlFor="line2">Complément</label>
              <input id="line2" name="line2" className="input" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="postalCode">Code postal</label>
                <input id="postalCode" name="postalCode" required className="input" />
              </div>
              <div>
                <label className="label" htmlFor="city">Ville</label>
                <input id="city" name="city" required className="input" />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="country">Pays</label>
              <select id="country" name="country" className="input">
                {["France", "Belgique", "Suisse", "Italie", "Espagne", "Côte d'Ivoire", "Sénégal", "Maroc", "Burkina Faso"].map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <button className="btn-primary w-full">Enregistrer l&apos;adresse</button>
          </form>
        </div>
      </div>
    </AccountShell>
  );
}
