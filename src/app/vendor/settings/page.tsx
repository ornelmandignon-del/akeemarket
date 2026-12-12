import { BadgeCheck, ShieldCheck, Store } from "lucide-react";
import { VendorShell, getVendorContext } from "@/components/vendor-shell";
import { Alert, StatusPill } from "@/components/ui";
import { updateShopAction } from "@/app/actions/vendor";
import { DEFAULT_VENDOR_BANNER, DEFAULT_VENDOR_LOGO, VENDOR_AVATARS, VENDOR_BANNERS } from "@/lib/utils";

export const metadata = { title: "Ma boutique" };

export default async function VendorSettingsPage(props: { searchParams: Promise<{ saved?: string }> }) {
  const searchParams = await props.searchParams;
  const { vendor } = await getVendorContext();

  return (
    <VendorShell title="Ma boutique" subtitle="Informations publiques, KYC et politique de retour.">
      {searchParams.saved && <div className="mb-4"><Alert tone="success">Boutique mise à jour.</Alert></div>}

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <div className="card flex items-center gap-3 p-4">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300"><Store className="h-5 w-5" /></span>
          <div>
            <p className="text-xs text-slate-500">Statut boutique</p>
            <StatusPill status={vendor.status} />
          </div>
        </div>
        <div className="card flex items-center gap-3 p-4">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-success-50 text-success-600 dark:bg-success-500/10 dark:text-success-300"><ShieldCheck className="h-5 w-5" /></span>
          <div>
            <p className="text-xs text-slate-500">Vérification KYC</p>
            <StatusPill status={vendor.kycStatus} />
          </div>
        </div>
        <div className="card flex items-center gap-3 p-4">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-action-50 text-action-600 dark:bg-action-500/10 dark:text-action-300"><BadgeCheck className="h-5 w-5" /></span>
          <div>
            <p className="text-xs text-slate-500">Formule</p>
            <p className="text-sm font-bold">{vendor.plan} · {vendor.commission} % commission</p>
          </div>
        </div>
      </div>

      <form action={updateShopAction} className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-5">
          <section className="card p-5">
            <h2 className="font-heading text-sm font-bold">Identité de la boutique</h2>
            <div className="mt-3 space-y-3">
              <div>
                <label className="label" htmlFor="shopName">Nom de la boutique</label>
                <input id="shopName" name="shopName" required className="input" defaultValue={vendor.shopName} />
              </div>
              <div>
                <label className="label" htmlFor="description">Description</label>
                <textarea id="description" name="description" rows={4} className="input" defaultValue={vendor.description ?? ""} />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="logo">Logo</label>
                  <div className="flex items-center gap-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={vendor.logo || DEFAULT_VENDOR_LOGO} alt="" className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-700" />
                    <select id="logo" name="logo" className="input" defaultValue={vendor.logo ?? ""}>
                      <option value="">Avatar par défaut</option>
                      {VENDOR_AVATARS.map((avatar) => (
                        <option key={avatar.value} value={avatar.value}>{avatar.label}</option>
                      ))}
                    </select>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Choisissez un avatar illustré. Une photo produit est refusée.</p>
                </div>
                <div>
                  <label className="label" htmlFor="banner">Bannière</label>
                  <div className="flex items-center gap-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={vendor.banner || DEFAULT_VENDOR_BANNER} alt="" className="h-10 w-16 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-700" />
                    <select id="banner" name="banner" className="input" defaultValue={vendor.banner ?? ""}>
                      <option value="">Bannière par défaut</option>
                      {VENDOR_BANNERS.map((item) => (
                        <option key={item.value} value={item.value}>{item.label}</option>
                      ))}
                    </select>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Bannière illustrée uniquement. Une photo produit est refusée.</p>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="city">Ville</label>
                  <input id="city" name="city" className="input" defaultValue={vendor.city ?? ""} />
                </div>
                <div>
                  <label className="label" htmlFor="country">Pays</label>
                  <input id="country" name="country" className="input" defaultValue={vendor.country} />
                </div>
              </div>
            </div>
          </section>

          <section className="card p-5">
            <h2 className="font-heading text-sm font-bold">Politique de retour</h2>
            <textarea name="returnPolicy" rows={3} className="input mt-3" defaultValue={vendor.returnPolicy ?? ""} placeholder="Retour accepté sous 14 jours…" />
          </section>
        </div>

        <div className="space-y-5">
          <section className="card p-5">
            <h2 className="font-heading text-sm font-bold">KYC & paiement</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Renseignez votre IBAN pour recevoir les versements. La modification relance la vérification.</p>
            <div className="mt-3">
              <label className="label" htmlFor="iban">IBAN</label>
              <input id="iban" name="iban" className="input font-mono" defaultValue={vendor.iban ?? ""} placeholder="FR76 3000 …" />
            </div>
            <ul className="mt-3 space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
              <li>✓ Pièce d&apos;identité du gérant</li>
              <li>✓ Justificatif d&apos;entreprise</li>
              <li>✓ Coordonnées bancaires au nom de la boutique</li>
            </ul>
          </section>

          <button className="btn-primary w-full py-3">Enregistrer ma boutique</button>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Besoin d&apos;aide ? Écrivez à vendeurs@akeemarket.com. Validation KYC sous 24 à 48 h.
          </p>
        </div>
      </form>
    </VendorShell>
  );
}
