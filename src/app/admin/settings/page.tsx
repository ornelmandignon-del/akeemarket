import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/admin-shell";
import { Alert } from "@/components/ui";
import { saveSettingsAction } from "@/app/actions/admin";

export const metadata = { title: "Paramètres" };

export default async function AdminSettingsPage(props: { searchParams: Promise<{ saved?: string }> }) {
  const searchParams = await props.searchParams;
  const rows = await prisma.setting.findMany();
  const settings = Object.fromEntries(rows.map((r) => [r.key, r.value]));

  return (
    <AdminShell title="Paramètres" subtitle="Commission, taxes, SEO et emails transactionnels.">
      {searchParams.saved && <div className="mb-4"><Alert tone="success">Paramètres enregistrés.</Alert></div>}

      <form action={saveSettingsAction} className="grid gap-5 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-heading text-sm font-bold">Général</h2>
          <div className="mt-3 space-y-3">
            <div>
              <label className="label" htmlFor="siteName">Nom du site</label>
              <input id="siteName" name="siteName" className="input" defaultValue={settings.siteName ?? "Akeemarket"} />
            </div>
            <div>
              <label className="label" htmlFor="tagline">Slogan</label>
              <input id="tagline" name="tagline" className="input" defaultValue={settings.tagline ?? "Achetez malin, vendez librement"} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="defaultCurrency">Devise par défaut</label>
                <select id="defaultCurrency" name="defaultCurrency" className="input" defaultValue={settings.defaultCurrency ?? "EUR"}>
                  {["EUR", "USD", "GBP", "XOF", "MAD"].map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="taxRate">TVA (%)</label>
                <input id="taxRate" name="taxRate" type="number" step="0.1" className="input" defaultValue={settings.taxRate ?? "20"} />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="supportEmail">Email support</label>
              <input id="supportEmail" name="supportEmail" type="email" className="input" defaultValue={settings.supportEmail ?? "support@akeemarket.com"} />
            </div>
          </div>
        </section>

        <div className="space-y-5">
          <section className="card p-5">
            <h2 className="font-heading text-sm font-bold">Commissions</h2>
            <div className="mt-3">
              <label className="label" htmlFor="defaultCommission">Commission globale (%)</label>
              <input id="defaultCommission" name="defaultCommission" type="number" min="0" max="50" step="0.5" className="input" defaultValue={settings.defaultCommission ?? "10"} />
              <p className="mt-1 text-[11px] text-slate-500">Appliquée aux vendeurs actuellement à 10 %. Les taux personnalisés sont conservés.</p>
            </div>
          </section>

          <section className="card p-5">
            <h2 className="font-heading text-sm font-bold">Emails & SEO</h2>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              SMTP/Resend se configure via <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">AKEE_RESEND_API_KEY</code>. Les métadonnées SEO sont générées par page, le sitemap est disponible sur <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">/sitemap.xml</code>.
            </p>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Sauvegardes : <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">npm run db:seed</code> réinitialise les données de démo.</p>
          </section>

          <button className="btn-primary w-full py-3">Enregistrer les paramètres</button>
        </div>
      </form>
    </AdminShell>
  );
}
