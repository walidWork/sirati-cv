import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { DEFAULT_LOCALE, isLocale } from "@/lib/i18n/config";
import { supabaseConfigured, supabaseEnv } from "@/lib/supabase/config";

function safeNextPath(raw: string | null): { next: string; locale: string } {
  let locale: string = DEFAULT_LOCALE;
  if (raw && raw.startsWith("/") && !raw.startsWith("//")) {
    const first = raw.split("/")[1] ?? "";
    if (isLocale(first)) locale = first;
    return { next: raw, locale };
  }
  return { next: `/${locale}/dashboard`, locale };
}

/**
 * OAuth + email-link callback.
 *
 * Supabase redirects here with `?code=…` (PKCE) after Google sign-in or email
 * confirmation, or with `?error=…&error_code=…` when the provider refused.
 * We exchange the code for a session cookie, then send the user on to `next`.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const { next, locale } = safeNextPath(url.searchParams.get("next"));

  const errorCode =
    url.searchParams.get("error_code") ?? url.searchParams.get("error");
  const errorDescription = url.searchParams.get("error_description");

  if (errorCode) {
    const target = new URL(`/${locale}/login`, url.origin);
    target.searchParams.set(
      "error",
      errorCode === "access_denied" ? "access_denied" : "oauth",
    );
    return NextResponse.redirect(target);
  }

  if (code && supabaseConfigured()) {
    const { url: supabaseUrl, anonKey } = supabaseEnv();
    const cookieStore = await cookies();
    const supabase = createServerClient(supabaseUrl, anonKey, {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Ignore: the proxy will refresh the session on the next request.
          }
        },
      },
    });
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      console.error("[auth/callback]", error.message, errorDescription ?? "");
      const target = new URL(`/${locale}/login`, url.origin);
      target.searchParams.set("error", "oauth");
      return NextResponse.redirect(target);
    }
  }

  return NextResponse.redirect(new URL(next, url.origin));
}
