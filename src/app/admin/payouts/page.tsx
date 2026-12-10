import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/admin-shell";
import { Alert, StatusPill } from "@/components/ui";
import { updatePayoutStatusAction } from "@/app/actions/admin";
import { formatPrice, dateLabel } from "@/lib/utils";

export const metadata = { title: "Retraits vendeurs" };

const STATUSES = ["REQUESTED", "VALIDATED", "PAID", "REJECTED"];
const LABELS: Record<string, string> = {
  REQUESTED: "Demandé",
  VALIDATED: "Validé",
  PAID: "Payé",
  REJECTED: "Rejeté",
};

export default async function AdminPayoutsPage(
  props: { searchParams: Promise<{ status?: string; saved?: string; error?: string }> }
) {
  const searchParams = await props.searchParams;
  const payouts = await prisma.transaction.findMany({
    where: { type: "PAYOUT", ...(searchParams.status ? { status: searchParams.status } : {}) },
    include: { wallet: { include: { vendor: { include: { user: true } } } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <AdminShell title="Retraits vendeurs" subtitle={`${payouts.length} demande(s)`}>
      {searchParams.saved && <div className="mb-4"><Alert tone="success">Statut du retrait mis à jour.</Alert></div>}
      {searchParams.error && <div className="mb-4"><Alert tone="error">Action impossible.</Alert></div>}
      <form method="get" className="mb-4 flex gap-2">
        <select name="status" defaultValue={searchParams.status ?? ""} className="input max-w-[200px]" aria-label="Filtrer par statut">
          <option value="">Tous les statuts</option>
          {STATUSES.map((s) => <option key={s} value={s}>{LABELS[s]}</option>)}
        </select>
        <button className="btn-outline">Filtrer</button>
      </form>

      <div className="card overflow-x-auto [&_td]:!px-3 [&_th]:!px-3">
        <table className="table-base">
          <thead><tr><th>Vendeur</th><th>Date</th><th>Montant</th><th>Statut</th><th>Changer</th></tr></thead>
          <tbody>
            {payouts.map((p) => (
              <tr key={p.id}>
                <td className="text-xs">
                  <p>{p.wallet.vendor.shopName}</p>
                  <p className="text-slate-500">{p.wallet.vendor.user.email}</p>
                </td>
                <td className="text-xs text-slate-500">{dateLabel(p.createdAt)}</td>
                <td className="text-xs font-semibold">{formatPrice(Math.abs(p.amount))}</td>
                <td><StatusPill status={p.status} /></td>
                <td>
                  <form action={updatePayoutStatusAction} className="flex items-center gap-1.5">
                    <input type="hidden" name="id" value={p.id} />
                    <select name="status" defaultValue={p.status} className="input !w-28 !py-1 !text-[11px]" aria-label="Statut du retrait">
                      {STATUSES.map((s) => <option key={s} value={s}>{LABELS[s]}</option>)}
                    </select>
                    <button className="btn-outline !px-2 !py-1 !text-[11px]">OK</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}