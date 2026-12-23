import * as React from "react";
import { prisma } from "@/lib/prisma";

// React.cache exists in the Next.js server runtime; in plain Node tests it is missing.
const memoize = typeof (React as { cache?: unknown }).cache === "function"
  ? (React as unknown as { cache: <T>(fn: T) => T }).cache
  : <T,>(fn: T) => fn;

/**
 * Paramètres modifiables depuis l'admin. Les défauts servent quand la clé
 * n'existe pas encore en base : aucune migration n'est nécessaire.
 */
export const SITE_SETTING_DEFAULTS = {
  siteName: "Akeemarket",
  tagline: "Achetez malin, vendez librement",
  supportEmail: "support@akeemarket.com",
  defaultCurrency: "EUR",
  taxRate: "20",
  defaultCommission: "10",
  themeColor: "#0F4C81",
  favicon: "/icon.svg",
  pwaName: "Akeemarket",
  pwaShortName: "Akeemarket",
  pwaDescription: "La marketplace multi-vendeurs : achetez malin, vendez librement.",
  adminPwaName: "Akeemarket Admin",
  adminPwaShortName: "Akee Admin",
  seoTitle: "Akeemarket — Achetez malin, vendez librement",
  seoDescription:
    "Akeemarket est la marketplace multi-vendeurs qui connecte créateurs, commerçants et acheteurs. Mode, électronique, maison, beauté et artisanat, livrés chez vous.",
  seoKeywords: "marketplace, Afrique, artisanat, e-commerce, vendeur, Akeemarket",
  ogImage: "",
  robotsIndex: "true",
  googleAnalyticsId: "",
  googleTagManagerId: "",
  googleSiteVerification: "",
  googleAdsId: "",
  googleMapsKey: "",
  // Coordonnées du virement bancaire, le seul moyen de paiement proposé.
  bankTransferEnabled: "true",
  bankAccountHolder: "Akeemarket",
  bankName: "",
  bankIban: "",
  bankBic: "",
  bankTransferInstructions: "Indiquez le numéro de commande comme référence du virement.",
  // Envoi des emails (Resend), modifiable dans l'admin. Vide = mode démo.
  resendApiKey: "",
  mailFrom: "",
} as const;

export type SiteSettingKey = keyof typeof SITE_SETTING_DEFAULTS;
export type SiteSettings = Record<SiteSettingKey, string>;

export const SITE_SETTING_KEYS = Object.keys(SITE_SETTING_DEFAULTS) as SiteSettingKey[];

function normalize(key: SiteSettingKey, value: string | undefined): string {
  const fallback = SITE_SETTING_DEFAULTS[key];
  const text = (value ?? "").trim();
  return text === "" && fallback !== "" ? fallback : text;
}

/** Écrit un paramètre en base (crée la clé si besoin). */
export async function setSetting(key: SiteSettingKey, value: string): Promise<void> {
  await prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
}

/** Lit tous les paramètres une fois par requête. */
export const getSiteSettings = memoize(async (): Promise<SiteSettings> => {
  const rows = await prisma.setting.findMany({ where: { key: { in: SITE_SETTING_KEYS as unknown as string[] } } });
  const stored = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const out = {} as SiteSettings;
  for (const key of SITE_SETTING_KEYS) out[key] = normalize(key, stored[key]);
  return out;
});

/** Nettoyage des identifiants Google avant injection dans une balise script. */
export function safeGoogleId(value: string): string {
  return value.trim().replace(/[^A-Za-z0-9-]/g, "").slice(0, 40);
}

export function safeColor(value: string): string {
  return /^#[0-9a-fA-F]{3,8}$/.test(value.trim()) ? value.trim() : SITE_SETTING_DEFAULTS.themeColor;
}
