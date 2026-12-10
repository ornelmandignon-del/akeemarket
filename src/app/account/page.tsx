import Link from "next/link";
import { ArrowRight, Award, Gift, Heart, Package, Wallet } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { AccountShell } from "@/components/account-shell";
import { StatCard } from "@/components/dashboard/shell";
import { StatusPill, EmptyState, Alert } from "@/components/ui";
import { formatPrice, dateLabel } from "@/lib/utils";

export const metadata = { title: "Mon compte" };

export default async function AccountPage() {
  const session = await requireUser(undefined, "/account");
  const [orders, wishlistCount, notifications, user] = await Promise.all([
    prisma.order.findMany({ where: { userId: session.id }, include: { items: true }, orderBy: { createdAt: "desc" }, take: 4 }),
    prisma.wishlist.count({ where: { userId: session.id } }),
    prisma.notification.findMany({ where: { userId: session.id, read: false }, take: 3, orderBy: { createdAt: "desc" } }),
    prisma.user.findUnique({ where: { id: session.id } }),
  ]);
  const allOrders = await prisma.order.findMany({ where: { userId: session.id }, select: { total: true, status: true } });
  const spent = allOrders.filter((o) => o.status !== "CANCELLED" && o.status !== "REFUNDED").reduce((s, o) => s + o.total, 0);

  return (
    <AccountShell title={`Bonjour, ${session.name.split(" ")[0]} 👋`} subtitle="Retrouvez vos commandes, vos favoris et votre fidélité.">
      {!session.verified && (
        <div className="mb-4">
          <Alert>Votre email n&apos;est pas encore vérifié. <Link href="/verify-email" className="font-semibold underline">Vérifier maintenant</Link> pour pouvoir commander.</Alert>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Commandes" value={String(allOrders.length)} sub="depuis votre inscription" />
        <StatCard label="Total dépensé" value={formatPrice(spent)} tone="action" sub="hors commandes annulées" />
        <StatCard label="Points fidélité" value={String(user?.loyaltyPoints ?? 0)} tone="success" sub="1 € = 1 point" />
        <StatCard label="Favoris" value={String(wishlistCount)} tone="neutral" sub="produits en wishlist" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <section className="card overflow-hidden">
          <header className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
            <h2 className="flex items-center gap-2 font-heading text-sm font-bold"><Package className="h-4 w-4" /> Dernières commandes</h2>
            <Link href="/account/orders" className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300">Tout voir</Link>
          </header>
          {orders.length === 0 ? (
            <div className="p-4"><EmptyState title="Aucune commande" description="Votre première commande apparaîtra ici." action={<Link href="/products" className="btn-primary">Explorer le catalogue</Link>} /></div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {orders.map((o) => (
                <li key={o.id}>
                  <Link href={`/account/orders/${o.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <div className="flex -space-x-2">
                      {o.items.slice(0, 2).map((it) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img key={it.id} src={it.productImage ?? ""} alt="" className="h-9 w-9 rounded-lg border border-white object-cover dark:border-slate-900" />
                      ))}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-mono text-xs font-semibold">{o.number}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{dateLabel(o.createdAt)} · {o.items.length} article(s)</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold">{formatPrice(o.total)}</p>
                      <StatusPill status={o.status} order />
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-300" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-4">
          <div className="card p-4">
            <h2 className="flex items-center gap-2 font-heading text-sm font-bold"><Award className="h-4 w-4 text-action-500" /> Programme de fidélité</h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Vous avez <span className="font-bold text-ink dark:text-white">{user?.loyaltyPoints ?? 0} points</span>. 100 points = 5 € de réduction.
            </p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div className="h-full rounded-full bg-action-400" style={{ width: `${Math.min(100, ((user?.loyaltyPoints ?? 0) % 100))}%` }} />
            </div>
            <p className="mt-1 text-[11px] text-slate-500">Encore {100 - ((user?.loyaltyPoints ?? 0) % 100)} points avant le prochain palier.</p>
          </div>

          <div className="card p-4">
            <h2 className="flex items-center gap-2 font-heading text-sm font-bold"><Gift className="h-4 w-4 text-success-500" /> Parrainage</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Invitez un ami : 10 € pour lui, 10 € pour vous.</p>
            <div className="mt-2 flex items-center gap-2">
              <code className="flex-1 truncate rounded-lg bg-mist px-2.5 py-2 font-mono text-xs dark:bg-slate-950">{user?.referralCode}</code>
              <span className="rounded-lg bg-brand-600 px-2.5 py-2 text-xs font-semibold text-white">Copier</span>
            </div>
          </div>

          <div className="card p-4">
            <h2 className="flex items-center gap-2 font-heading text-sm font-bold"><Heart className="h-4 w-4 text-action-500" /> À ne pas manquer</h2>
            <ul className="mt-2 space-y-1.5 text-sm">
              <li><Link href="/products?promo=1" className="text-slate-600 hover:text-brand-600 dark:text-slate-400">Promotions du moment</Link></li>
              <li><Link href="/account/orders" className="text-slate-600 hover:text-brand-600 dark:text-slate-400">Suivre une livraison</Link></li>
              <li><Link href="/faq" className="text-slate-600 hover:text-brand-600 dark:text-slate-400">Retours et remboursements</Link></li>
            </ul>
          </div>
        </div>
      </div>

      {notifications.length > 0 && (
        <section className="card mt-5 p-4">
          <h2 className="font-heading text-sm font-bold">Notifications récentes</h2>
          <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
            {notifications.map((n) => (
              <li key={n.id} className="flex items-start gap-2 py-2 text-sm">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-action-400" />
                <div>
                  <p className="font-medium">{n.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{n.content}</p>
                </div>
              </li>
            ))}
          </ul>
          <Link href="/account/notifications" className="mt-2 inline-block text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300">Tout marquer comme lu →</Link>
        </section>
      )}

      <p className="mt-4 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
        <Wallet className="h-3.5 w-3.5" /> Besoin de votre facture ? Ouvrez une commande puis cliquez sur « Facture ».
      </p>
    </AccountShell>
  );
}
