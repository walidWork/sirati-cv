import { notFound } from "next/navigation";

import { EditorClient } from "@/components/EditorClient";
import { isLocale } from "@/lib/i18n/config";

export default async function EditorPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  return <EditorClient id={id} uiLocale={locale} />;
}
