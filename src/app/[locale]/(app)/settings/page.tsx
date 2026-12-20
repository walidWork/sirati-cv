import { notFound } from "next/navigation";

import { SettingsClient } from "@/components/SettingsClient";
import { isLocale } from "@/lib/i18n/config";
import { getCurrentUser } from "@/lib/supabase/server";

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const user = await getCurrentUser();
  return <SettingsClient uiLocale={locale} email={user?.email ?? null} />;
}
