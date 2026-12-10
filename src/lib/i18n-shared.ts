export type LocaleCode = "fr" | "en" | "it";
export const LOCALES: { code: LocaleCode; label: string; flag: string }[] = [
  { code: "fr", label: "Français", flag: "FR" },
  { code: "en", label: "English", flag: "EN" },
  { code: "it", label: "Italiano", flag: "IT" },
];
export const INTL_LOCALE: Record<LocaleCode, string> = { fr: "fr-FR", en: "en-GB", it: "it-IT" };
