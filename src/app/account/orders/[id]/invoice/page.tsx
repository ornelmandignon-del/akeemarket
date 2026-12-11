import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { formatPrice, parseJson, dateLabel, PAYMENT_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/utils";
import { LogoMark } from "@/components/logo";
import { PrintButton } from "@/components/print-button";

export const metadata = { title: "Facture" };

export default async function InvoicePage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const session = await requireUser(undefined, `/account/orders/${params.id}`);
  const order = await prisma.order.findFirst({ where: { id: params.id, userId: session.id }, include: { items: true, user: true } });
  if (!order) notFound();
  const address = parseJson<Record<string, string>>(order.shippingAddress, {});

  return (
    <div className="container-page py-8">
      <div className="mx-auto max-w-3xl">
        <div className="mb-4 flex items-center justify-between print:hidden">
          <a href={`/account/orders/${order.id}`} className="text-sm text-brand-600 hover:underline dark:text-brand-300">← Retour à la commande</a>
          <PrintButton />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-slate-800 shadow-sm print:border-0 print:shadow-none">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <LogoMark className="h-12 w-12" />
              <div>
                <p className="font-heading text-xl font-bold text-brand-700">Akeemarket SAS</p>
                <p className="text-xs text-slate-500">12 rue de la Paix, 75002 Paris · TVA FR00000000000</p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-heading text-lg font-bold">FACTURE</p>
              <p className="font-mono text-sm">{order.number}</p>
              <p className="text-xs text-slate-500">{dateLabel(order.createdAt)}</p>
            </div>
          </div>

          <div className="mt-8 grid gap-6 text-sm sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Facturé à</p>
              <p className="mt-1 font-medium">{address.fullName ?? order.user.name}</p>
              <p className="text-slate-600">{address.line1}</p>
              <p className="text-slate-600">{address.postalCode} {address.city}, {address.country}</p>
              <p className="text-slate-600">{order.user.email}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Livraison</p>
              <p className="mt-1 text-slate-600">{address.line1}</p>
              <p className="text-slate-600">{address.postalCode} {address.city}</p>
              <p className="mt-2 text-xs text-slate-500">Paiement : {PAYMENT_LABELS[order.paymentMethod] ?? order.paymentMethod}</p>
              <p className="text-xs text-slate-500">Statut du paiement : {PAYMENT_STATUS_LABELS[order.paymentStatus] ?? order.paymentStatus}</p>
            </div>
          </div>

          <table className="mt-8 w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                <th className="py-2">Article</th>
                <th className="py-2 text-center">Qté</th>
                <th className="py-2 text-right">Prix</th>
                <th className="py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((it) => (
                <tr key={it.id} className="border-b border-slate-100">
                  <td className="py-2.5">{it.productName}</td>
                  <td className="py-2.5 text-center">{it.qty}</td>
                  <td className="py-2.5 text-right">{formatPrice(it.price)}</td>
                  <td className="py-2.5 text-right">{formatPrice(it.price * it.qty)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <dl className="ml-auto mt-4 w-full max-w-xs space-y-1 text-sm">
            <div className="flex justify-between"><dt className="text-slate-500">Sous-total</dt><dd>{formatPrice(order.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Livraison</dt><dd>{formatPrice(order.shipping)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">dont TVA (20 %)</dt><dd>{formatPrice(order.tax)}</dd></div>
            {order.discount > 0 && <div className="flex justify-between"><dt className="text-slate-500">Remise</dt><dd>-{formatPrice(order.discount)}</dd></div>}
            <div className="flex justify-between border-t border-slate-200 pt-1.5 font-bold"><dt>Total TTC</dt><dd>{formatPrice(order.total)}</dd></div>
          </dl>

          <p className="mt-8 border-t border-slate-100 pt-4 text-[11px] leading-relaxed text-slate-500">
            TVA acquittée. Aucun escompte pour paiement anticipé. Facture générée électroniquement, valable sans signature.
            Akeemarket SAS — RCS Paris 000 000 000. Support : support@akeemarket.com
          </p>
        </div>
      </div>
    </div>
  );
}
