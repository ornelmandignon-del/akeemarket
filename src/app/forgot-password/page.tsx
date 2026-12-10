import Link from "next/link";
import { forgotPasswordAction } from "@/app/actions/auth";
import { Alert } from "@/components/ui";

export const metadata = { title: "Mot de passe oublié" };

export default function ForgotPasswordPage({ searchParams }: { searchParams: { sent?: string; token?: string; error?: string } }) {
  return (
    <div className="container-page flex min-h-[60vh] items-center justify-center py-12">
      <div className="w-full max-w-md">
        <h1 className="font-heading text-2xl font-bold">Mot de passe oublié</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Indiquez votre email. Nous vous envoyons un lien de réinitialisation valable 1 heure.</p>

        {searchParams.error && <div className="mt-4"><Alert>{searchParams.error}</Alert></div>}

        {searchParams.sent ? (
          <div className="mt-5 space-y-3">
            <Alert tone="success">Si un compte existe, un email de réinitialisation a été envoyé.</Alert>
            {searchParams.token && (
              <div className="rounded-xl border border-dashed border-slate-300 p-3 text-xs dark:border-slate-700">
                <p className="font-semibold text-slate-700 dark:text-slate-300">Mode démo (sans SMTP configuré)</p>
                <Link href={`/reset-password?token=${searchParams.token}`} className="link mt-1 block break-all">Cliquez ici pour réinitialiser votre mot de passe</Link>
              </div>
            )}
          </div>
        ) : (
          <form action={forgotPasswordAction} className="mt-5 space-y-4">
            <div>
              <label className="label" htmlFor="email">Adresse email</label>
              <input id="email" type="email" name="email" required className="input" placeholder="vous@email.com" />
            </div>
            <button className="btn-primary w-full py-3">Envoyer le lien</button>
          </form>
        )}

        <p className="mt-5 text-sm text-slate-600 dark:text-slate-400">
          <Link href="/login" className="link">← Retour à la connexion</Link>
        </p>
      </div>
    </div>
  );
}
