import Link from "next/link";
import { Download, Shield, Trash2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { AccountShell } from "@/components/account-shell";
import { Alert } from "@/components/ui";
import { updateProfileAction } from "@/app/actions/account";

export const metadata = { title: "Mon profil" };

export default async function ProfilePage(props: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const searchParams = await props.searchParams;
  const session = await requireUser(undefined, "/account/profile");
  const user = await prisma.user.findUnique({ where: { id: session.id } });

  return (
    <AccountShell title="Mon profil" subtitle="Vos informations personnelles et votre sécurité.">
      {searchParams.saved && <div className="mb-4"><Alert tone="success">Profil mis à jour.</Alert></div>}
      {searchParams.error && <div className="mb-4"><Alert>Le nom est trop court.</Alert></div>}

      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <div className="card p-5">
          <h2 className="font-heading text-sm font-bold">Informations personnelles</h2>
          <form action={updateProfileAction} className="mt-4 space-y-3">
            <div>
              <label className="label" htmlFor="name">Nom complet</label>
              <input id="name" name="name" required className="input" defaultValue={user?.name} />
            </div>
            <div>
              <label className="label" htmlFor="email">Email</label>
              <input id="email" className="input bg-slate-50 dark:bg-slate-950" value={user?.email} readOnly disabled />
              <p className="mt-1 text-[11px] text-slate-500">
                {user?.verified ? "✅ Email vérifié" : <Link href="/verify-email" className="text-action-600 underline">Vérifier mon email</Link>}
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="phone">Téléphone</label>
                <input id="phone" name="phone" className="input" defaultValue={user?.phone ?? ""} />
              </div>
              <div>
                <label className="label" htmlFor="avatar">URL avatar</label>
                <input id="avatar" name="avatar" className="input" defaultValue={user?.avatar ?? ""} placeholder="https://…" />
              </div>
            </div>
            <button className="btn-primary">Enregistrer les modifications</button>
          </form>
        </div>

        <div className="space-y-4">
          <div className="card p-5">
            <h2 className="flex items-center gap-2 font-heading text-sm font-bold"><Shield className="h-4 w-4" /> Sécurité</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Double authentification (TOTP) et jetons de session sécurisés.</p>
            <button disabled className="btn-outline mt-3 w-full" title="Disponible en production avec un authentificateur TOTP">Activer la 2FA (bientôt)</button>
            <Link href="/forgot-password" className="mt-2 block text-center text-xs text-brand-600 hover:underline dark:text-brand-300">Changer mon mot de passe</Link>
          </div>

          <div className="card p-5">
            <h2 className="flex items-center gap-2 font-heading text-sm font-bold"><Download className="h-4 w-4" /> Mes données (RGPD)</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Exportez vos données au format JSON ou demandez la suppression de votre compte.</p>
            <a href="/api/account/export" className="btn-outline mt-3 w-full">Exporter mes données</a>
            <Link href="/account/support" className="mt-2 flex items-center justify-center gap-1.5 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 dark:border-red-500/30 dark:hover:bg-red-500/10">
              <Trash2 className="h-4 w-4" /> Demander la suppression
            </Link>
          </div>

          <div className="rounded-xl border border-slate-200 p-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <p className="font-semibold text-slate-700 dark:text-slate-300">Rôle du compte</p>
            <p className="mt-1">{session.role} · Inscrit le {user ? new Date(user.createdAt).toLocaleDateString("fr-FR") : "—"}</p>
            {session.role === "VENDEUR" && <Link href="/vendor" className="mt-2 inline-block font-semibold text-brand-600 hover:underline dark:text-brand-300">Accéder à l&apos;espace vendeur →</Link>}
          </div>
        </div>
      </div>
    </AccountShell>
  );
}
