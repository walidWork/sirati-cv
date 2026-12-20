import { Suspense } from "react";
import { notFound } from "next/navigation";

import { DashboardClient } from "@/components/DashboardClient";
import { isLocale } from "@/lib/i18n/config";

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <Suspense fallback={null}>
      <DashboardClient uiLocale={locale} />
    </Suspense>
  );
}
