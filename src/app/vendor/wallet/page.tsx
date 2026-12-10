import { ArrowDownToLine, Wallet } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { VendorShell, getVendorContext } from "@/components/vendor-shell";
import { StatCard } from "@/components/dashboard/shell";
import { Alert, EmptyState, StatusPill } from "@/components/ui";
import { requestPayoutAction } from "@/app/actions/vendor";
import { formatPrice, dateLabel } from "@/lib/utils";

export const metadata = { title: "Finances" };

export default async function VendorWalletPage(props: { searchParams: Promise<{ payout?: string; error?: string }> }) {
  const searchParams = await props.searchParams;
  const { vendor } = await getVendorContext();
  const wallet = await prisma.wallet.findUnique({ where: { vendorId: vendor.id }, include: { transactions: { orderBy: { createdAt: "desc" } } } });
  const paid = wallet?.transactions.filter((t) => t.type === "SALE").reduce((s, t) => s + t.amount, 0) ?? 0;
  const payouts = wallet?.transactions.filter((t) => t.type === "PAYOUT").reduce((s, t) => s + Math.abs(t.amount), 0) ?? 0;

  return (
    <VendorShell title="Finances" subtitle="Portefeuille, commissions et demandes de retrait.">
      {searchParams.payout && <div className="mb-4"><Alert tone="success">Demande de retrait envoyée. Versement sous 7 jours ouvrés.</Alert></div>}
      {searchParams.error && <div className="mb-4"><Alert>Montant invalide : vérifiez votre solde disponible.</Alert></div>}

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Solde disponible" value={formatPrice(wallet?.balance ?? 0)} sub="retirable maintenant" tone="success" />
        <StatCard label="En attente" value={formatPrice(wallet?.pending ?? 0)} sub="retraits en cours" tone="action" />
        <StatCard label="Net des ventes" value={formatPrice(paid)} sub={`${formatPrice(payouts)} déjà versés`} tone="neutral" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_340px]">
        <section className="card overflow-hidden">
          <header className="border-b border-slate-100 px-4 py-3 dark:border-slate-800">
            <h2 className="flex items-center gap-2 font-heading text-sm font-bold"><Wallet className="h-4 w-4" /> Historique des transactions</h2>
          </header>
          {!wallet?.transactions.length ? (
            <div className="p-4"><EmptyState title="Aucune transaction" description="Les ventes apparaîtront ici après le paiement d'une commande." /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead><tr><th>Date</th><th>Libellé</th><th>Type</th><th>Statut</th><th className="text-right">Montant</th></tr></thead>
                <tbody>
                  {wallet.transactions.map((t) => (
                    <tr key={t.id}>
                      <td className="text-xs text-slate-500">{dateLabel(t.createdAt)}</td>
                      <td className="text-sm">{t.label}</td>
                      <td className="text-xs">{t.type}</td>
                      <td><StatusPill status={t.status} /></td>
                      <td className={`text-right font-semibold ${t.amount < 0 ? "text-slate-500" : "text-success-600 dark:text-success-300"}`}>{formatPrice(t.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <aside className="space-y-4">
          <div className="card p-5">
            <h2 className="flex items-center gap-2 font-heading text-sm font-bold"><ArrowDownToLine className="h-4 w-4" /> Demander un retrait</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Versement sur l&apos;IBAN enregistré. Minimum 20 €, délai 7 jours ouvrés.</p>
            <form action={requestPayoutAction} className="mt-3 space-y-3">
              <div>
                <label className="label" htmlFor="amount">Montant (€)</label>
                <input id="amount" name="amount" type="number" min="20" step="0.01" max={wallet?.balance ?? 0} required className="input" placeholder="50.00" />
              </div>
              <button className="btn-primary w-full" disabled={(wallet?.balance ?? 0) < 20}>Envoyer la demande</button>
            </form>
          </div>

          <div className="card p-5 text-xs">
            <p className="font-semibold text-slate-700 dark:text-slate-300">Commissions</p>
            <dl className="mt-2 space-y-1.5 text-slate-500 dark:text-slate-400">
              <div className="flex justify-between"><dt>Commission Akeemarket</dt><dd className="font-semibold text-ink dark:text-white">{vendor.commission} %</dd></div>
              <div className="flex justify-between"><dt>Formule</dt><dd>{vendor.plan}</dd></div>
              <div className="flex justify-between"><dt>IBAN</dt><dd className="font-mono">{vendor.iban ? `•••• ${vendor.iban.slice(-4)}` : "non renseigné"}</dd></div>
              <div className="flex justify-between"><dt>Devise</dt><dd>{wallet?.currency ?? "EUR"}</dd></div>
            </dl>
          </div>
        </aside>
      </div>
    </VendorShell>
  );
}
