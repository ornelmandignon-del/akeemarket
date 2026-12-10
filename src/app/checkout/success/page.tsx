import Link from "next/link";
import { CheckCircle2, Package, Truck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { formatPrice, parseJson, PAYMENT_LABELS, dateLabel } from "@/lib/utils";
import { EmptyState } from "@/components/ui";

export const metadata = { title: "Commande confirmée" };

export default async function SuccessPage({ searchParams }: { searchParams: { order?: string } }) {
  const session = await getSession();
  const order = searchParams.order ? await prisma.order.findFirst({ where: { number: searchParams.order }, include: { items: true } }) : null;

  if (!order || (session && order.userId !== session.id && session.role !== "ADMIN")) {
    return (
      <div className="container-page py-16">
        <EmptyState title="Commande introuvable" description="Vérifiez le lien reçu par email." action={<Link href="/products" className="btn-dark">Retour au catalogue</Link>} />
      </div>
    );
  }

  const address = parseJson<{ fullName: string; line1: string; city: string; postalCode: string; country: string }>(order.shippingAddress, {
    fullName: "", line1: "", city: "", postalCode: "", country: "",
  });

  return (
    <div className="container-page py-12">
      <div className="mx-auto max-w-2xl text-center">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-success-50 text-success-500 dark:bg-success-500/10">
          <CheckCircle2 className="h-9 w-9" />
        </span>
        <h1 className="mt-4 font-heading text-2xl font-bold sm:text-3xl">Merci, votre commande est confirmée !</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Commande <span className="font-mono font-semibold">{order.number}</span> · {dateLabel(order.createdAt)} · {PAYMENT_LABELS[order.paymentMethod]}
        </p>

        <div className="card mt-8 p-5 text-left">
          <h2 className="flex items-center gap-2 font-heading text-base font-bold"><Package className="h-4 w-4" /> Récapitulatif</h2>
          <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
            {order.items.map((it) => (
              <li key={it.id} className="flex items-center gap-3 py-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={it.productImage ?? ""} alt="" className="h-12 w-12 rounded-lg object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 text-sm font-medium">{it.productName}</p>
                  <p className="text-xs text-slate-500">Quantité : {it.qty}</p>
                </div>
                <p className="text-sm font-semibold">{formatPrice(it.price * it.qty)}</p>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1 border-t border-slate-200 pt-3 text-sm dark:border-slate-800">
            <div className="flex justify-between"><dt className="text-slate-500">Sous-total</dt><dd>{formatPrice(order.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Livraison</dt><dd>{formatPrice(order.shipping)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">TVA</dt><dd>{formatPrice(order.tax)}</dd></div>
            {order.discount > 0 && <div className="flex justify-between text-emerald-600"><dt>Remise</dt><dd>-{formatPrice(order.discount)}</dd></div>}
            <div className="flex justify-between font-bold"><dt>Total</dt><dd>{formatPrice(order.total)}</dd></div>
          </dl>
        </div>

        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 text-left text-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="flex items-center gap-2 font-heading text-base font-bold"><Truck className="h-4 w-4" /> Livraison</h2>
          <p className="mt-2 text-slate-600 dark:text-slate-400">
            {address.fullName}<br />{address.line1}<br />{address.postalCode} {address.city}, {address.country}
          </p>
          <p className="mt-2 text-xs text-slate-500">Vous recevrez un email à chaque changement de statut. Suivi disponible dans votre espace client.</p>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href={`/account/orders/${order.id}`} className="btn-primary">Suivre ma commande</Link>
          <Link href="/products" className="btn-outline">Continuer mes achats</Link>
        </div>
      </div>
    </div>
  );
}
