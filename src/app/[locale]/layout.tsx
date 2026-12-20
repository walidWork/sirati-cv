import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";

import { DEFAULT_LOCALE, LOCALE_DIR, LOCALES, isLocale } from "@/lib/i18n/config";
import { t } from "@/lib/i18n/dictionaries";
import { RESUME_CSS, RESUME_FONT_FACES } from "@/templates/resumeStyles";

import "../globals.css";

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const l = isLocale(locale) ? locale : DEFAULT_LOCALE;
  const titles = {
    ar: "سيرتي — سيرة ذاتية واضحة تقرؤها الأنظمة",
    fr: "Sirati — Un CV clair, lisible par les recruteurs et les ATS",
    en: "Sirati — A CV that software can read and recruiters remember",
  } as const;
  return {
    title: { default: titles[l], template: `%s · ${t(l, "brand")}` },
    description: t(l, "landing.subtitle"),
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return (
    <html lang={locale} dir={LOCALE_DIR[locale]}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Inter:wght@400;500;600;700;800&family=Source+Serif+4:opsz,wght@8..60,400;8..60,600;8..60,700&display=swap"
          rel="stylesheet"
        />
        {/* Resume fonts + stylesheet: the same CSS is inlined into exported HTML
            (with the fonts as data URLs) so preview and PDF share everything. */}
        <style dangerouslySetInnerHTML={{ __html: `${RESUME_FONT_FACES}\n${RESUME_CSS}` }} />
      </head>
      <body className="min-h-screen font-sans antialiased">{children}</body>
    </html>
  );
}
