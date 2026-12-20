import { Suspense } from "react";
import { notFound } from "next/navigation";

import { AuthForm } from "@/components/AuthForm";
import { isLocale } from "@/lib/i18n/config";

export default async function LoginPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <Suspense fallback={null}>
      <AuthForm mode="login" locale={locale} />
    </Suspense>
  );
}
