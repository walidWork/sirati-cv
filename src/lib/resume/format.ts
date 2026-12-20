import { INTL_LOCALE, type Locale } from "@/lib/i18n/config";

import type { DateStyle, ResumeItem } from "./schema";

const PRESENT: Record<Locale, string> = {
  en: "Present",
  fr: "Aujourd'hui",
  ar: "حتى الآن",
};

/**
 * Dates are stored as `YYYY` or `YYYY-MM` and formatted per CV language.
 *
 * `numeric` (MM/YYYY) is the default because it is the most reliably parsed
 * format across applicant tracking systems. Arabic always uses Latin digits:
 * Arabic-Indic numerals are a well-known source of mis-parsing.
 */
export function formatMonth(
  value: string,
  locale: Locale,
  style: DateStyle,
): string {
  if (!value) return "";
  const [year, month] = value.split("-");
  if (!month) return year;
  if (style === "numeric") return `${month}/${year}`;

  const date = new Date(Number(year), Number(month) - 1, 1);
  return new Intl.DateTimeFormat(INTL_LOCALE[locale], {
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatRange(
  item: Pick<ResumeItem, "start" | "end" | "current">,
  locale: Locale,
  style: DateStyle,
): string {
  const start = formatMonth(item.start, locale, style);
  const end = item.current ? PRESENT[locale] : formatMonth(item.end, locale, style);

  if (start && end) return `${start} – ${end}`;
  return start || end;
}

export function formatTimestamp(iso: string, locale: Locale): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(INTL_LOCALE[locale], {
    dateStyle: "medium",
  }).format(date);
}

export function presentLabel(locale: Locale): string {
  return PRESENT[locale];
}
