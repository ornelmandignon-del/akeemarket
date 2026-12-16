import { AdminShell } from "@/components/admin-shell";
import { Alert } from "@/components/ui";
import { saveGoogleAction } from "@/app/actions/admin";
import { getSiteSettings } from "@/lib/site-settings";

export const metadata = { title: "Google" };

export default async function AdminGooglePage({ searchParams }: { searchParams: { saved?: string } }) {
  const settings = await getSiteSettings();

  return (
    <AdminShell title="Paramètres Google" subtitle="Mesure d'audience, balises et vérification du site.">
      {searchParams.saved && <div className="mb-4"><Alert tone="success">Paramètres Google enregistrés.</Alert></div>}

      <form action={saveGoogleAction} className="grid gap-5 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-heading text-sm font-bold">Mesure d&apos;audience</h2>
          <div className="mt-3 space-y-3">
            <div>
              <label className="label" htmlFor="googleAnalyticsId">Identifiant Google Analytics 4</label>
              <input id="googleAnalyticsId" name="googleAnalyticsId" className="input font-mono" defaultValue={settings.googleAnalyticsId} placeholder="G-XXXXXXXXXX" />
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">La balise est chargée sur tout le site quand l&apos;identifiant est rempli.</p>
            </div>
            <div>
              <label className="label" htmlFor="googleTagManagerId">Google Tag Manager</label>
              <input id="googleTagManagerId" name="googleTagManagerId" className="input font-mono" defaultValue={settings.googleTagManagerId} placeholder="GTM-XXXXXXX" />
            </div>
            <div>
              <label className="label" htmlFor="googleAdsId">Google Ads (conversion)</label>
              <input id="googleAdsId" name="googleAdsId" className="input font-mono" defaultValue={settings.googleAdsId} placeholder="AW-XXXXXXXXX" />
            </div>
          </div>
        </section>

        <div className="space-y-5">
          <section className="card p-5">
            <h2 className="font-heading text-sm font-bold">Search Console</h2>
            <div className="mt-3">
              <label className="label" htmlFor="googleSiteVerification">Balise de vérification (valeur content)</label>
              <input id="googleSiteVerification" name="googleSiteVerification" className="input font-mono" defaultValue={settings.googleSiteVerification} placeholder="ex. 4xT9…" />
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                La balise meta <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">google-site-verification</code> est ajoutée automatiquement.
              </p>
            </div>
            <div className="mt-3">
              <label className="label" htmlFor="googleMapsKey">Clé Google Maps</label>
              <input id="googleMapsKey" name="googleMapsKey" className="input font-mono" defaultValue={settings.googleMapsKey} placeholder="AIza…" />
            </div>
          </section>

          <section className="card p-5">
            <h2 className="font-heading text-sm font-bold">État</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li className="flex items-center justify-between gap-3">
                <span>Analytics</span>
                <span className={`pill ${settings.googleAnalyticsId ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"}`}>
                  {settings.googleAnalyticsId || "non configuré"}
                </span>
              </li>
              <li className="flex items-center justify-between gap-3">
                <span>Tag Manager</span>
                <span className={`pill ${settings.googleTagManagerId ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"}`}>
                  {settings.googleTagManagerId || "non configuré"}
                </span>
              </li>
              <li className="flex items-center justify-between gap-3">
                <span>Search Console</span>
                <span className={`pill ${settings.googleSiteVerification ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"}`}>
                  {settings.googleSiteVerification ? "vérifiée" : "non configurée"}
                </span>
              </li>
            </ul>
          </section>

          <button className="btn-primary w-full py-3">Enregistrer les paramètres Google</button>
        </div>
      </form>
    </AdminShell>
  );
}
