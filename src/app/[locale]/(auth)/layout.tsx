import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { isLocale } from "@/lib/i18n/config";
import { t } from "@/lib/i18n/dictionaries";

export default async function AuthLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-5 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center justify-between">
          <Link href={`/${locale}`} className="font-display text-2xl font-semibold tracking-tight">
            {t(locale, "brand")}
          </Link>
          <LocaleSwitcher locale={locale} />
        </div>
        {children}
      </div>
    </div>
  );
}
