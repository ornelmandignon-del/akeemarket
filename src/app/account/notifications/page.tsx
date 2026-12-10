import Link from "next/link";
import { Bell } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { AccountShell } from "@/components/account-shell";
import { EmptyState } from "@/components/ui";
import { markNotificationsReadAction } from "@/app/actions/account";
import { dateLabel } from "@/lib/utils";

export const metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const session = await requireUser(undefined, "/account/notifications");
  const notifications = await prisma.notification.findMany({ where: { userId: session.id }, orderBy: { createdAt: "desc" }, take: 50 });

  return (
    <AccountShell
      title="Notifications"
      subtitle={`${notifications.filter((n) => !n.read).length} non lue(s)`}
      action={
        <form action={markNotificationsReadAction}>
          <button className="btn-outline !py-2 !text-xs">Tout marquer comme lu</button>
        </form>
      }
    >
      {notifications.length === 0 ? (
        <EmptyState icon={<Bell className="h-6 w-6" />} title="Aucune notification" description="Les mises à jour de commandes et promos apparaîtront ici." />
      ) : (
        <ul className="space-y-2">
          {notifications.map((n) => (
            <li key={n.id} className={`card flex items-start gap-3 p-4 ${!n.read ? "border-l-4 border-l-action-400" : ""}`}>
              <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${n.read ? "bg-slate-300" : "bg-action-400"}`} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{n.title}</p>
                {n.content && <p className="text-xs text-slate-600 dark:text-slate-400">{n.content}</p>}
                <p className="mt-1 text-[11px] text-slate-400">{dateLabel(n.createdAt)} · {n.type}</p>
              </div>
              {n.link && <Link href={n.link} className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300">Ouvrir</Link>}
            </li>
          ))}
        </ul>
      )}
    </AccountShell>
  );
}
