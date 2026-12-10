import Link from "next/link";
import { redirect } from "next/navigation";
import { ShoppingBag } from "lucide-react";
import { loginAction } from "@/app/actions/auth";
import { getSession } from "@/lib/auth";
import { Alert } from "@/components/ui";
import { getT } from "@/lib/i18n";
import { LogoMark } from "@/components/logo";

export const metadata = { title: "Connexion" };

export default async function LoginPage(
  props: { searchParams: Promise<{ error?: string; next?: string; reset?: string }> }
) {
  const searchParams = await props.searchParams;
  const { tr } = await getT();
  if (await getSession()) redirect("/");
  const next = searchParams.next ?? "";

  return (
    <div className="container-page grid gap-10 py-12 lg:grid-cols-2 lg:items-center">
      <div className="mx-auto w-full max-w-md">
        <h1 className="font-heading text-2xl font-bold">{tr("auth.welcomeBack")}</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{tr("auth.loginSubtitle")}</p>

        <div className="mt-5 space-y-3">
          {searchParams.error && <Alert>{searchParams.error}</Alert>}
          {searchParams.reset && <Alert tone="success">{tr("auth.passwordUpdated")}</Alert>}
        </div>

        <form action={loginAction} className="mt-5 space-y-4">
          <input type="hidden" name="next" value={next} />
          <div>
            <label className="label" htmlFor="email">{tr("auth.email")}</label>
            <input id="email" name="email" type="email" required autoComplete="email" className="input" placeholder="vous@email.com" />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <label className="label" htmlFor="password">{tr("auth.password")}</label>
              <Link href="/forgot-password" className="mb-1.5 text-xs text-brand-600 hover:underline dark:text-brand-300">{tr("auth.forgotLink")}</Link>
            </div>
            <input id="password" name="password" type="password" required autoComplete="current-password" className="input" placeholder="••••••••" />
          </div>
          <button className="btn-primary w-full py-3">{tr("auth.signIn")}</button>
        </form>

        <div className="mt-4 flex gap-2">
          <button type="button" disabled title="Configurez AKEE_GOOGLE_CLIENT_ID" className="btn-outline flex-1">Google</button>
          <button type="button" disabled title="Configurez AKEE_FACEBOOK_CLIENT_ID" className="btn-outline flex-1">Facebook</button>
        </div>
        <p className="mt-1.5 text-center text-[11px] text-slate-400">{tr("auth.oauthReady")}</p>

        <p className="mt-5 text-center text-sm text-slate-600 dark:text-slate-400">
          {tr("auth.noAccountYet")} <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="link font-semibold">{tr("auth.createAccount")}</Link>
        </p>

        <div className="mt-6 rounded-xl border border-dashed border-slate-300 p-4 text-xs dark:border-slate-700">
          <p className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300"><ShoppingBag className="h-3.5 w-3.5" /> {tr("auth.demoAccounts")}</p>
          <div className="mt-2 grid gap-1 font-mono text-[11px] text-slate-600 dark:text-slate-400">
            <p>client@akeemarket.com · Client123!</p>
            <p>vendeur@akeemarket.com · Vendeur123!</p>
            <p>admin@akeemarket.com · Admin123!</p>
          </div>
        </div>
      </div>

      <div className="hero-gradient hidden overflow-hidden rounded-3xl p-10 text-white lg:block">
        <LogoMark className="h-14 w-14" />
        <h2 className="mt-6 font-heading text-3xl font-bold leading-tight">{tr("auth.shopSmart")}</h2>
        <p className="mt-3 max-w-sm text-sm text-white/75">{tr("auth.oneAccount")}</p>
        <ul className="mt-8 space-y-3 text-sm text-white/85">
          {[tr("auth.feature1"), tr("auth.feature2"), tr("auth.feature3")].map((x) => (
            <li key={x} className="flex items-center gap-2"><span className="grid h-5 w-5 place-items-center rounded-full bg-success-400 text-[11px] font-bold text-brand-900">✓</span>{x}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
