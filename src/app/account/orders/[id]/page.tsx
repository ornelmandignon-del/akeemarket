import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Download, MapPin, Package, Truck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { AccountShell } from "@/components/account-shell";
import { Alert, StatusPill } from "@/components/ui";
import { requestReturnAction } from "@/app/actions/account";
import { BankTransferDetails } from "@/components/bank-transfer-details";
import { formatPrice, parseJson, ORDER_STEPS, ORDER_STEPS as steps, dateLabel, PAYMENT_LABELS, ORDER_STATUS_LABELS } from "@/lib/utils";

export default async function OrderDetailPage(
  props: { params: Promise<{ id: string }>; searchParams: Promise<{ return?: string }> }
) {
  const searchParams = await props.searchParams;
  const params = await props.params;
  const session = await requireUser(undefined, `/account/orders/${params.id}`);
  const order = await prisma.order.findFirst({
    where: { id: params.id, userId: session.id },
    include: { items: { include: { vendor: true } } },
  });
  if (!order) notFound();

  const address = parseJson<Record<string, string>>(order.shippingAddress, {});
  const idx = steps.indexOf(order.status as (typeof steps)[number]);
  const vendors = [...new Set(order.items.map((i) => i.vendor.shopName))];

  return (
    <AccountShell title={`Commande ${order.number}`} subtitle={`${dateLabel(order.createdAt)} · ${PAYMENT_LABELS[order.paymentMethod] ?? order.paymentMethod}`}>
      <Link href="/account/orders" className="mb-4 inline-block text-sm text-brand-600 hover:underline dark:text-brand-300">← Toutes mes commandes</Link>
      {searchParams.return === "ok" && <div className="mb-4"><Alert tone="success">Demande de retour enregistrée. Notre équipe vous contacte sous 24 h.</Alert></div>}

      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-heading text-sm font-bold"><Truck className="h-4 w-4" /> Suivi de livraison</h2>
          <StatusPill status={order.status} order />
        </div>
        {order.status === "CANCELLED" || order.status === "REFUNDED" ? (
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">Cette commande est {order.status === "REFUNDED" ? "remboursée" : "annulée"}.</p>
        ) : (
          <ol className="mt-5 grid grid-cols-5 gap-1">
            {ORDER_STEPS.map((s, i) => (
              <li key={s} className="text-center">
                <div className="flex items-center">
                  <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-[11px] font-bold ${i <= idx ? "bg-success-400 text-white" : "bg-slate-200 text-slate-500 dark:bg-slate-800"}`}>
                    {i <= idx ? <Check className="h-3.5 w-3.5" /> : i + 1}
                  </span>
                  {i < ORDER_STEPS.length - 1 && <span className={`h-0.5 flex-1 ${i < idx ? "bg-success-400" : "bg-slate-200 dark:bg-slate-800"}`} />}
                </div>
                <p className={`mt-1.5 text-[10px] font-medium ${i <= idx ? "text-success-600 dark:text-success-300" : "text-slate-400"}`}>{ORDER_STATUS_LABELS[s] ?? s}</p>
              </li>
            ))}
          </ol>
        )}
        {order.trackingNumber && (
          <p className="mt-4 rounded-lg bg-mist px-3 py-2 text-xs dark:bg-slate-950">
            Transporteur : <span className="font-semibold">{order.carrier}</span> · Numéro : <span className="font-mono font-semibold">{order.trackingNumber}</span>
          </p>
        )}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-4">
          {vendors.map((v) => (
            <section key={v} className="card overflow-hidden">
              <header className="border-b border-slate-100 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800">{v}</header>
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {order.items.filter((i) => i.vendor.shopName === v).map((it) => (
                  <li key={it.id} className="flex items-center gap-3 p-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={it.productImage ?? ""} alt="" className="h-14 w-14 rounded-lg object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm font-medium">{it.productName}</p>
                      <p className="text-xs text-slate-500">Quantité : {it.qty}</p>
                      <StatusPill status={it.status} order />
                    </div>
                    <p className="text-sm font-semibold">{formatPrice(it.price * it.qty)}</p>
                  </li>
                ))}
              </ul>
            </section>
          ))}

          <div className="card p-5">
            <h2 className="flex items-center gap-2 font-heading text-sm font-bold"><MapPin className="h-4 w-4" /> Adresse de livraison</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {address.fullName}<br />
              {address.line1}{address.line2 ? `, ${address.line2}` : ""}<br />
              {address.postalCode} {address.city}, {address.country}<br />
              {address.phone}
            </p>
          </div>
        </div>

        <aside className="space-y-4">
          {order.paymentMethod === "TRANSFER" && order.paymentStatus === "PENDING" && (
            <BankTransferDetails amount={order.total} reference={order.number} />
          )}
          <div className="card p-5">
            <h2 className="font-heading text-sm font-bold">Récapitulatif</h2>
            <dl className="mt-3 space-y-1.5 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Sous-total</dt><dd>{formatPrice(order.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Livraison</dt><dd>{formatPrice(order.shipping)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">dont TVA</dt><dd>{formatPrice(order.tax)}</dd></div>
              {order.discount > 0 && <div className="flex justify-between text-emerald-600"><dt>Remise {order.couponCode}</dt><dd>-{formatPrice(order.discount)}</dd></div>}
              <div className="flex justify-between border-t border-slate-200 pt-2 font-bold dark:border-slate-800"><dt>Total</dt><dd>{formatPrice(order.total)}</dd></div>
            </dl>
            <Link href={`/account/orders/${order.id}/invoice`} className="btn-outline mt-4 w-full"><Download className="h-4 w-4" /> Télécharger la facture</Link>
          </div>

          <div className="card p-5">
            <h2 className="flex items-center gap-2 font-heading text-sm font-bold"><Package className="h-4 w-4" /> Un problème ?</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Un article manquant ou abîmé ? Demandez un retour sous 14 jours.</p>
            <form action={requestReturnAction} className="mt-3">
              <input type="hidden" name="orderId" value={order.id} />
              <button className="btn-outline w-full" disabled={order.status === "REFUNDED"}>Demander un retour</button>
            </form>
            <Link href="/contact" className="mt-2 block text-center text-xs text-brand-600 hover:underline dark:text-brand-300">Contacter le support</Link>
          </div>
        </aside>
      </div>
    </AccountShell>
  );
}
