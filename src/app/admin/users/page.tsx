import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/admin-shell";
import { requireUser } from "@/lib/auth";
import { Alert, StatusPill } from "@/components/ui";
import { setUserStatusAction } from "@/app/actions/admin";
import { dateLabel } from "@/lib/utils";

export const metadata = { title: "Utilisateurs" };

export default async function AdminUsersPage(
  props: { searchParams: Promise<{ q?: string; role?: string; saved?: string; error?: string }> }
) {
  const searchParams = await props.searchParams;
  const me = await requireUser(["ADMIN"], "/admin/users");
  const users = await prisma.user.findMany({
    where: {
      ...(searchParams.q ? { OR: [{ name: { contains: searchParams.q } }, { email: { contains: searchParams.q } }] } : {}),
      ...(searchParams.role ? { role: searchParams.role } : {}),
    },
    include: { vendor: true, _count: { select: { orders: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <AdminShell title="Utilisateurs" subtitle={`${users.length} compte(s)`}>
      {searchParams.saved && <div className="mb-4"><Alert tone="success">Statut du compte mis à jour.</Alert></div>}
      {searchParams.error && <div className="mb-4"><Alert>Action non autorisée sur votre propre compte.</Alert></div>}

      <form method="get" className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={searchParams.q} placeholder="Nom ou email…" className="input max-w-xs" aria-label="Rechercher un utilisateur" />
        <select name="role" defaultValue={searchParams.role ?? ""} className="input max-w-[160px]" aria-label="Rôle">
          <option value="">Tous les rôles</option>
          <option value="CLIENT">Client</option>
          <option value="VENDEUR">Vendeur</option>
          <option value="ADMIN">Admin</option>
        </select>
        <button className="btn-outline">Filtrer</button>
      </form>

      <div className="card overflow-x-auto">
        <table className="table-base">
          <thead><tr><th>Utilisateur</th><th>Rôle</th><th>Inscription</th><th>Commandes</th><th>Statut</th><th className="text-right">Actions</th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>
                  <p className="text-sm font-medium">{u.name}</p>
                  <p className="text-[11px] text-slate-500">{u.email}</p>
                  {u.vendor && <Link href={`/vendors/${u.vendor.slug}`} className="text-[11px] text-brand-600 hover:underline dark:text-brand-300">{u.vendor.shopName}</Link>}
                </td>
                <td><span className="pill bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200">{u.role}</span></td>
                <td className="text-xs text-slate-500">{dateLabel(u.createdAt)}</td>
                <td className="text-xs">{u._count.orders}</td>
                <td><StatusPill status={u.status} /></td>
                <td>
                  <div className="flex flex-wrap justify-end gap-1.5">
                    {u.id === me.id ? (
                      <span className="text-[11px] text-slate-400">vous</span>
                    ) : (
                      <>
                        <form action={setUserStatusAction}>
                          <input type="hidden" name="id" value={u.id} />
                          <input type="hidden" name="status" value="ACTIVE" />
                          <button className="rounded border border-emerald-200 px-2 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50" disabled={u.status === "ACTIVE"}>Activer</button>
                        </form>
                        <form action={setUserStatusAction}>
                          <input type="hidden" name="id" value={u.id} />
                          <input type="hidden" name="status" value="SUSPENDED" />
                          <button className="rounded border border-amber-200 px-2 py-1 text-[11px] font-semibold text-amber-700 hover:bg-amber-50" disabled={u.status === "SUSPENDED"}>Suspendre</button>
                        </form>
                        <form action={setUserStatusAction}>
                          <input type="hidden" name="id" value={u.id} />
                          <input type="hidden" name="status" value="BANNED" />
                          <button className="rounded border border-red-200 px-2 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50" disabled={u.status === "BANNED"}>Bannir</button>
                        </form>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[11px] text-slate-500">Impersonation et suppression RGPD disponibles via le support (journalisées).</p>
    </AdminShell>
  );
}
