import Link from "next/link";

import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { buttonClass } from "@/components/ui";
import type { Locale } from "@/lib/i18n/config";
import { t } from "@/lib/i18n/dictionaries";

export function SiteHeader({
  locale,
  signedIn,
}: {
  locale: Locale;
  signedIn: boolean;
}) {
  return (
    <header className="border-b border-line/70">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link
          href={`/${locale}`}
          className="font-display text-[22px] font-semibold tracking-tight"
        >
          {t(locale, "brand")}
        </Link>

        <nav className="flex items-center gap-1.5 sm:gap-3">
          <Link
            href={`/${locale}/templates`}
            className="hidden rounded-md px-3 py-2 text-sm text-ink-soft transition-colors hover:text-ink sm:inline-block"
          >
            {t(locale, "nav.templates")}
          </Link>

          {signedIn ? (
            <Link href={`/${locale}/dashboard`} className={buttonClass("primary", "sm")}>
              {t(locale, "nav.dashboard")}
            </Link>
          ) : (
            <>
              <Link
                href={`/${locale}/login`}
                className="rounded-md px-2.5 py-2 text-sm text-ink-soft transition-colors hover:text-ink"
              >
                {t(locale, "nav.login")}
              </Link>
              <Link
                href={`/${locale}/signup`}
                className={buttonClass("primary", "sm", "hidden sm:inline-flex")}
              >
                {t(locale, "nav.signup")}
              </Link>
            </>
          )}

          <LocaleSwitcher locale={locale} />
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter({ locale }: { locale: Locale }) {
  return (
    <footer className="mt-24 border-t border-line/70">
      <div className="mx-auto flex max-w-6xl flex-col justify-between gap-3 px-5 py-8 text-sm text-ink-soft sm:flex-row sm:items-center sm:px-8">
        <p>
          <span className="font-display text-base font-semibold text-ink">
            {t(locale, "brand")}
          </span>
          <span className="mx-2 text-line">·</span>
          {t(locale, "landing.footer")}
        </p>
        <p className="text-xs">
          {t(locale, "landing.atsBullet1")}
        </p>
      </div>
    </footer>
  );
}
