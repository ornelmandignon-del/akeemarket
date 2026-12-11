import Link from "next/link";
import { AlertTriangle, ArrowUpRight, Eye, Package, ShoppingCart, Star, Wallet } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { VendorShell, getVendorContext } from "@/components/vendor-shell";
import { StatCard } from "@/components/dashboard/shell";
import { RevenueChart, OrdersChart } from "@/components/dashboard/charts";
import { StatusPill } from "@/components/ui";
import { formatPrice, dateLabel } from "@/lib/utils";

export const metadata = { title: "Espace vendeur" };

export default async function VendorDashboard() {
  const { vendor } = await getVendorContext();

  const [products, items, wallet, reviews] = await Promise.all([
    prisma.product.findMany({ where: { vendorId: vendor.id }, orderBy: { createdAt: "desc" } }),
    prisma.orderItem.findMany({ where: { vendorId: vendor.id }, include: { order: true } }),
    prisma.wallet.findUnique({ where: { vendorId: vendor.id } }),
    prisma.review.findMany({ where: { product: { vendorId: vendor.id } }, orderBy: { createdAt: "desc" }, take: 3, include: { user: true } }),
  ]);

  // Net of commission: what the wallet is actually credited (price * qty - commission).
  const revenue = items.filter((i) => i.order.paymentStatus === "PAID").reduce((s, i) => s + i.price * i.qty - i.commission, 0);
  const ordersCount = new Set(items.map((i) => i.orderId)).size;
  const views = products.reduce((s, p) => s + p.views, 0);
  const conversion = views > 0 ? ((ordersCount / views) * 100).toFixed(1) : "0.0";
  const lowStock = products.filter((p) => p.stockTracked && p.stock <= 5 && p.status === "ACTIVE");

  const days = [...Array(7)].map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = d.toISOString().slice(0, 10);
    const dayItems = items.filter(
      (it) => it.order.createdAt.toISOString().slice(0, 10) === key && it.order.paymentStatus === "PAID",
    );
    return {
      label: d.toLocaleDateString("fr-FR", { weekday: "short" }),
      // Same basis as the revenue card: paid lines, net of commission.
      revenue: dayItems.reduce((s, it) => s + it.price * it.qty - it.commission, 0),
      orders: new Set(dayItems.map((x) => x.orderId)).size,
    };
  });

  const recent = [...items]
    .sort((a, b) => b.order.createdAt.getTime() - a.order.createdAt.getTime())
    .filter((v, i, arr) => arr.findIndex((x) => x.orderId === v.orderId) === i)
    .slice(0, 5);

  return (
    <VendorShell
      title={`Bonjour ${vendor.shopName}`}
      subtitle="Voici la performance de votre boutique."
      action={<Link href="/vendor/products/new" className="btn-primary !py-2 !text-xs">+ Nouveau produit</Link>}
    >
      {vendor.status !== "APPROVED" && (
        <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
          Votre boutique est en attente de validation. Complétez votre KYC dans <Link href="/vendor/settings" className="font-semibold underline">Ma boutique</Link>.
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Revenus (net commission)" value={formatPrice(revenue)} sub={`${items.filter((i) => i.order.paymentStatus === "PAID").length} lignes payées`} tone="success" />
        <StatCard label="Commandes" value={String(ordersCount)} sub="toutes périodes" />
        <StatCard label="Vues produits" value={String(views)} sub={`conversion ${conversion} %`} tone="action" />
        <StatCard label="Solde portefeuille" value={formatPrice(wallet?.balance ?? 0)} sub={`${formatPrice(wallet?.pending ?? 0)} en attente`} tone="neutral" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="card p-4">
          <h2 className="font-heading text-sm font-bold">Revenus des 7 derniers jours (net commission)</h2>
          <RevenueChart data={days} />
        </section>
        <section className="card p-4">
          <h2 className="font-heading text-sm font-bold">Commandes par jour</h2>
          <OrdersChart data={days.map((d) => ({ label: d.label, value: d.orders }))} />
        </section>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <section className="card overflow-hidden">
          <header className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
            <h2 className="flex items-center gap-2 font-heading text-sm font-bold"><ShoppingCart className="h-4 w-4" /> Commandes récentes</h2>
            <Link href="/vendor/orders" className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300">Tout voir</Link>
          </header>
          {recent.length === 0 ? (
            <p className="p-4 text-sm text-slate-500">Aucune commande pour le moment.</p>
          ) : (
            <table className="table-base">
              <thead><tr><th>Commande</th><th>Date</th><th>Total</th><th>Statut</th></tr></thead>
              <tbody>
                {recent.map((it) => (
                  <tr key={it.id}>
                    <td className="font-mono text-xs">{it.order.number}</td>
                    <td className="text-xs text-slate-500">{dateLabel(it.order.createdAt)}</td>
                    <td className="font-semibold">{formatPrice(it.order.total)}</td>
                    <td><StatusPill status={it.order.status} order /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <div className="space-y-4">
          <section className="card p-4">
            <h2 className="flex items-center gap-2 font-heading text-sm font-bold"><AlertTriangle className="h-4 w-4 text-amber-500" /> Stocks faibles</h2>
            {lowStock.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">Tous vos stocks sont suffisants.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {lowStock.slice(0, 4).map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-2 text-xs">
                    <Link href={`/vendor/products/${p.id}`} className="truncate hover:text-brand-600">{p.name}</Link>
                    <span className={`pill ${p.stock === 0 ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800"}`}>{p.stock} restants</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card p-4">
            <h2 className="flex items-center gap-2 font-heading text-sm font-bold"><Star className="h-4 w-4 text-amber-500" /> Derniers avis</h2>
            <ul className="mt-2 space-y-2">
              {reviews.length === 0 && <li className="text-xs text-slate-500">Aucun avis.</li>}
              {reviews.map((r) => (
                <li key={r.id} className="border-b border-slate-100 pb-2 text-xs last:border-0 dark:border-slate-800">
                  <p className="font-semibold">{r.user.name} · {r.rating}★</p>
                  <p className="line-clamp-2 text-slate-500 dark:text-slate-400">{r.comment}</p>
                </li>
              ))}
            </ul>
            <Link href="/vendor/reviews" className="mt-2 inline-block text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300">Répondre aux avis →</Link>
          </section>

          <div className="grid grid-cols-3 gap-2">
            {[
              { icon: Package, label: "Produits", value: products.length, href: "/vendor/products" },
              { icon: Eye, label: "Publiés", value: products.filter((p) => p.status === "ACTIVE").length, href: "/vendor/products" },
              { icon: Wallet, label: "Retraits", value: wallet ? 0 : 0, href: "/vendor/wallet" },
            ].map((s) => (
              <Link key={s.label} href={s.href} className="card p-3 text-center hover:border-brand-300">
                <s.icon className="mx-auto h-4 w-4 text-brand-600 dark:text-brand-300" />
                <p className="mt-1 font-heading text-lg font-bold">{s.value}</p>
                <p className="text-[10px] text-slate-500">{s.label}</p>
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-3 text-xs">
        <Link href="/vendor/wallet" className="flex items-center gap-1.5 rounded-full border border-slate-300 px-3 py-1.5 font-medium hover:border-brand-400 dark:border-slate-700">Demander un retrait <ArrowUpRight className="h-3 w-3" /></Link>
        <a href="/api/vendor/products/export" className="flex items-center gap-1.5 rounded-full border border-slate-300 px-3 py-1.5 font-medium hover:border-brand-400 dark:border-slate-700">Exporter mes produits (CSV)</a>
      </div>
    </VendorShell>
  );
}
