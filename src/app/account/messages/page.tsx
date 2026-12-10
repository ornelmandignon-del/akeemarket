import Link from "next/link";
import { MessageSquare, Send } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { AccountShell } from "@/components/account-shell";
import { EmptyState } from "@/components/ui";
import { sendMessageAction } from "@/app/actions/account";
import { cn } from "@/lib/utils";

export const metadata = { title: "Messagerie" };

export default async function MessagesPage(props: { searchParams: Promise<{ with?: string; vendor?: string }> }) {
  const searchParams = await props.searchParams;
  const session = await requireUser(undefined, "/account/messages");

  let targetId = searchParams.with ?? "";
  if (searchParams.vendor) {
    const vendor = await prisma.vendor.findUnique({ where: { id: searchParams.vendor } });
    if (vendor) targetId = vendor.userId;
  }

  const messages = await prisma.message.findMany({
    where: { OR: [{ senderId: session.id }, { receiverId: session.id }] },
    include: { sender: true, receiver: true },
    orderBy: { createdAt: "asc" },
  });

  const threads = new Map<string, { name: string; last: (typeof messages)[number]; unread: number }>();
  for (const m of messages) {
    const other = m.senderId === session.id ? m.receiver : m.sender;
    const existing = threads.get(other.id);
    const unread = (existing?.unread ?? 0) + (m.receiverId === session.id && !m.read ? 1 : 0);
    threads.set(other.id, { name: other.name, last: m, unread });
  }
  if (targetId && !threads.has(targetId)) {
    const other = await prisma.user.findUnique({ where: { id: targetId } });
    if (other) threads.set(other.id, { name: other.name, last: { ...messages[0], content: "Nouvelle conversation", createdAt: new Date() } as (typeof messages)[number], unread: 0 });
  }

  const thread = targetId ? messages.filter((m) => (m.senderId === session.id && m.receiverId === targetId) || (m.senderId === targetId && m.receiverId === session.id)) : [];
  if (targetId) await prisma.message.updateMany({ where: { receiverId: session.id, senderId: targetId, read: false }, data: { read: true } });
  const target = targetId ? await prisma.user.findUnique({ where: { id: targetId } }) : null;

  return (
    <AccountShell title="Messagerie" subtitle="Échangez directement avec les vendeurs et le support.">
      {threads.size === 0 ? (
        <EmptyState icon={<MessageSquare className="h-6 w-6" />} title="Aucune conversation" description="Contactez un vendeur depuis sa boutique ou une fiche produit." action={<Link href="/vendors" className="btn-primary">Voir les vendeurs</Link>} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
          <aside className="card overflow-hidden">
            <p className="border-b border-slate-100 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800">Conversations</p>
            <ul className="max-h-[520px] overflow-y-auto">
              {[...threads.entries()].map(([id, t]) => (
                <li key={id}>
                  <Link href={`/account/messages?with=${id}`} className={cn("flex items-center gap-2.5 border-b border-slate-100 px-4 py-3 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50", targetId === id && "bg-brand-50 dark:bg-brand-500/10")}>
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700 dark:bg-brand-500/20 dark:text-brand-200">{t.name.slice(0, 1)}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{t.name}</p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{t.last.content}</p>
                    </div>
                    {t.unread > 0 && <span className="grid h-5 w-5 place-items-center rounded-full bg-action-400 text-[10px] font-bold text-white">{t.unread}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </aside>

          <section className="card flex min-h-[420px] flex-col">
            {target ? (
              <>
                <header className="flex items-center gap-2 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700 dark:bg-brand-500/20 dark:text-brand-200">{target.name.slice(0, 1)}</span>
                  <div>
                    <p className="text-sm font-semibold">{target.name}</p>
                    <p className="text-[11px] text-slate-500">{target.role === "VENDEUR" ? "Vendeur" : target.role === "ADMIN" ? "Support Akeemarket" : "Client"}</p>
                  </div>
                </header>
                <div className="flex-1 space-y-2 overflow-y-auto bg-mist p-4 dark:bg-slate-950">
                  {thread.length === 0 && <p className="text-center text-xs text-slate-500">Démarrez la conversation.</p>}
                  {thread.map((m) => (
                    <div key={m.id} className={cn("max-w-[80%] rounded-2xl px-3 py-2 text-[13px]", m.senderId === session.id ? "ml-auto rounded-tr-sm bg-brand-600 text-white" : "rounded-tl-sm bg-white text-slate-700 shadow-sm dark:bg-slate-800 dark:text-slate-200")}>
                      {m.content}
                      <span className={cn("mt-1 block text-[10px]", m.senderId === session.id ? "text-white/60" : "text-slate-400")}>
                        {new Date(m.createdAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                  ))}
                </div>
                <form action={sendMessageAction} className="flex items-center gap-2 border-t border-slate-200 p-3 dark:border-slate-800">
                  <input type="hidden" name="receiverId" value={targetId} />
                  <input type="hidden" name="back" value={`/account/messages?with=${targetId}`} />
                  <input name="content" required placeholder="Écrivez votre message…" className="input" aria-label="Message" />
                  <button className="btn-primary !px-3" aria-label="Envoyer"><Send className="h-4 w-4" /></button>
                </form>
              </>
            ) : (
              <div className="grid flex-1 place-items-center p-6 text-center text-sm text-slate-500">Sélectionnez une conversation à gauche.</div>
            )}
          </section>
        </div>
      )}
    </AccountShell>
  );
}
