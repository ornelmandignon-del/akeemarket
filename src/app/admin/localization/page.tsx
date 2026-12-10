import { AdminShell } from "@/components/admin-shell";
import { LOCALES } from "@/lib/i18n-shared";

export const metadata = { title: "Langues & devises" };

const currencies = [
  { code: "EUR", symbol: "€", rate: 1, label: "Euro" },
  { code: "USD", symbol: "$", rate: 1.08, label: "Dollar américain" },
  { code: "GBP", symbol: "£", rate: 0.85, label: "Livre sterling" },
  { code: "XOF", symbol: "CFA", rate: 655.957, label: "Franc CFA" },
  { code: "MAD", symbol: "DH", rate: 10.8, label: "Dirham marocain" },
];

export default function LocalizationPage() {
  return (
    <AdminShell title="Langues & devises" subtitle="Configuration i18n et multi-devises.">
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-heading text-sm font-bold">Langues actives</h2>
          <ul className="mt-3 space-y-2">
            {LOCALES.map((l) => (
              <li key={l.code} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-800">
                <span>{l.label} <span className="text-xs text-slate-400">({l.code})</span></span>
                <span className="pill bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">activée</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[11px] text-slate-500">Les traductions se trouvent dans <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">src/lib/i18n.ts</code>. Le sélecteur est disponible dans l&apos;en-tête.</p>
        </section>

        <section className="card p-5">
          <h2 className="font-heading text-sm font-bold">Devises</h2>
          <table className="table-base mt-3">
            <thead><tr><th>Code</th><th>Libellé</th><th>Taux</th><th>Statut</th></tr></thead>
            <tbody>
              {currencies.map((c) => (
                <tr key={c.code}>
                  <td className="font-mono text-xs">{c.code} {c.symbol}</td>
                  <td className="text-xs">{c.label}</td>
                  <td className="text-xs">{c.rate}</td>
                  <td className="text-xs">{c.code === "EUR" ? <span className="pill bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200">par défaut</span> : <span className="pill bg-slate-100 text-slate-600 dark:bg-slate-800">actif</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-[11px] text-slate-500">Prix affichés en EUR. La conversion multi-devises est branchable via AKEE_DEFAULT_CURRENCY.</p>
        </section>
      </div>
    </AdminShell>
  );
}
