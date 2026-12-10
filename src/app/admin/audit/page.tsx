import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/admin-shell";
import { dateLabel } from "@/lib/utils";

export const metadata = { title: "Journal d'audit" };

export default async function AdminAuditPage() {
  const logs = await prisma.auditLog.findMany({ include: { user: true }, orderBy: { createdAt: "desc" }, take: 200 });

  return (
    <AdminShell title="Journal d'audit" subtitle="Traçabilité des actions sensibles (200 dernières).">
      <div className="card overflow-x-auto">
        <table className="table-base">
          <thead><tr><th>Date</th><th>Utilisateur</th><th>Action</th><th>Entité</th><th>Détails</th><th>IP</th></tr></thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="whitespace-nowrap text-xs text-slate-500">{dateLabel(l.createdAt)}</td>
                <td className="text-xs">{l.user?.name ?? "système"}</td>
                <td className="text-xs font-semibold">{l.action}</td>
                <td className="text-xs">{l.entity}</td>
                <td className="max-w-[280px] truncate text-xs text-slate-500">{l.metadata ?? "—"}</td>
                <td className="font-mono text-[11px] text-slate-400">{l.ip ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
