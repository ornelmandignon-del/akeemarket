import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { Chatbot } from "@/components/chatbot";
import { ServiceWorkerRegister } from "@/components/sw-register";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getLocale } from "@/lib/i18n";
import { cartCount } from "@/lib/cart";

export const metadata: Metadata = {
  title: {
    default: "Akeemarket — Achetez malin, vendez librement",
    template: "%s | Akeemarket",
  },
  description:
    "Akeemarket est la marketplace multi-vendeurs qui connecte créateurs, commerçants et acheteurs. Mode, électronique, maison, beauté et artisanat, livrés chez vous.",
  keywords: ["marketplace", "Afrique", "artisanat", "e-commerce", "vendeur", "Akeemarket"],
  openGraph: {
    title: "Akeemarket — Achetez malin, vendez librement",
    description: "Marketplace multi-vendeurs : mode, électronique, maison, beauté et artisanat.",
    type: "website",
    locale: "fr_FR",
    siteName: "Akeemarket",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#0F4C81",
  width: "device-width",
  initialScale: 1,
};

// Light is the default theme: the dark class is added only when the visitor chose it.
const themeScript = `(function(){try{var t=localStorage.getItem('akee-theme');if(t==='dark')document.documentElement.classList.add('dark');}catch(e){}})();`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [session, locale, categories] = await Promise.all([
    getSession(),
    getLocale(),
    prisma.category.findMany({ where: { parentId: null }, orderBy: { position: "asc" }, include: { children: true } }),
  ]);

  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Poppins:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen font-body">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-brand-600 focus:px-4 focus:py-2 focus:text-white"
        >
          Aller au contenu
        </a>
        <Header
          locale={locale}
          session={session}
          count={await cartCount()}
          categories={categories.map((c) => ({ name: c.name, slug: c.slug, children: c.children.map((s) => ({ name: s.name, slug: s.slug })) }))}
        />
        <main id="main">{children}</main>
        <Footer locale={locale} />
        <Chatbot locale={locale} />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
