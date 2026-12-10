import Link from "next/link";
import { AlertTriangle, ArrowUpRight, Store } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/admin-shell";
import { StatCard } from "@/components/dashboard/shell";
import { RevenueChart, CategoryPie } from "@/components/dashboard/charts";
import { StatusPill } from "@/components/ui";
import { formatPrice, dateLabel } from "@/lib/utils";

export const metadata = { title: "Administration" };

export default async function AdminDashboard() {
  const [orders, users, vendors, products, logs] = await Promise.all([
    prisma.order.findMany({ include: { items: true, user: true }, orderBy: { createdAt: "desc" } }),
    prisma.user.count(),
    prisma.vendor.findMany({ include: { _count: { select: { products: true } } } }),
    prisma.product.findMany({ include: { category: true } }),
    prisma.auditLog.findMany({ include: { user: true }, orderBy: { createdAt: "desc" }, take: 6 }),
  ]);

  const gmv = orders.filter((o) => o.paymentStatus === "PAID").reduce((s, o) => s + o.total, 0);
  const commission = orders.filter((o) => o.paymentStatus === "PAID").reduce((s, o) => s + o.items.reduce((x, i) => x + i.commission, 0), 0);
  const pendingVendors = vendors.filter((v) => v.status !== "APPROVED");
  const pendingProducts = products.filter((p) => p.status === "DRAFT");

  const days = [...Array(7)].map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = d.toISOString().slice(0, 10);
    const dayOrders = orders.filter((o) => o.createdAt.toISOString().slice(0, 10) === key);
    return { label: d.toLocaleDateString("fr-FR", { weekday: "short" }), revenue: dayOrders.reduce((s, o) => s + o.total, 0), orders: dayOrders.length };
  });

  const byCategory = Object.values(
    products.reduce<Record<string, { name: string; value: number }>>((acc, p) => {
      acc[p.category.name] = acc[p.category.name] ?? { name: p.category.name, value: 0 };
      acc[p.category.name].value += p.sold;
      return acc;
    }, {})
  ).sort((a, b) => b.value - a.value).slice(0, 5);

  return (
    <AdminShell title="Tableau de bord global" subtitle="Vue d'ensemble de la marketplace Akeemarket.">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Volume d'affaires (GMV)" value={formatPrice(gmv)} sub={`${orders.length} commandes`} tone="success" />
        <StatCard label="Commission Akeemarket" value={formatPrice(commission)} sub="10 % moyen" tone="action" />
        <StatCard label="Utilisateurs" value={String(users)} sub={`${vendors.length} vendeurs`} />
        <StatCard label="Produits" value={String(products.length)} sub={`${pendingProducts.length} en brouillon`} tone="neutral" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <section className="card p-4">
          <h2 className="font-heading text-sm font-bold">Chiffre d&apos;affaires — 7 derniers jours</h2>
          <RevenueChart data={days} />
        </section>
        <section className="card p-4">
          <h2 className="font-heading text-sm font-bold">Ventes par catégorie</h2>
          <CategoryPie data={byCategory} />
        </section>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <section className="card overflow-hidden">
          <header className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
            <h2 className="font-heading text-sm font-bold">Commandes récentes</h2>
            <Link href="/admin/orders" className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300">Tout voir</Link>
          </header>
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead><tr><th>Commande</th><th>Client</th><th>Date</th><th>Total</th><th>Statut</th></tr></thead>
              <tbody>
                {orders.slice(0, 6).map((o) => (
                  <tr key={o.id}>
                    <td className="font-mono text-xs">{o.number}</td>
                    <td className="text-xs">{o.user.name}</td>
                    <td className="text-xs text-slate-500">{dateLabel(o.createdAt)}</td>
                    <td className="font-semibold">{formatPrice(o.total)}</td>
                    <td><StatusPill status={o.status} order /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="space-y-4">
          <section className="card p-4">
            <h2 className="flex items-center gap-2 font-heading text-sm font-bold"><AlertTriangle className="h-4 w-4 text-amber-500" /> À traiter</h2>
            <ul className="mt-2 space-y-2 text-sm">
              <li className="flex items-center justify-between">
                <span>Vendeurs en attente</span>
                <Link href="/admin/vendors" className="pill bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">{pendingVendors.length}</Link>
              </li>
              <li className="flex items-center justify-between">
                <span>Produits en brouillon</span>
                <Link href="/admin/products" className="pill bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">{pendingProducts.length}</Link>
              </li>
              <li className="flex items-center justify-between">
                <span>Commandes en attente</span>
                <Link href="/admin/orders?status=PENDING" className="pill bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300">{orders.filter((o) => o.status === "PENDING").length}</Link>
              </li>
            </ul>
          </section>

          <section className="card p-4">
            <h2 className="flex items-center gap-2 font-heading text-sm font-bold"><Store className="h-4 w-4" /> Top vendeurs</h2>
            <ul className="mt-2 space-y-2">
              {vendors.slice(0, 4).map((v) => (
                <li key={v.id} className="flex items-center justify-between text-xs">
                  <span className="truncate">{v.shopName}</span>
                  <span className="text-slate-500">{v._count.products} produits</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="card p-4">
            <h2 className="font-heading text-sm font-bold">Dernières actions</h2>
            <ul className="mt-2 space-y-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              {logs.map((l) => (
                <li key={l.id} className="flex items-start gap-1.5">
                  <ArrowUpRight className="mt-0.5 h-3 w-3 shrink-0 text-brand-500" />
                  <span><span className="font-semibold text-slate-700 dark:text-slate-300">{l.action}</span> · {l.user?.name ?? "système"}</span>
                </li>
              ))}
            </ul>
            <Link href="/admin/audit" className="mt-2 inline-block text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300">Journal d&apos;audit →</Link>
          </section>
        </div>
      </div>
    </AdminShell>
  );
}
