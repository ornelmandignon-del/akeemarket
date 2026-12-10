export type LocaleCode = "fr" | "en" | "it" | "de" | "sl" | "sk" | "ro";
export const LOCALES: { code: LocaleCode; label: string; flag: string }[] = [
  { code: "fr", label: "Français", flag: "FR" },
  { code: "en", label: "English", flag: "EN" },
  { code: "it", label: "Italiano", flag: "IT" },
  { code: "de", label: "Deutsch", flag: "DE" },
  { code: "sl", label: "Slovenščina", flag: "SI" },
  { code: "sk", label: "Slovenčina", flag: "SK" },
  { code: "ro", label: "Română", flag: "RO" },
];
export const INTL_LOCALE: Record<LocaleCode, string> = {
  fr: "fr-FR",
  en: "en-GB",
  it: "it-IT",
  de: "de-DE",
  sl: "sl-SI",
  sk: "sk-SK",
  ro: "ro-RO",
};