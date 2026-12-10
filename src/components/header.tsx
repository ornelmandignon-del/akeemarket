"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ChevronDown, ChevronRight, Heart, LayoutDashboard, LogOut, Menu, Package, Search,
  ShoppingBag, Store, User, X, HelpCircle, ShieldCheck,
} from "lucide-react";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { LocaleSwitcher } from "./locale-switcher";
import { logoutAction } from "@/app/actions/auth";
import { cn } from "@/lib/utils";
import { dict } from "@/lib/i18n-dict";
import type { SessionUser } from "@/lib/auth";

type Cat = { name: string; slug: string; children: { name: string; slug: string }[] };

const navLinks = [
  { href: "/", key: "nav.home" },
  { href: "/products", key: "nav.catalog" },
  { href: "/categories", key: "nav.categories", mega: true },
  { href: "/products?promo=1", key: "home.promos" },
  { href: "/vendors", key: "nav.vendors" },
];

export function Header({
  locale,
  session,
  count,
  categories,
}: {
  locale: string;
  session: SessionUser | null;
  count: number;
  categories: Cat[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const tr = (key: string) => (dict as any)[locale]?.[key] ?? (dict as any).fr?.[key] ?? key;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [catsOpen, setCatsOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [q, setQ] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMobileOpen(false);
        setCatsOpen(false);
        setAccountOpen(false);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    router.push(`/products?q=${encodeURIComponent(q.trim())}`);
    setMobileOpen(false);
  }

  const dashboardHref = session?.role === "ADMIN" ? "/admin" : session?.role === "VENDEUR" ? "/vendor" : "/account";

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href.split("?")[0]);
  }

  return (
    <header className="sticky top-0 z-40 bg-white dark:bg-slate-950">
      {/* top strip */}
      <div className="hidden border-b border-slate-200/80 lg:block dark:border-slate-800">
        <div className="container-page flex h-9 items-center justify-between text-[11.5px] text-slate-500 dark:text-slate-400">
          <p className="flex items-center gap-2">
            <span>Livraison offerte dès 80 €</span>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <span>Retours sous 30 jours</span>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <span>Achetez malin, vendez librement</span>
          </p>
          <div className="flex items-center gap-4">
            <Link href="/help" className="flex items-center gap-1 hover:text-ink dark:hover:text-white">
              <HelpCircle className="h-3.5 w-3.5" /> {tr("nav.help")}
            </Link>
            <Link href="/become-a-seller" className="hidden items-center gap-1 hover:text-ink xl:flex dark:hover:text-white">
              <Store className="h-3.5 w-3.5" /> {tr("nav.becomeSeller")}
            </Link>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <span className="font-medium">EUR €</span>
            <LocaleSwitcher locale={locale} compact />
            <ThemeToggle />
          </div>
        </div>
      </div>

      {/* main row */}
      <div className="border-b border-slate-200/80 dark:border-slate-800">
        <div className="container-page flex h-[68px] items-center gap-3 lg:gap-7">
          <button
            type="button"
            className="-ml-2 rounded-lg p-2 text-slate-700 hover:bg-slate-100 lg:hidden dark:text-slate-200 dark:hover:bg-slate-800"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Fermer le menu" : "Ouvrir le menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <Link href="/" aria-label="Akeemarket — accueil" className="shrink-0">
            <Logo />
          </Link>

          <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Navigation principale">
            {navLinks.map((l) =>
              l.mega ? (
                <div key={l.href} className="relative">
                  <button
                    type="button"
                    onClick={() => setCatsOpen((v) => !v)}
                    aria-expanded={catsOpen}
                    className={cn(
                      "flex items-center gap-1 rounded-lg px-3 py-2 text-[13.5px] transition",
                      isActive("/categories") || catsOpen
                        ? "bg-brand-50 font-semibold text-brand-700 dark:bg-brand-500/15 dark:text-brand-200"
                        : "font-medium text-slate-600 hover:text-ink dark:text-slate-300 dark:hover:text-white"
                    )}
                  >
                    {tr(l.key)}
                    <ChevronDown className={cn("h-3.5 w-3.5 transition", catsOpen && "rotate-180")} />
                  </button>
                  {catsOpen && (
                    <>
                      <button className="fixed inset-0 z-10 cursor-default" aria-hidden onClick={() => setCatsOpen(false)} tabIndex={-1} />
                      <div className="absolute left-0 top-full z-20 mt-2 w-[560px] rounded-xl border border-slate-200 bg-white p-5 shadow-pop dark:border-slate-800 dark:bg-slate-900">
                        <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                          {categories.map((c) => (
                            <div key={c.slug}>
                              <Link
                                href={`/products?category=${c.slug}`}
                                onClick={() => setCatsOpen(false)}
                                className="flex items-center gap-1 text-[13px] font-semibold text-ink hover:text-brand-600 dark:text-white"
                              >
                                {c.name} <ChevronRight className="h-3 w-3 text-slate-400" />
                              </Link>
                              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
                                {c.children.map((s) => (
                                  <Link
                                    key={s.slug}
                                    href={`/products?category=${s.slug}`}
                                    onClick={() => setCatsOpen(false)}
                                    className="text-xs text-slate-500 hover:text-brand-600 dark:text-slate-400"
                                  >
                                    {s.name}
                                  </Link>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                          <Link href="/categories" onClick={() => setCatsOpen(false)} className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300">
                            Voir les 12 catégories →
                          </Link>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <Link
                  key={l.href}
                  href={l.href}
                  className={cn(
                    "rounded-lg px-3 py-2 text-[13.5px] transition",
                    isActive(l.href)
                      ? "bg-brand-50 font-semibold text-brand-700 dark:bg-brand-500/15 dark:text-brand-200"
                      : "font-medium text-slate-600 hover:text-ink dark:text-slate-300 dark:hover:text-white"
                  )}
                                >
                {tr(l.key)}
                </Link>
              )
            )}
          </nav>

          <form onSubmit={submitSearch} role="search" className="relative ml-auto hidden w-full max-w-[340px] md:block">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              type="search"
              placeholder={tr("search.placeholder")}
              aria-label="Rechercher"
              className="h-10 w-full rounded-full border border-transparent bg-slate-100 pl-10 pr-4 text-[13px] text-ink outline-none transition placeholder:text-slate-400 focus:border-slate-300 focus:bg-white dark:bg-slate-900 dark:text-slate-100"
            />
          </form>

          <div className="ml-auto flex items-center gap-0.5 md:ml-0">
            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountOpen((v) => !v)}
                className="flex items-center gap-1.5 rounded-full p-2 text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-expanded={accountOpen}
                aria-haspopup="menu"
                aria-label={tr("header.account")}
              >
                {session ? (
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-brand-600 text-[11px] font-bold text-white">
                    {session.name.slice(0, 1).toUpperCase()}
                  </span>
                ) : (
                  <User className="h-[21px] w-[21px]" strokeWidth={1.7} />
                )}
              </button>
              {accountOpen && (
                <>
                  <button className="fixed inset-0 z-10 cursor-default" aria-hidden onClick={() => setAccountOpen(false)} tabIndex={-1} />
                  <div className="absolute right-0 z-20 mt-2 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white py-1.5 shadow-pop dark:border-slate-800 dark:bg-slate-900" role="menu">
                    {session ? (
                      <>
                        <div className="px-4 py-2.5">
                          <p className="truncate text-sm font-semibold text-ink dark:text-white">{session.name}</p>
                          <p className="truncate text-xs text-slate-500">{session.email}</p>
                        </div>
                        <div className="my-1 h-px bg-slate-100 dark:bg-slate-800" />
                        <Link href={dashboardHref} onClick={() => setAccountOpen(false)} className="flex items-center gap-2.5 px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800">
                          <LayoutDashboard className="h-4 w-4 text-slate-400" /> Tableau de bord
                        </Link>
                        <Link href="/account/orders" onClick={() => setAccountOpen(false)} className="flex items-center gap-2.5 px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800">
                          <Package className="h-4 w-4 text-slate-400" /> Mes commandes
                        </Link>
                        <Link href="/account/wishlist" onClick={() => setAccountOpen(false)} className="flex items-center gap-2.5 px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800">
                          <Heart className="h-4 w-4 text-slate-400" /> Ma wishlist
                        </Link>
                        {session.role === "VENDEUR" && (
                          <Link href="/vendor" onClick={() => setAccountOpen(false)} className="flex items-center gap-2.5 px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800">
                            <Store className="h-4 w-4 text-slate-400" /> Espace vendeur
                          </Link>
                        )}
                        {session.role === "ADMIN" && (
                          <Link href="/admin" onClick={() => setAccountOpen(false)} className="flex items-center gap-2.5 px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800">
                            <ShieldCheck className="h-4 w-4 text-slate-400" /> Administration
                          </Link>
                        )}
                        <div className="my-1 h-px bg-slate-100 dark:bg-slate-800" />
                        <form action={logoutAction}>
                          <button className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10" role="menuitem">
                            <LogOut className="h-4 w-4" /> Déconnexion
                          </button>
                        </form>
                      </>
                    ) : (
                      <div className="p-3">
                        <Link href="/login" className="btn-dark w-full" onClick={() => setAccountOpen(false)}>
                          Connexion
                        </Link>
                        <Link href="/register" className="mt-2 flex w-full items-center justify-center rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold hover:border-brand-500 dark:border-slate-700" onClick={() => setAccountOpen(false)}>
                          Créer un compte
                        </Link>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            <Link
              href="/account/wishlist"
              className="hidden rounded-full p-2 text-slate-700 hover:bg-slate-100 sm:block dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Favoris"
            >
              <Heart className="h-[21px] w-[21px]" strokeWidth={1.7} />
            </Link>

            <Link
              href="/cart"
              className="relative rounded-full p-2 text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label={`${tr("header.cart")}, ${count}`}
            >
              <ShoppingBag className="h-[21px] w-[21px]" strokeWidth={1.7} />
              <span className="absolute -right-0.5 top-0 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-white">
                {count}
              </span>
            </Link>
          </div>
        </div>
      </div>

      {/* mobile panel */}
      {mobileOpen && (
        <div className="border-b border-slate-200 bg-white px-4 pb-5 pt-3 lg:hidden dark:border-slate-800 dark:bg-slate-950">
          <form onSubmit={submitSearch} className="mb-3 flex gap-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("search.placeholder")} aria-label="Rechercher" className="input" />
            <button className="btn-dark" type="submit">
              <Search className="h-4 w-4" />
            </button>
          </form>
          <nav className="grid gap-1">
            {navLinks.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800">
                {tr(l.key)}
              </Link>
            ))}
            {categories.map((c) => (
              <Link key={c.slug} href={`/products?category=${c.slug}`} onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800">
                {c.name}
              </Link>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Link href="/login" onClick={() => setMobileOpen(false)} className="btn-dark">
                Connexion
              </Link>
              <Link href="/register" onClick={() => setMobileOpen(false)} className="btn-outline">
                S&apos;inscrire
              </Link>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <LocaleSwitcher locale={locale} />
              <ThemeToggle />
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
