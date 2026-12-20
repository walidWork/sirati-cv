import { notFound } from "next/navigation";

import { PrintView } from "@/components/PrintView";
import { isLocale } from "@/lib/i18n/config";

export default async function PrintPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  return <PrintView id={id} uiLocale={locale} />;
}
