import { AdminShell } from "@/components/admin-shell";
import { Alert } from "@/components/ui";
import { PwaInstall } from "@/components/pwa-install";
import { saveAppearanceAction } from "@/app/actions/admin";
import { getSiteSettings } from "@/lib/site-settings";

export const metadata = { title: "Apparence & PWA" };

export default async function AdminAppearancePage({ searchParams }: { searchParams: { saved?: string; error?: string } }) {
  const settings = await getSiteSettings();

  return (
    <AdminShell title="Apparence & PWA" subtitle="Favicon, nom, couleur et installateurs de la plateforme.">
      {searchParams.saved && <div className="mb-4"><Alert tone="success">Apparence enregistrée.</Alert></div>}

      <form action={saveAppearanceAction} className="grid gap-5 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-heading text-sm font-bold">Favicon et identité</h2>
          <div className="mt-3 flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={settings.favicon} alt="" className="h-12 w-12 shrink-0 rounded-xl border border-slate-200 bg-white object-contain p-1 dark:border-slate-700" />
            <div className="min-w-0">
              <p className="text-xs font-semibold">Favicon actuel</p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{settings.favicon}</p>
            </div>
          </div>

          <div className="mt-4">
            <label className="label" htmlFor="faviconFile">Nouveau favicon (PNG, SVG, JPG, WebP — 3 Mo max)</label>
            <input id="faviconFile" name="faviconFile" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml,image/x-icon" className="input !py-2" />
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Ce fichier devient l&apos;icône du navigateur et le logo des deux installateurs.
            </p>
          </div>

          <div className="mt-3">
            <label className="label" htmlFor="favicon">Ou une URL de favicon</label>
            <input id="favicon" name="favicon" className="input" defaultValue={settings.favicon} />
          </div>

          <div className="mt-3 space-y-3">
            <div>
              <label className="label" htmlFor="siteName">Nom du site</label>
              <input id="siteName" name="siteName" className="input" defaultValue={settings.siteName} />
            </div>
            <div>
              <label className="label" htmlFor="tagline">Slogan</label>
              <input id="tagline" name="tagline" className="input" defaultValue={settings.tagline} />
            </div>
            <div>
              <label className="label" htmlFor="themeColor">Couleur du thème (hex)</label>
              <div className="flex items-center gap-2">
                <span className="h-9 w-9 shrink-0 rounded-lg border border-slate-200 dark:border-slate-700" style={{ background: settings.themeColor }} />
                <input id="themeColor" name="themeColor" className="input font-mono" defaultValue={settings.themeColor} placeholder="#0F4C81" />
              </div>
            </div>
          </div>
        </section>

        <section className="card p-5">
          <h2 className="font-heading text-sm font-bold">Applications installables</h2>
          <div className="mt-3 space-y-3">
            <div>
              <label className="label" htmlFor="pwaName">Nom de l&apos;application site</label>
              <input id="pwaName" name="pwaName" className="input" defaultValue={settings.pwaName} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="pwaShortName">Nom court (12 max)</label>
                <input id="pwaShortName" name="pwaShortName" maxLength={12} className="input" defaultValue={settings.pwaShortName} />
              </div>
              <div>
                <label className="label" htmlFor="pwaDescription">Description</label>
                <input id="pwaDescription" name="pwaDescription" className="input" defaultValue={settings.pwaDescription} />
              </div>
            </div>
            <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
              <div>
                <label className="label" htmlFor="adminPwaName">Nom de l&apos;application admin</label>
                <input id="adminPwaName" name="adminPwaName" className="input" defaultValue={settings.adminPwaName} />
              </div>
              <div className="mt-3">
                <label className="label" htmlFor="adminPwaShortName">Nom court admin (12 max)</label>
                <input id="adminPwaShortName" name="adminPwaShortName" maxLength={12} className="input" defaultValue={settings.adminPwaShortName} />
              </div>
            </div>
          </div>

          <button className="btn-primary mt-5 w-full py-3">Enregistrer l&apos;apparence</button>
        </section>
      </form>

      <section className="card mt-5 p-5">
        <h2 className="font-heading text-sm font-bold">Installateurs</h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Deux applications séparées : une pour la boutique et le compte client, une pour l&apos;administration.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <p className="text-sm font-semibold">Site et espace client</p>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Le client installe l&apos;application, puis se connecte à son compte.</p>
            <PwaInstall variant="site" className="mt-2" />
          </div>
          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <p className="text-sm font-semibold">Administration</p>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Application séparée, ouverte sur le tableau de bord admin.</p>
            <PwaInstall variant="admin" className="mt-2" />
          </div>
        </div>
        <p className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
          Le service worker et l&apos;invite d&apos;installation s&apos;activent sur la version de production (<code className="rounded bg-slate-100 px-1 dark:bg-slate-800">npm run build</code> puis <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">npm start</code>).
        </p>
      </section>
    </AdminShell>
  );
}
