import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/admin-shell";
import { Alert, StatusPill } from "@/components/ui";
import { updateOrderStatusAction } from "@/app/actions/admin";
import { formatPrice, dateLabel, PAYMENT_SHORT, PAYMENT_STATUS_LABELS, ORDER_STATUS_LABELS } from "@/lib/utils";

export const metadata = { title: "Commandes" };

const STATUSES = ["PENDING", "PAID", "PREPARING", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"];

export default async function AdminOrdersPage(props: { searchParams: Promise<{ status?: string; saved?: string }> }) {
  const searchParams = await props.searchParams;
  const orders = await prisma.order.findMany({
    where: searchParams.status ? { status: searchParams.status } : {},
    include: { user: true, items: true },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const total = orders.reduce((s, o) => s + o.total, 0);

  return (
    <AdminShell title="Commandes globales" subtitle={`${orders.length} commande(s) · ${formatPrice(total)}`}>
      {searchParams.saved && <div className="mb-4"><Alert tone="success">Statut de la commande mis à jour.</Alert></div>}
      <form method="get" className="mb-4 flex gap-2">
        <select name="status" defaultValue={searchParams.status ?? ""} className="input max-w-[200px]" aria-label="Filtrer par statut">
          <option value="">Tous les statuts</option>
          {STATUSES.map((s) => <option key={s} value={s}>{ORDER_STATUS_LABELS[s] ?? s}</option>)}
        </select>
        <button className="btn-outline">Filtrer</button>
      </form>

      <div className="card overflow-x-auto [&_td]:!px-3 [&_th]:!px-3">
        <table className="table-base">
          <thead><tr><th>Commande</th><th>Client</th><th>Date</th><th>Paiement</th><th>Total</th><th>Suivi</th><th>Statut</th><th>Changer</th></tr></thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td className="font-mono text-xs">{o.number}</td>
                <td className="text-xs">
                  <p>{o.user.name}</p>
                  <p className="text-slate-500">{o.user.email}</p>
                </td>
                <td className="text-xs text-slate-500">{dateLabel(o.createdAt)}</td>
                <td className="text-xs">{PAYMENT_SHORT[o.paymentMethod] ?? o.paymentMethod} · {PAYMENT_STATUS_LABELS[o.paymentStatus] ?? o.paymentStatus}</td>
                <td className="text-xs font-semibold">{formatPrice(o.total)}</td>
                <td className="text-xs text-slate-500">
                  {o.trackingNumber ? (
                    <span>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">{o.carrier ?? "Transporteur"}</span>
                      <span className="block font-mono text-[11px]">{o.trackingNumber}</span>
                    </span>
                  ) : (
                    "—"
                  )}
                </td>
                <td><StatusPill status={o.status} order /></td>
                <td>
                  <form action={updateOrderStatusAction} className="flex items-center gap-1.5">
                    <input type="hidden" name="id" value={o.id} />
                    <select name="status" defaultValue={o.status} className="input !w-28 !py-1 !text-[11px]" aria-label={`Statut de ${o.number}`}>
                      {STATUSES.map((s) => <option key={s} value={s}>{ORDER_STATUS_LABELS[s] ?? s}</option>)}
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
