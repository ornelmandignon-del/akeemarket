import Link from "next/link";
import { resetPasswordAction } from "@/app/actions/auth";
import { Alert } from "@/components/ui";

export const metadata = { title: "Nouveau mot de passe" };

export default async function ResetPasswordPage(props: { searchParams: Promise<{ token?: string; error?: string }> }) {
  const searchParams = await props.searchParams;
  const token = searchParams.token ?? "";
  return (
    <div className="container-page flex min-h-[60vh] items-center justify-center py-12">
      <div className="w-full max-w-md">
        <h1 className="font-heading text-2xl font-bold">Nouveau mot de passe</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Choisissez un mot de passe de 8 caractères minimum, avec une majuscule et un chiffre.</p>
        {searchParams.error && <div className="mt-4"><Alert>{searchParams.error}</Alert></div>}
        {token ? (
          <form action={resetPasswordAction} className="mt-5 space-y-4">
            <input type="hidden" name="token" value={token} />
            <div>
              <label className="label" htmlFor="password">Mot de passe</label>
              <input id="password" type="password" name="password" required minLength={8} className="input" autoComplete="new-password" />
            </div>
            <div>
              <label className="label" htmlFor="confirm">Confirmation</label>
              <input id="confirm" type="password" name="confirm" required minLength={8} className="input" autoComplete="new-password" />
            </div>
            <button className="btn-primary w-full py-3">Mettre à jour</button>
          </form>
        ) : (
          <div className="mt-5"><Alert>Lien incomplet.</Alert><Link href="/forgot-password" className="link mt-3 inline-block text-sm">Demander un nouveau lien</Link></div>
        )}
      </div>
    </div>
  );
}
