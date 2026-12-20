import type { ReactNode } from "react";
import { notFound } from "next/navigation";

import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { isLocale } from "@/lib/i18n/config";
import { getCurrentUser } from "@/lib/supabase/server";

export default async function MarketingLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const user = await getCurrentUser();

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader locale={locale} signedIn={Boolean(user)} />
      <div className="flex-1">{children}</div>
      <SiteFooter locale={locale} />
    </div>
  );
}
