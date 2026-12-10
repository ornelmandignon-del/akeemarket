import Link from "next/link";
import { redirect } from "next/navigation";
import { registerAction } from "@/app/actions/auth";
import { getSession } from "@/lib/auth";
import { Alert } from "@/components/ui";
import { getT } from "@/lib/i18n";
import { LogoMark } from "@/components/logo";

export const metadata = { title: "Inscription" };

export default async function RegisterPage(
  props: { searchParams: Promise<{ error?: string; next?: string; vendeur?: string }> }
) {
  const searchParams = await props.searchParams;
  const { tr } = await getT();
  if (await getSession()) redirect("/");
  const vendor = searchParams.vendeur === "1";
  const next = searchParams.next ?? "";

  return (
    <div className="container-page grid gap-10 py-12 lg:grid-cols-2 lg:items-center">
      <div className="mx-auto w-full max-w-md">
        <h1 className="font-heading text-2xl font-bold">{vendor ? tr("auth.createShop") : tr("auth.registerTitle")}</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{tr("auth.registerSubtitle")}</p>

        <div className="mt-4 flex rounded-xl bg-slate-100 p-1 text-sm dark:bg-slate-800">
          <Link href="/register" className={`flex-1 rounded-lg py-2 text-center font-semibold ${!vendor ? "bg-white text-brand-700 shadow-sm dark:bg-slate-950 dark:text-brand-200" : "text-slate-500"}`}>{tr("auth.buyerTab")}</Link>
          <Link href="/register?vendeur=1" className={`flex-1 rounded-lg py-2 text-center font-semibold ${vendor ? "bg-white text-brand-700 shadow-sm dark:bg-slate-950 dark:text-brand-200" : "text-slate-500"}`}>{tr("auth.sellerTab")}</Link>
        </div>

        {searchParams.error && <div className="mt-4"><Alert>{searchParams.error}</Alert></div>}

        <form action={registerAction} className="mt-5 space-y-4">
          <input type="hidden" name="role" value={vendor ? "VENDEUR" : "CLIENT"} />
          <input type="hidden" name="next" value={next} />
          <div>
            <label className="label" htmlFor="name">{tr("auth.name")}</label>
            <input id="name" name="name" required className="input" autoComplete="name" placeholder="Awa Traoré" />
          </div>
          {vendor && (
            <div>
              <label className="label" htmlFor="shopName">{tr("auth.shopName")}</label>
              <input id="shopName" name="shopName" required className="input" placeholder="Awa Créations" />
            </div>
          )}
          <div>
            <label className="label" htmlFor="email">{tr("auth.email")}</label>
            <input id="email" name="email" type="email" required className="input" autoComplete="email" placeholder="vous@email.com" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="password">{tr("auth.password")}</label>
              <input id="password" name="password" type="password" required minLength={8} className="input" autoComplete="new-password" placeholder={tr("auth.passwordHint")} />
            </div>
            <div>
              <label className="label" htmlFor="confirm">{tr("auth.confirmPassword")}</label>
              <input id="confirm" name="confirm" type="password" required minLength={8} className="input" autoComplete="new-password" />
            </div>
          </div>
          <label className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400">
            <input type="checkbox" required className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600" />
            <span>
              {tr("auth.acceptTerms")
                .split(/(\{terms\}|\{privacy\})/)
                .map((part, i) => {
                  if (part === "{terms}") return <Link key={i} href="/legal/cgu" className="link">{tr("footer.terms")}</Link>;
                  if (part === "{privacy}") return <Link key={i} href="/legal/confidentialite" className="link">{tr("footer.confidentiality")}</Link>;
                  return <span key={i}>{part}</span>;
                })}
            </span>
          </label>
          <button className="btn-primary w-full py-3">{vendor ? tr("auth.createShop") : tr("auth.submitRegister")}</button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600 dark:text-slate-400">
          {tr("auth.alreadyAccount")} <Link href="/login" className="link font-semibold">{tr("auth.signInLink")}</Link>
        </p>
      </div>

      <div className="hero-gradient hidden overflow-hidden rounded-3xl p-10 text-white lg:block">
        <LogoMark className="h-14 w-14" />
        <h2 className="mt-6 font-heading text-3xl font-bold leading-tight">{vendor ? tr("auth.shopIn24h") : tr("auth.registerTitle")}</h2>
        <p className="mt-3 max-w-sm text-sm text-white/75">
          {vendor ? tr("auth.vendorDesc") : tr("auth.clientDesc")}
        </p>
        <ul className="mt-8 space-y-3 text-sm text-white/85">
          {(vendor
            ? [tr("auth.vendorFeature1"), tr("auth.vendorFeature2"), tr("auth.vendorFeature3")]
            : [tr("auth.clientFeature1"), tr("auth.clientFeature2"), tr("auth.clientFeature3")]
          ).map((x) => (
            <li key={x} className="flex items-center gap-2"><span className="grid h-5 w-5 place-items-center rounded-full bg-success-400 text-[11px] font-bold text-brand-900">✓</span>{x}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
