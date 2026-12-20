"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Button, Card, Field, Select } from "@/components/ui";
import { LOCALES, LOCALE_LABELS, type Locale } from "@/lib/i18n/config";
import { t } from "@/lib/i18n/dictionaries";
import { getSupabaseBrowser } from "@/lib/supabase/client";

export function SettingsClient({
  uiLocale,
  email,
}: {
  uiLocale: Locale;
  email: string | null;
}) {
  const l = uiLocale;
  const router = useRouter();
  const supabase = getSupabaseBrowser();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function changeLocale(next: Locale) {
    document.cookie = `NEXT_LOCALE=${next}; path=/; max-age=31536000; samesite=lax`;
    if (supabase) {
      void supabase.auth.getUser().then(({ data }) => {
        if (data.user) {
          void supabase
            .from("profiles")
            .update({ preferred_locale: next })
            .eq("id", data.user.id);
        }
      });
    }
    router.push(`/${next}/settings`);
  }

  async function signOut() {
    if (supabase) await supabase.auth.signOut();
    router.push(`/${l}`);
    router.refresh();
  }

  async function deleteAccount() {
    if (!window.confirm(`${t(l, "settings.deleteAccount")}?`)) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/account/delete", { method: "POST" });
      if (!response.ok) {
        setError(t(l, "errors.generic"));
        return;
      }
      if (supabase) await supabase.auth.signOut();
      router.push(`/${l}`);
      router.refresh();
    } catch {
      setError(t(l, "errors.generic"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-5 py-10 sm:px-8">
      <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
        {t(l, "settings.title")}
      </h1>

      {error ? (
        <p role="alert" className="mt-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <Card className="mt-8 p-5">
        <h2 className="font-display text-xl font-semibold">{t(l, "settings.profile")}</h2>
        {email ? (
          <p className="mt-2 text-sm text-ink-soft" dir="ltr">
            {email}
          </p>
        ) : (
          <p className="mt-2 text-sm text-ink-soft">{t(l, "settings.localOnly")}</p>
        )}

        <div className="mt-5 max-w-xs">
          <Field label={t(l, "settings.preferredLanguage")}>
            <Select value={l} onChange={(e) => changeLocale(e.target.value as Locale)}>
              {LOCALES.map((code) => (
                <option key={code} value={code}>
                  {LOCALE_LABELS[code]}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        {supabase ? (
          <Button variant="secondary" className="mt-5" onClick={signOut}>
            {t(l, "settings.signOut")}
          </Button>
        ) : null}
      </Card>

      <Card className="mt-6 p-5">
        <h2 className="font-display text-xl font-semibold">{t(l, "settings.privacyTitle")}</h2>
        <p className="mt-2 text-sm text-ink-soft">
          {t(l, "settings.privacyBody")}
        </p>
        <a
          href="/PRIVACY.md"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-block text-sm font-medium text-accent underline"
        >
          {t(l, "settings.viewPrivacyPolicy")}
        </a>
      </Card>

      {supabase ? (
        <Card className="mt-6 border-red-200 p-5">
          <h2 className="font-display text-xl font-semibold text-red-800">
            {t(l, "settings.dangerZone")}
          </h2>
          <p className="mt-2 text-sm text-ink-soft">{t(l, "dashboard.deleteConfirm")}</p>
          <Button variant="danger" className="mt-4" onClick={deleteAccount} disabled={busy}>
            {busy ? t(l, "common.loading") : t(l, "settings.deleteAccount")}
          </Button>
        </Card>
      ) : null}
    </main>
  );
}
