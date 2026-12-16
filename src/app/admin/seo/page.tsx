import { AdminShell } from "@/components/admin-shell";
import { Alert } from "@/components/ui";
import { saveSeoAction } from "@/app/actions/admin";
import { getSiteSettings } from "@/lib/site-settings";

export const metadata = { title: "SEO" };

export default async function AdminSeoPage({ searchParams }: { searchParams: { saved?: string } }) {
  const settings = await getSiteSettings();

  return (
    <AdminShell title="Référencement (SEO)" subtitle="Titre, description, image de partage et indexation.">
      {searchParams.saved && <div className="mb-4"><Alert tone="success">Paramètres SEO enregistrés.</Alert></div>}

      <form action={saveSeoAction} className="grid gap-5 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-heading text-sm font-bold">Balises principales</h2>
          <div className="mt-3 space-y-3">
            <div>
              <label className="label" htmlFor="seoTitle">Titre SEO</label>
              <input id="seoTitle" name="seoTitle" className="input" defaultValue={settings.seoTitle} />
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Les pages ajoutent leur propre titre après « | {settings.siteName} ».</p>
            </div>
            <div>
              <label className="label" htmlFor="seoDescription">Description (160 caractères conseillés)</label>
              <textarea id="seoDescription" name="seoDescription" rows={3} className="input" defaultValue={settings.seoDescription} />
            </div>
            <div>
              <label className="label" htmlFor="seoKeywords">Mots-clés (séparés par des virgules)</label>
              <input id="seoKeywords" name="seoKeywords" className="input" defaultValue={settings.seoKeywords} />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="robotsIndex" defaultChecked={settings.robotsIndex !== "false"} className="h-4 w-4 rounded border-slate-300" />
              Autoriser l&apos;indexation par les moteurs de recherche
            </label>
          </div>
        </section>

        <div className="space-y-5">
          <section className="card p-5">
            <h2 className="font-heading text-sm font-bold">Image de partage</h2>
            {settings.ogImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={settings.ogImage} alt="" className="mt-3 h-28 w-full rounded-lg border border-slate-200 object-cover dark:border-slate-800" />
            ) : (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">Aucune image. Le partage utilise les valeurs par défaut.</p>
            )}
            <div className="mt-3">
              <label className="label" htmlFor="ogImageFile">Téléverser une image (1200 × 630 conseillé)</label>
              <input id="ogImageFile" name="ogImageFile" type="file" accept="image/png,image/jpeg,image/webp" className="input !py-2" />
            </div>
            <div className="mt-3">
              <label className="label" htmlFor="ogImage">Ou une URL</label>
              <input id="ogImage" name="ogImage" className="input" defaultValue={settings.ogImage} placeholder="https://…" />
            </div>
            <label className="mt-3 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <input type="checkbox" name="clearOgImage" className="h-4 w-4 rounded border-slate-300" />
              Supprimer l&apos;image de partage
            </label>
          </section>

          <section className="card p-5">
            <h2 className="font-heading text-sm font-bold">Aperçu Google</h2>
            <div className="mt-3 rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              <p className="text-[11px] text-slate-500">https://akeemarket.com</p>
              <p className="mt-0.5 line-clamp-2 text-[15px] text-[#1a0dab] dark:text-blue-400">{settings.seoTitle}</p>
              <p className="mt-0.5 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">{settings.seoDescription}</p>
            </div>
            <p className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
              Le plan du site est servi sur <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">/sitemap.xml</code>.
            </p>
          </section>

          <button className="btn-primary w-full py-3">Enregistrer le SEO</button>
        </div>
      </form>
    </AdminShell>
  );
}
