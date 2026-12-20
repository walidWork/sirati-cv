"use client";

import { usePathname, useRouter } from "next/navigation";

import { LOCALES, type Locale } from "@/lib/i18n/config";
import { cx } from "@/components/ui";

/** Switches the locale segment of the current URL and remembers the choice. */
export function LocaleSwitcher({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  const router = useRouter();

  function switchTo(next: Locale) {
    if (next === locale) return;
    const segments = pathname.split("/");
    segments[1] = next;
    document.cookie = `NEXT_LOCALE=${next}; path=/; max-age=31536000; samesite=lax`;
    router.push(segments.join("/") || `/${next}`);
  }

  return (
    <div
      className="flex items-center gap-0.5 rounded-full border border-line bg-white p-0.5"
      role="group"
      aria-label="Language"
    >
      {LOCALES.map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => switchTo(code)}
          aria-pressed={code === locale}
          className={cx(
            "rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide transition-colors",
            code === locale ? "bg-ink text-white" : "text-ink-soft hover:text-ink",
          )}
        >
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
