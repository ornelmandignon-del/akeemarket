import { prisma } from "@/lib/prisma";
import { VendorShell, getVendorContext } from "@/components/vendor-shell";
import { Alert, EmptyState, StatusPill } from "@/components/ui";
import { updateOrderItemStatusAction } from "@/app/actions/vendor";
import { formatPrice, dateLabel, parseJson, ORDER_STATUS_LABELS } from "@/lib/utils";

export const metadata = { title: "Commandes vendeur" };

const NEXT_STATUS = ["PREPARING", "SHIPPED", "DELIVERED", "CANCELLED"];

export default async function VendorOrdersPage(
  props: { searchParams: Promise<{ saved?: string; status?: string; error?: string }> }
) {
  const searchParams = await props.searchParams;
  const { vendor } = await getVendorContext();
  const items = await prisma.orderItem.findMany({
    where: { vendorId: vendor.id, ...(searchParams.status ? { status: searchParams.status } : {}) },
    include: { order: { include: { user: true } } },
    orderBy: { order: { createdAt: "desc" } },
  });

  const grouped = new Map<string, typeof items>();
  for (const it of items) {
    const arr = grouped.get(it.orderId) ?? [];
    arr.push(it);
    grouped.set(it.orderId, arr);
  }

  return (
    <VendorShell title="Commandes" subtitle={`${grouped.size} commande(s) contenant vos produits`}>
      {searchParams.saved && <div className="mb-4"><Alert tone="success">Statut mis à jour. Le client a été notifié.</Alert></div>}
      {searchParams.error === "partage" ? (
        <div className="mb-4"><Alert tone="error">Action refusée : cette commande contient des articles d&apos;un autre vendeur. Annulation ou livraison : contactez le support.</Alert></div>
      ) : searchParams.error ? (
        <div className="mb-4"><Alert tone="error">Action refusée : cette commande ne contient aucun de vos articles, ou elle est déjà clôturée.</Alert></div>
      ) : null}

      {grouped.size === 0 ? (
        <EmptyState title="Aucune commande" description="Les commandes contenant vos produits apparaîtront ici." />
      ) : (
        <div className="space-y-4">
          {[...grouped.entries()].map(([orderId, orderItems]) => {
            const order = orderItems[0].order;
            const address = parseJson<Record<string, string>>(order.shippingAddress, {});
            const vendorTotal = orderItems.reduce((s, i) => s + i.price * i.qty, 0);
            return (
              <article key={orderId} className="card overflow-hidden">
                <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                  <div>
                    <p className="font-mono text-sm font-bold">{order.number}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{dateLabel(order.createdAt)} · {order.user.name} · {address.city}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusPill status={order.status} order />
                    <span className="text-sm font-bold">{formatPrice(vendorTotal)}</span>
                  </div>
                </header>
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {orderItems.map((it) => (
                    <li key={it.id} className="flex items-center gap-3 px-4 py-2.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={it.productImage ?? ""} alt="" className="h-10 w-10 rounded-lg object-cover" />
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 text-sm">{it.productName}</p>
                        <p className="text-[11px] text-slate-500">×{it.qty} · commission {formatPrice(it.commission)}</p>
                      </div>
                      <StatusPill status={it.status} order />
                      <p className="text-sm font-semibold">{formatPrice(it.price * it.qty)}</p>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap items-end gap-3 border-t border-slate-100 px-4 py-3 dark:border-slate-800">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    <p className="font-semibold text-slate-700 dark:text-slate-300">Livrer à</p>
                    <p>{address.fullName} · {address.line1}, {address.postalCode} {address.city}</p>
                    <p>{address.phone}</p>
                  </div>
                  {order.status === "CANCELLED" || order.status === "REFUNDED" ? (
                    <p className="ml-auto text-xs text-slate-500 dark:text-slate-400">Commande clôturée : plus aucune modification possible.</p>
                  ) : (
                  <form action={updateOrderItemStatusAction} className="ml-auto flex flex-wrap items-end gap-2">
                    <input type="hidden" name="orderId" value={orderId} />
                    <div>
                      <label className="label !mb-1 !text-[11px]" htmlFor={`st-${orderId}`}>Nouveau statut</label>
                      <select id={`st-${orderId}`} name="status" className="input !py-1.5 !text-xs" defaultValue={order.status}>
                        {NEXT_STATUS.map((s) => <option key={s} value={s}>{ORDER_STATUS_LABELS[s] ?? s}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="label !mb-1 !text-[11px]" htmlFor={`tr-${orderId}`}>Suivi</label>
                      <input id={`tr-${orderId}`} name="tracking" className="input !py-1.5 !text-xs" placeholder="AKEE-FR-…" defaultValue={order.trackingNumber ?? ""} />
                    </div>
                    <div>
                      <label className="label !mb-1 !text-[11px]" htmlFor={`ca-${orderId}`}>Transporteur</label>
                      <input id={`ca-${orderId}`} name="carrier" className="input !w-28 !py-1.5 !text-xs" placeholder="DHL" defaultValue={order.carrier ?? ""} />
                    </div>
                    <button className="btn-dark !py-1.5 !text-xs">Mettre à jour</button>
                  </form>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </VendorShell>
  );
}
