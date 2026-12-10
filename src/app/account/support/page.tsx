import Link from "next/link";
import { LifeBuoy } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { AccountShell } from "@/components/account-shell";
import { Alert, StatusPill } from "@/components/ui";
import { createTicketAction } from "@/app/actions/account";
import { dateLabel } from "@/lib/utils";

export const metadata = { title: "Support" };

export default async function SupportPage(props: { searchParams: Promise<{ sent?: string }> }) {
  const searchParams = await props.searchParams;
  const session = await requireUser(undefined, "/account/support");
  const tickets = await prisma.ticket.findMany({ where: { userId: session.id }, orderBy: { createdAt: "desc" } });

  return (
    <AccountShell title="Support" subtitle="Ouvrez un ticket, notre équipe répond sous 24 h.">
      {searchParams.sent && <div className="mb-4"><Alert tone="success">Ticket créé. Vous recevrez une réponse par email et dans cette page.</Alert></div>}

      <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
        <div className="card p-5">
          <h2 className="font-heading text-sm font-bold">Nouveau ticket</h2>
          <form action={createTicketAction} className="mt-3 space-y-3">
            <div>
              <label className="label" htmlFor="subject">Sujet</label>
              <input id="subject" name="subject" required className="input" placeholder="Problème avec la commande AK-…" />
            </div>
            <div>
              <label className="label" htmlFor="priority">Priorité</label>
              <select id="priority" name="priority" className="input">
                <option value="NORMAL">Normale</option>
                <option value="HIGH">Haute</option>
                <option value="LOW">Basse</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="content">Description</label>
              <textarea id="content" name="content" rows={5} required className="input" placeholder="Décrivez votre problème…" />
            </div>
            <button className="btn-primary w-full">Envoyer le ticket</button>
          </form>
          <p className="mt-3 text-[11px] text-slate-500">Besoin d&apos;une réponse immédiate ? Utilisez l&apos;assistant en bas à droite.</p>
        </div>

        <div className="space-y-3">
          <h2 className="flex items-center gap-2 font-heading text-sm font-bold"><LifeBuoy className="h-4 w-4" /> Mes tickets</h2>
          {tickets.length === 0 && <p className="card p-4 text-sm text-slate-500">Aucun ticket pour le moment.</p>}
          {tickets.map((t) => (
            <div key={t.id} className="card p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold">{t.subject}</p>
                <StatusPill status={t.status} />
              </div>
              <p className="mt-1 text-xs text-slate-500">{dateLabel(t.createdAt)} · priorité {t.priority}</p>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{t.content}</p>
              {t.reply && (
                <div className="mt-2 rounded-lg bg-brand-50 p-2.5 text-xs text-brand-800 dark:bg-brand-500/10 dark:text-brand-200">
                  <span className="font-semibold">Réponse Akeemarket : </span>{t.reply}
                </div>
              )}
            </div>
          ))}
          <Link href="/faq" className="inline-block text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300">Consulter la FAQ →</Link>
        </div>
      </div>
    </AccountShell>
  );
}
