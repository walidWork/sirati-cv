"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import { Button, Field, Input } from "@/components/ui";
import type { Locale } from "@/lib/i18n/config";
import { t } from "@/lib/i18n/dictionaries";
import { getSupabaseBrowser } from "@/lib/supabase/client";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 shrink-0">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.1 3.54-5.17 3.54-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.08 7.95-2.91l-3.88-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.37-2.28V6.63H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.37l3.98-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.63l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75Z"
      />
    </svg>
  );
}

export function AuthForm({ mode, locale }: { mode: "login" | "signup"; locale: Locale }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = getSupabaseBrowser();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState<string | null>(() => {
    const code = searchParams.get("error");
    if (!code) return null;
    return code === "access_denied"
      ? t(locale, "auth.oauthCancelled")
      : t(locale, "auth.oauthFailed");
  });
  const [notice, setNotice] = useState<string | null>(null);

  const isSignup = mode === "signup";

  function safeNext(): string {
    const next = searchParams.get("next");
    if (next && next.startsWith("/") && !next.startsWith("//")) return next;
    return `/${locale}/dashboard`;
  }

  function switchHref(): string {
    const next = searchParams.get("next");
    const base = `/${locale}/${isSignup ? "login" : "signup"}`;
    return next && next.startsWith("/") && !next.startsWith("//")
      ? `${base}?next=${encodeURIComponent(next)}`
      : base;
  }

  async function handleGoogle() {
    if (!supabase) return;
    setGoogleBusy(true);
    setError(null);
    setNotice(null);
    try {
      // PKCE flow (the default for @supabase/ssr browser clients): Supabase
      // redirects back to /auth/callback?code=… where the server exchanges the
      // code for a session cookie.
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext())}`,
          queryParams: { prompt: "select_account" },
        },
      });
      if (oauthError) {
        setError(t(locale, "auth.oauthFailed"));
        setGoogleBusy(false);
      }
      // On success the browser is navigating to Google; keep the button busy.
    } catch {
      setError(t(locale, "auth.oauthFailed"));
      setGoogleBusy(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError(null);
    setNotice(null);

    try {
      if (isSignup) {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName, locale },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext())}`,
          },
        });
        if (signUpError) {
          setError(signUpError.message);
          return;
        }
        if (data.session) {
          router.push(safeNext());
          router.refresh();
        } else {
          setNotice(t(locale, "auth.checkEmail"));
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInError) {
          setError(
            signInError.status === 400
              ? t(locale, "auth.invalid")
              : signInError.message || t(locale, "errors.generic"),
          );
          return;
        }
        router.push(safeNext());
        router.refresh();
      }
    } catch {
      setError(t(locale, "errors.generic"));
    } finally {
      setBusy(false);
    }
  }

  // Local draft mode: no Supabase configured, so no accounts — but the editor
  // is still usable with browser-local drafts.
  if (!supabase) {
    return (
      <div className="rounded-xl border border-line bg-white p-6">
        <h1 className="font-display text-2xl font-semibold tracking-tight">
          {t(locale, isSignup ? "auth.signUpTitle" : "auth.signInTitle")}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">
          {t(locale, "auth.localNotice")}
        </p>
        <Button
          className="mt-5 w-full"
          onClick={() => router.push(`/${locale}/dashboard`)}
        >
          {t(locale, "auth.localCta")}
        </Button>
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-display text-3xl font-semibold tracking-tight">
        {t(locale, isSignup ? "auth.signUpTitle" : "auth.signInTitle")}
      </h1>
      <p className="mt-2 text-sm text-ink-soft">
        {t(locale, isSignup ? "auth.signUpSubtitle" : "auth.signInSubtitle")}
      </p>

      <div className="mt-7 grid gap-3">
        {error ? (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}
        {notice ? (
          <p role="status" className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            {notice}
          </p>
        ) : null}

        <Button
          type="button"
          variant="secondary"
          onClick={handleGoogle}
          disabled={googleBusy || busy}
          className="w-full"
        >
          {googleBusy ? null : <GoogleIcon />}
          {googleBusy ? t(locale, "auth.redirecting") : t(locale, "auth.continueWithGoogle")}
        </Button>

        <div className="my-1 flex items-center gap-3 text-xs text-ink-soft">
          <span className="h-px flex-1 bg-line" />
          <span>{t(locale, "auth.or")}</span>
          <span className="h-px flex-1 bg-line" />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-4">
        {isSignup ? (
          <Field label={t(locale, "auth.fullName")}>
            <Input
              name="fullName"
              autoComplete="name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </Field>
        ) : null}

        <Field label={t(locale, "auth.email")}>
          <Input
            type="email"
            name="email"
            autoComplete="email"
            required
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>

        <Field label={t(locale, "auth.password")}>
          <Input
            type="password"
            name="password"
            autoComplete={isSignup ? "new-password" : "current-password"}
            required
            minLength={8}
            dir="ltr"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>

        <Button type="submit" disabled={busy || googleBusy} className="mt-1 w-full">
          {busy ? t(locale, "common.loading") : t(locale, isSignup ? "auth.signUp" : "auth.signIn")}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-soft">
        {t(locale, isSignup ? "auth.haveAccount" : "auth.noAccount")}{" "}
        <Link
          href={switchHref()}
          className="font-medium text-ink underline underline-offset-4"
        >
          {t(locale, isSignup ? "auth.signIn" : "auth.signUp")}
        </Link>
      </p>
    </div>
  );
}
