import Link from "next/link";
import { MailCheck } from "lucide-react";
import { verifyEmailAction, resendVerifyAction } from "@/app/actions/auth";
import { getSession } from "@/lib/auth";
import { Alert } from "@/components/ui";

export const metadata = { title: "Vérification email" };

export default async function VerifyEmailPage(
  props: { searchParams: Promise<{ sent?: string; token?: string; verified?: string; required?: string }> }
) {
  const searchParams = await props.searchParams;
  const session = await getSession();

  return (
    <div className="container-page flex min-h-[60vh] items-center justify-center py-12">
      <div className="w-full max-w-md text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
          <MailCheck className="h-7 w-7" />
        </span>
        <h1 className="mt-4 font-heading text-2xl font-bold">{searchParams.verified ? "Email vérifié ✅" : "Vérifiez votre email"}</h1>

        {searchParams.required && !searchParams.verified && (
          <div className="mt-4 text-left"><Alert>Vous devez vérifier votre email avant de commander.</Alert></div>
        )}
        {searchParams.verified && (
          <div className="mt-4 space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-400">Votre adresse est confirmée. Vous pouvez commander ou publier vos produits.</p>
            <Link href={session?.role === "VENDEUR" ? "/vendor" : "/products"} className="btn-primary w-full">Continuer</Link>
          </div>
        )}

        {!searchParams.verified && (
          <>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Nous avons envoyé un lien de confirmation. Cliquez dessus pour activer votre compte.
            </p>
            {searchParams.token && (
              <div className="mt-5 rounded-xl border border-dashed border-slate-300 p-4 text-left text-xs dark:border-slate-700">
                <p className="font-semibold text-slate-700 dark:text-slate-300">Mode démo (sans SMTP configuré)</p>
                <p className="mt-1 text-slate-500">Cliquez sur le bouton pour simuler le lien reçu par email.</p>
                <form action={verifyEmailAction} className="mt-2">
                  <input type="hidden" name="token" value={searchParams.token} />
                  <button className="btn-success w-full">Confirmer mon adresse email</button>
                </form>
              </div>
            )}
            <div className="mt-5 space-y-2">
              {session && !session.verified && (
                <form action={resendVerifyAction}>
                  <button className="btn-outline w-full">Renvoyer le lien de vérification</button>
                </form>
              )}
              <Link href="/products" className="block text-sm text-slate-500 hover:underline">Continuer sans vérifier (navigation seulement)</Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
