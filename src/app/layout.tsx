import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Inter, Poppins } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { Chatbot } from "@/components/chatbot";
import { ServiceWorkerRegister } from "@/components/sw-register";
import { GoogleTranslate } from "@/components/google-translate";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getLocale } from "@/lib/i18n";
import { cartCount } from "@/lib/cart";
import { getSiteSettings, safeColor, safeGoogleId } from "@/lib/site-settings";

/** Titre, description, favicon et vérification viennent des paramètres admin. */
export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const index = settings.robotsIndex !== "false";
  const keywords = settings.seoKeywords.split(",").map((k) => k.trim()).filter(Boolean);

  return {
    title: {
      default: settings.seoTitle || settings.siteName,
      template: `%s | ${settings.siteName}`,
    },
    description: settings.seoDescription,
    keywords,
    applicationName: settings.pwaName,
    manifest: "/manifest.webmanifest",
    icons: { icon: settings.favicon, shortcut: settings.favicon, apple: settings.favicon },
    openGraph: {
      title: settings.seoTitle || settings.siteName,
      description: settings.seoDescription,
      type: "website",
      locale: "fr_FR",
      siteName: settings.siteName,
      images: settings.ogImage ? [{ url: settings.ogImage }] : undefined,
    },
    robots: { index, follow: index },
    verification: settings.googleSiteVerification ? { google: settings.googleSiteVerification } : undefined,
  };
}

export async function generateViewport(): Promise<Viewport> {
  const settings = await getSiteSettings();
  return { themeColor: safeColor(settings.themeColor), width: "device-width", initialScale: 1 };
}

// Fonts are served from our own domain (no blocking request to Google Fonts).
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-inter", display: "swap" });
const poppins = Poppins({ subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--font-poppins", display: "swap" });

// Light is the default theme: the dark class is added only when the visitor chose it.
const themeScript = `(function(){try{var t=localStorage.getItem('akee-theme');if(t==='dark')document.documentElement.classList.add('dark');}catch(e){}})();`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [session, locale, categories, settings] = await Promise.all([
    getSession(),
    getLocale(),
    prisma.category.findMany({ where: { parentId: null }, orderBy: { position: "asc" }, include: { children: true } }),
    getSiteSettings(),
  ]);

  const gaId = settings.googleAnalyticsId ? safeGoogleId(settings.googleAnalyticsId) : "";
  const gtmId = settings.googleTagManagerId ? safeGoogleId(settings.googleTagManagerId) : "";

  return (
    <html lang={locale} className={`${inter.variable} ${poppins.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {gtmId && (
          <Script
            id="gtm"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');`,
            }}
          />
        )}
        {gaId && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
            <Script
              id="ga4"
              strategy="afterInteractive"
              dangerouslySetInnerHTML={{
                __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}');`,
              }}
            />
          </>
        )}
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
        <GoogleTranslate locale={locale} />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
