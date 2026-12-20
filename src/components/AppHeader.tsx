"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import type { Locale } from "@/lib/i18n/config";
import { t } from "@/lib/i18n/dictionaries";
import { getSupabaseBrowser } from "@/lib/supabase/client";

export function AppHeader({ locale, email }: { locale: Locale; email: string | null }) {
  const router = useRouter();

  async function signOut() {
    const supabase = getSupabaseBrowser();
    if (supabase) await supabase.auth.signOut();
    router.push(`/${locale}`);
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-30 border-b border-line/80 bg-paper/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1500px] items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-4 sm:gap-6">
          <Link
            href={`/${locale}`}
            className="font-display text-xl font-semibold tracking-tight"
          >
            {t(locale, "brand")}
          </Link>
          <Link
            href={`/${locale}/dashboard`}
            className="text-sm text-ink-soft transition-colors hover:text-ink"
          >
            {t(locale, "nav.dashboard")}
          </Link>
          <Link
            href={`/${locale}/templates`}
            className="hidden text-sm text-ink-soft transition-colors hover:text-ink sm:inline"
          >
            {t(locale, "nav.templates")}
          </Link>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {email ? (
            <span className="hidden max-w-44 truncate text-xs text-ink-soft lg:inline" dir="ltr">
              {email}
            </span>
          ) : null}
          <LocaleSwitcher locale={locale} />
          {email ? (
            <button
              type="button"
              onClick={signOut}
              className="rounded-md px-2.5 py-1.5 text-sm text-ink-soft transition-colors hover:bg-black/5 hover:text-ink"
            >
              {t(locale, "nav.logout")}
            </button>
          ) : null}
        </div>
      </div>
    </header>
  );
}
