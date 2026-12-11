import Link from "next/link";
import { ShoppingBag, Tag, Trash2, Truck } from "lucide-react";
import { getCartDetails, applyCouponToTotals, SHIPPING_INFO } from "@/lib/cart";
import { updateQtyAction, removeFromCartAction, applyCouponAction, removeCouponAction } from "@/app/actions/cart";
import { getT } from "@/lib/i18n";
import { Alert, Breadcrumbs, EmptyState } from "@/components/ui";
import { formatPrice } from "@/lib/utils";

export const metadata = { title: "Panier" };

export default async function CartPage(
  props: { searchParams: Promise<{ added?: string; coupon?: string; error?: string }> }
) {
  const searchParams = await props.searchParams;
  const { tr } = await getT();
  const { lines, totals } = await getCartDetails();
  const finalTotals = await applyCouponToTotals(totals, totals.subtotal);

  const groups = new Map<string, typeof lines>();
  for (const l of lines) {
    const arr = groups.get(l.vendorName) ?? [];
    arr.push(l);
    groups.set(l.vendorName, arr);
  }

  return (
    <div className="container-page py-8">
      <Breadcrumbs items={[{ label: "Accueil", href: "/" }, { label: tr("cart.title") }]} />
      <h1 className="font-heading text-2xl font-bold sm:text-3xl">{tr("cart.title")}</h1>

      {searchParams.added && <div className="mt-4"><Alert tone="success">{tr("cart.added")}</Alert></div>}
      {searchParams.coupon === "ok" && <div className="mt-4"><Alert tone="success">{tr("cart.couponApplied")}</Alert></div>}
      {searchParams.coupon === "invalid" && <div className="mt-4"><Alert>{tr("cart.couponInvalid")}</Alert></div>}
      {searchParams.error === "stock" && <div className="mt-4"><Alert>{tr("cart.stockInsufficient")}</Alert></div>}

      {lines.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={<ShoppingBag className="h-6 w-6" />}
            title={tr("cart.empty")}
            description={tr("cart.emptyDesc")}
            action={<Link href="/products" className="btn-primary">{tr("cart.exploreCatalog")}</Link>}
          />
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-5">
            {[...groups.entries()].map(([vendorName, items]) => {
              const vendorTotal = items.reduce((s, i) => s + i.price * i.qty, 0);
              const shipping = vendorTotal >= SHIPPING_INFO.FREE_SHIPPING_FROM ? 0 : SHIPPING_INFO.SHIPPING_PER_VENDOR;
              return (
                <section key={vendorName} className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                  <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                    <p className="flex items-center gap-2 text-sm font-semibold">
                      <Truck className="h-4 w-4 text-brand-600" /> {vendorName}
                    </p>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {shipping === 0 ? tr("cart.freeShipping") : `${tr("checkout.shipping")} ${formatPrice(shipping)}`}
                    </span>
                  </header>
                  <ul>
                    {items.map((l) => (
                      <li key={l.productId + (l.variantId ?? "")} className="flex gap-3 border-b border-slate-100 p-4 last:border-0 dark:border-slate-800">
                        <Link href={`/products/${l.slug}`} className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-mist dark:bg-slate-800">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={l.image} alt={l.name} className="h-full w-full object-cover" />
                        </Link>
                        <div className="min-w-0 flex-1">
                          <Link href={`/products/${l.slug}`} className="line-clamp-2 text-sm font-semibold hover:text-brand-600">{l.name}</Link>
                          <p className="mt-1 text-sm text-brand-700 dark:text-brand-200">{formatPrice(l.price)}</p>
                          <div className="mt-2 flex items-center gap-3">
                            <form action={updateQtyAction} className="inline-flex items-center rounded-lg border border-slate-300 dark:border-slate-700">
                              <input type="hidden" name="productId" value={l.productId} />
                              <input type="hidden" name="variantId" value={l.variantId ?? ""} />
                              <button type="submit" name="qty" value={l.qty - 1} className="px-2.5 py-1 text-slate-500 hover:text-brand-600" aria-label={tr("cart.qtyDecrease")}>−</button>
                              <span className="w-8 text-center text-sm font-semibold">{l.qty}</span>
                              <button type="submit" name="qty" value={Math.min(l.stockTracked ? l.stock : 99, l.qty + 1)} className="px-2.5 py-1 text-slate-500 hover:text-brand-600" aria-label={tr("cart.qtyIncrease")}>+</button>
                            </form>
                            <form action={removeFromCartAction}>
                              <input type="hidden" name="productId" value={l.productId} />
                              <input type="hidden" name="variantId" value={l.variantId ?? ""} />
                              <button className="flex items-center gap-1 text-xs text-slate-500 hover:text-red-600" aria-label="Retirer l'article">
                                <Trash2 className="h-3.5 w-3.5" /> {tr("cart.removeLine")}
                              </button>
                            </form>
                          </div>
                        </div>
                        <p className="self-start text-sm font-bold">{formatPrice(l.price * l.qty)}</p>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}

            <Link href="/products" className="inline-block text-sm font-semibold text-brand-600 hover:underline dark:text-brand-300">
              ← {tr("cart.continue")}
            </Link>
          </div>

          <aside className="space-y-4">
            <div className="card sticky top-28 p-5">
              <h2 className="font-heading text-base font-bold">{tr("cart.summary")}</h2>

              <form action={applyCouponAction} className="mt-4">
                <label className="label flex items-center gap-1.5" htmlFor="coupon"><Tag className="h-3.5 w-3.5" /> {tr("cart.coupon")}</label>
                <div className="flex gap-2">
                  <input id="coupon" name="code" placeholder="FLASH15" className="input uppercase" />
                  <button className="btn-outline shrink-0">{tr("cart.apply")}</button>
                </div>
              </form>
              {finalTotals.coupon && (
                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className="text-emerald-600">Code {finalTotals.coupon.code} {tr("cart.codeActive")}</span>
                  <form action={removeCouponAction}><button className="text-slate-500 underline">{tr("cart.remove")}</button></form>
                </div>
              )}

              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-slate-500 dark:text-slate-400">{tr("cart.subtotal")}</dt><dd>{formatPrice(finalTotals.subtotal)}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500 dark:text-slate-400">{tr("cart.shipping")}</dt><dd>{finalTotals.shipping === 0 ? tr("cart.offered") : formatPrice(finalTotals.shipping)}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500 dark:text-slate-400">dont {tr("cart.tax")} (20 %)</dt><dd>{formatPrice(finalTotals.tax)}</dd></div>
                {finalTotals.discount > 0 && (
                  <div className="flex justify-between text-emerald-600"><dt>{tr("cart.discount")}</dt><dd>-{formatPrice(finalTotals.discount)}</dd></div>
                )}
                <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold dark:border-slate-800">
                  <dt>{tr("cart.total")}</dt><dd className="text-brand-700 dark:text-white">{formatPrice(finalTotals.total)}</dd>
                </div>
              </dl>

              <Link href="/checkout" className="btn-primary mt-4 w-full py-3">{tr("cart.checkout")}</Link>
              <p className="mt-2 text-center text-[11px] text-slate-500 dark:text-slate-400">
                {tr("cart.shippingNote")} {formatPrice(SHIPPING_INFO.FREE_SHIPPING_FROM)}
              </p>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
