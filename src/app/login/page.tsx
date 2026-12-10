import Link from "next/link";
import { redirect } from "next/navigation";
import { ShoppingBag } from "lucide-react";
import { loginAction } from "@/app/actions/auth";
import { getSession } from "@/lib/auth";
import { Alert } from "@/components/ui";
import { LogoMark } from "@/components/logo";

export const metadata = { title: "Connexion" };

export default async function LoginPage({ searchParams }: { searchParams: { error?: string; next?: string; reset?: string } }) {
  if (await getSession()) redirect("/");
  const next = searchParams.next ?? "";

  return (
    <div className="container-page grid gap-10 py-12 lg:grid-cols-2 lg:items-center">
      <div className="mx-auto w-full max-w-md">
        <h1 className="font-heading text-2xl font-bold">Content de vous revoir</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Connectez-vous pour suivre vos commandes et vos favoris.</p>

        <div className="mt-5 space-y-3">
          {searchParams.error && <Alert>{searchParams.error}</Alert>}
          {searchParams.reset && <Alert tone="success">Mot de passe mis à jour. Connectez-vous.</Alert>}
        </div>

        <form action={loginAction} className="mt-5 space-y-4">
          <input type="hidden" name="next" value={next} />
          <div>
            <label className="label" htmlFor="email">Adresse email</label>
            <input id="email" name="email" type="email" required autoComplete="email" className="input" placeholder="vous@email.com" />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <label className="label" htmlFor="password">Mot de passe</label>
              <Link href="/forgot-password" className="mb-1.5 text-xs text-brand-600 hover:underline dark:text-brand-300">Mot de passe oublié ?</Link>
            </div>
            <input id="password" name="password" type="password" required autoComplete="current-password" className="input" placeholder="••••••••" />
          </div>
          <button className="btn-primary w-full py-3">Se connecter</button>
        </form>

        <div className="mt-4 flex gap-2">
          <button type="button" disabled title="Configurez AKEE_GOOGLE_CLIENT_ID" className="btn-outline flex-1">Google</button>
          <button type="button" disabled title="Configurez AKEE_FACEBOOK_CLIENT_ID" className="btn-outline flex-1">Facebook</button>
        </div>
        <p className="mt-1.5 text-center text-[11px] text-slate-400">OAuth prêt à brancher via les variables AKEE_*.</p>

        <p className="mt-5 text-center text-sm text-slate-600 dark:text-slate-400">
          Pas encore de compte ? <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="link font-semibold">Créer un compte</Link>
        </p>

        <div className="mt-6 rounded-xl border border-dashed border-slate-300 p-4 text-xs dark:border-slate-700">
          <p className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300"><ShoppingBag className="h-3.5 w-3.5" /> Comptes de démonstration</p>
          <div className="mt-2 grid gap-1 font-mono text-[11px] text-slate-600 dark:text-slate-400">
            <p>client@akeemarket.com · Client123!</p>
            <p>vendeur@akeemarket.com · Vendeur123!</p>
            <p>admin@akeemarket.com · Admin123!</p>
          </div>
        </div>
      </div>

      <div className="hero-gradient hidden overflow-hidden rounded-3xl p-10 text-white lg:block">
        <LogoMark className="h-14 w-14" />
        <h2 className="mt-6 font-heading text-3xl font-bold leading-tight">Achetez malin,<br />vendez librement.</h2>
        <p className="mt-3 max-w-sm text-sm text-white/75">Un compte, trois espaces : acheteur, vendeur et administrateur. Vos commandes, votre portefeuille et vos statistiques au même endroit.</p>
        <ul className="mt-8 space-y-3 text-sm text-white/85">
          {["Suivi de commande en temps réel", "Paiement sécurisé multi-devises", "Messagerie directe avec les vendeurs"].map((x) => (
            <li key={x} className="flex items-center gap-2"><span className="grid h-5 w-5 place-items-center rounded-full bg-success-400 text-[11px] font-bold text-brand-900">✓</span>{x}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
