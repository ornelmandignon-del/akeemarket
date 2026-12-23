import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/admin-shell";
import { Alert } from "@/components/ui";
import { saveSettingsAction } from "@/app/actions/admin";
import { SITE_SETTING_DEFAULTS } from "@/lib/site-settings";

export const metadata = { title: "Paramètres" };

export default async function AdminSettingsPage(props: { searchParams: Promise<{ saved?: string }> }) {
  const searchParams = await props.searchParams;
  const rows = await prisma.setting.findMany();
  const settings = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  // On ne renvoie jamais la clé Resend dans la page : on indique seulement d'où elle vient.
  const hasStoredKey = (settings.resendApiKey ?? "").trim() !== "";
  const hasEnvKey = (process.env.AKEE_RESEND_API_KEY ?? "").trim() !== "";
  const mailStatus = hasStoredKey
    ? "Clé Resend enregistrée dans l'admin : les emails partent réellement."
    : hasEnvKey
      ? "Clé Resend fournie par la variable d'environnement AKEE_RESEND_API_KEY. Saisissez une clé ici pour la remplacer."
      : "Aucune clé Resend : les emails sont écrits dans le journal du serveur (mode démo).";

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
            <h2 className="font-heading text-sm font-bold">Virement bancaire</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Seul moyen de paiement proposé à la commande. Ces coordonnées sont stockées sur le serveur et affichées à l&apos;acheteur après sa commande.
            </p>
            <div className="mt-3 space-y-3">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="bankTransferEnabled" defaultChecked={(settings.bankTransferEnabled ?? SITE_SETTING_DEFAULTS.bankTransferEnabled) === "true"} className="h-4 w-4" />
                Proposer le virement bancaire à la commande
              </label>
              <div>
                <label className="label" htmlFor="bankAccountHolder">Titulaire du compte</label>
                <input id="bankAccountHolder" name="bankAccountHolder" className="input" defaultValue={settings.bankAccountHolder ?? SITE_SETTING_DEFAULTS.bankAccountHolder} />
              </div>
              <div>
                <label className="label" htmlFor="bankName">Banque</label>
                <input id="bankName" name="bankName" className="input" defaultValue={settings.bankName ?? SITE_SETTING_DEFAULTS.bankName} />
              </div>
              <div>
                <label className="label" htmlFor="bankIban">IBAN</label>
                <input id="bankIban" name="bankIban" className="input font-mono" defaultValue={settings.bankIban ?? SITE_SETTING_DEFAULTS.bankIban} placeholder="FR76 3000 6000 …" />
              </div>
              <div>
                <label className="label" htmlFor="bankBic">BIC</label>
                <input id="bankBic" name="bankBic" className="input font-mono" defaultValue={settings.bankBic ?? SITE_SETTING_DEFAULTS.bankBic} placeholder="BNPAFRPP" />
              </div>
              <div>
                <label className="label" htmlFor="bankTransferInstructions">Instructions pour l&apos;acheteur</label>
                <textarea id="bankTransferInstructions" name="bankTransferInstructions" rows={2} className="input" defaultValue={settings.bankTransferInstructions ?? SITE_SETTING_DEFAULTS.bankTransferInstructions} />
              </div>
            </div>
          </section>

          <section className="card p-5">
            <h2 className="font-heading text-sm font-bold">Emails d&apos;envoi (Resend)</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{mailStatus}</p>
            <div className="mt-3 space-y-3">
              <div>
                <label className="label" htmlFor="resendApiKey">Clé API Resend</label>
                <input
                  id="resendApiKey"
                  name="resendApiKey"
                  type="password"
                  autoComplete="off"
                  className="input font-mono"
                  placeholder={hasStoredKey ? "Clé enregistrée — laisser vide pour la garder" : "re_…"}
                />
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-500">
                  La clé est stockée en base et n&apos;est jamais réaffichée.
                </p>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="clearResendApiKey" className="h-4 w-4" />
                Effacer la clé enregistrée dans l&apos;admin
              </label>
              <div>
                <label className="label" htmlFor="mailFrom">Expéditeur (From)</label>
                <input
                  id="mailFrom"
                  name="mailFrom"
                  className="input"
                  defaultValue={settings.mailFrom ?? ""}
                  placeholder="Akeemarket <no-reply@akeemarket.com>"
                />
              </div>
            </div>
          </section>

          <section className="card p-5">
            <h2 className="font-heading text-sm font-bold">SEO</h2>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Les métadonnées SEO sont générées par page, le sitemap est disponible sur <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">/sitemap.xml</code>.
            </p>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Sauvegardes : <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">npm run db:seed</code> réinitialise les données de démo.</p>
          </section>

          <button className="btn-primary w-full py-3">Enregistrer les paramètres</button>
        </div>
      </form>
    </AdminShell>
  );
}
