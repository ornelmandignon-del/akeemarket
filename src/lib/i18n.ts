import "server-only";
import { cookies, headers } from "next/headers";
import type { LocaleCode } from "./i18n-shared";
export type Locale = LocaleCode;
export { LOCALES } from "./i18n-shared";

import { dict as _dict } from "./i18n-dict";
export const dict = _dict;

type Dict = typeof dict.fr;
export type TKey = keyof Dict;

export async function getLocale(): Promise<Locale> {
  const l = (await cookies()).get("akee_locale")?.value;
  if (l && (dict as any)[l]) return l as Locale;
  const accept = (await headers()).get("accept-language") ?? "";
  const first = accept.split(",")[0]?.split(";")[0]?.trim().toLowerCase().slice(0, 2) ?? "";
  if ((dict as any)[first]) return first as Locale;
  return "fr";
}

export function t(locale: Locale, key: TKey): string {
  return ((dict as any)[locale]?.[key] ?? dict.fr[key]) as string;
}

export async function getT() {
  const locale = await getLocale();
  const tr = (key: TKey) => t(locale, key);
  return { locale, tr };
}

export const INTL_LOCALE_SERVER: Record<Locale, string> = {
  fr: "fr-FR", en: "en-GB", it: "it-IT", de: "de-DE", sl: "sl-SI", sk: "sk-SK", ro: "ro-RO",
};
export { INTL_LOCALE_SERVER as INTL_LOCALE };