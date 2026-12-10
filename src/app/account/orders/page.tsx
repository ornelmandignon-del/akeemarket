import Link from "next/link";
import { Package } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { AccountShell } from "@/components/account-shell";
import { EmptyState, StatusPill } from "@/components/ui";
import { formatPrice, dateLabel, PAYMENT_SHORT } from "@/lib/utils";

export const metadata = { title: "Mes commandes" };

const FILTERS = [
  { key: "", label: "Toutes" },
  { key: "PENDING", label: "En attente" },
  { key: "PAID", label: "Payées" },
  { key: "SHIPPED", label: "Expédiées" },
  { key: "DELIVERED", label: "Livrées" },
];

export default async function OrdersPage(props: { searchParams: Promise<{ status?: string }> }) {
  const searchParams = await props.searchParams;
  const session = await requireUser(undefined, "/account/orders");
  const orders = await prisma.order.findMany({
    where: { userId: session.id, ...(searchParams.status ? { status: searchParams.status } : {}) },
    include: { items: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <AccountShell title="Mes commandes" subtitle={`${orders.length} commande(s)`}>
      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={f.key ? `/account/orders?status=${f.key}` : "/account/orders"}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${(searchParams.status ?? "") === f.key ? "bg-brand-600 text-white" : "border border-slate-300 text-slate-600 hover:border-brand-400 dark:border-slate-700 dark:text-slate-300"}`}
          >
            {f.label}
          </Link>
        ))}
      </div>

      {orders.length === 0 ? (
        <EmptyState icon={<Package className="h-6 w-6" />} title="Aucune commande" description="Vos commandes apparaîtront ici avec leur suivi." action={<Link href="/products" className="btn-primary">Découvrir le catalogue</Link>} />
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <article key={o.id} className="card overflow-hidden">
              <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                <div>
                  <p className="font-mono text-sm font-bold">{o.number}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Passée le {dateLabel(o.createdAt)} · {PAYMENT_SHORT[o.paymentMethod] ?? o.paymentMethod}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusPill status={o.status} order />
                  <span className="text-sm font-bold">{formatPrice(o.total)}</span>
                </div>
              </header>
              <div className="flex flex-wrap items-center gap-4 px-4 py-3">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="flex -space-x-2">
                    {o.items.slice(0, 3).map((it) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={it.id} src={it.productImage ?? ""} alt="" className="h-10 w-10 rounded-lg border border-white object-cover dark:border-slate-900" />
                    ))}
                  </div>
                  <p className="min-w-0 truncate text-xs text-slate-600 dark:text-slate-400">{o.items.map((i) => i.productName).join(", ")}</p>
                </div>
                <div className="flex gap-2">
                  <Link href={`/account/orders/${o.id}`} className="btn-outline !px-3 !py-1.5 !text-xs">Détails</Link>
                  <Link href={`/account/orders/${o.id}/invoice`} className="btn-dark !px-3 !py-1.5 !text-xs">Facture</Link>
                </div>
              </div>
              {o.trackingNumber && (
                <p className="border-t border-slate-100 px-4 py-2 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  Suivi {o.carrier} : <span className="font-mono font-semibold">{o.trackingNumber}</span>
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </AccountShell>
  );
}
