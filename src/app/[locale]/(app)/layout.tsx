import type { ReactNode } from "react";
import { notFound, redirect } from "next/navigation";

import { AppHeader } from "@/components/AppHeader";
import { isLocale } from "@/lib/i18n/config";
import { getCurrentUser, getSupabaseServer } from "@/lib/supabase/server";

export default async function AppLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  // Defence in depth: the proxy already guards these routes. Without Supabase
  // configured the app runs in local draft mode and no account is required.
  const supabase = await getSupabaseServer();
  const user = await getCurrentUser();
  if (supabase && !user) redirect(`/${locale}/login`);

  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader locale={locale} email={user?.email ?? null} />
      <div className="flex-1">{children}</div>
    </div>
  );
}
