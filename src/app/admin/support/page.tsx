import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/admin-shell";
import { Alert, StatusPill } from "@/components/ui";
import { closeTicketAction } from "@/app/actions/admin";
import { dateLabel } from "@/lib/utils";

export const metadata = { title: "Support" };

export default async function AdminSupportPage(props: { searchParams: Promise<{ saved?: string }> }) {
  const searchParams = await props.searchParams;
  const tickets = await prisma.ticket.findMany({ include: { user: true }, orderBy: [{ status: "asc" }, { createdAt: "desc" }] });

  return (
    <AdminShell title="Support" subtitle={`${tickets.filter((t) => t.status !== "CLOSED").length} ticket(s) ouvert(s)`}>
      {searchParams.saved && <div className="mb-4"><Alert tone="success">Ticket traité.</Alert></div>}
      <div className="space-y-3">
        {tickets.map((t) => (
          <article key={t.id} className="card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold">{t.subject}</p>
                <p className="text-[11px] text-slate-500">{t.user.name} · {t.user.email} · {dateLabel(t.createdAt)} · {t.priority}</p>
              </div>
              <StatusPill status={t.status} />
            </div>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{t.content}</p>
            {t.reply && <div className="mt-2 rounded-lg bg-brand-50 p-2.5 text-xs text-brand-800 dark:bg-brand-500/10 dark:text-brand-200">Réponse : {t.reply}</div>}
            <form action={closeTicketAction} className="mt-3 flex items-end gap-2">
              <input type="hidden" name="id" value={t.id} />
              <div className="flex-1">
                <label className="label !mb-1 !text-[11px]" htmlFor={`reply-${t.id}`}>Répondre et clôturer</label>
                <input id={`reply-${t.id}`} name="reply" className="input !py-2 !text-xs" placeholder="Votre réponse au client…" />
              </div>
              <button className="btn-dark !py-2 !text-xs">Envoyer</button>
            </form>
          </article>
        ))}
      </div>
    </AdminShell>
  );
}
