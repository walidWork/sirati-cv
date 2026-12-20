export const LOCALES = ["ar", "fr", "en"] as const;

export type Locale = (typeof LOCALES)[number];

/**
 * French first: the primary market is France + Maghreb. Arabic and English
 * are first-class, not translations bolted on afterwards.
 */
export const DEFAULT_LOCALE: Locale = "fr";

export const LOCALE_LABELS: Record<Locale, string> = {
  ar: "العربية",
  fr: "Français",
  en: "English",
};

export const LOCALE_DIR: Record<Locale, "rtl" | "ltr"> = {
  ar: "rtl",
  fr: "ltr",
  en: "ltr",
};

/**
 * `ar-MA` (not bare `ar`): Moroccan French/Arabic CVs conventionally use
 * Latin digits. Arabic-Indic numerals are a known source of ATS mis-parsing,
 * so we never emit them in a CV.
 */
export const INTL_LOCALE: Record<Locale, string> = {
  ar: "ar-MA-u-nu-latn",
  fr: "fr-FR",
  en: "en-GB",
};

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

export function localeFromPathname(pathname: string): Locale | null {
  const first = pathname.split("/")[1] ?? "";
  return isLocale(first) ? first : null;
}
