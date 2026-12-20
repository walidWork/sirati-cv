import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { DEFAULT_LOCALE, isLocale, type Locale } from "@/lib/i18n/config";
import { supabaseConfigured, supabaseEnv } from "@/lib/supabase/config";

const PROTECTED_PREFIXES = ["dashboard", "editor", "settings"];
const AUTH_PAGES = ["login", "signup"];

function detectLocale(request: NextRequest): Locale {
  const cookie = request.cookies.get("NEXT_LOCALE")?.value;
  if (cookie && isLocale(cookie)) return cookie;

  const header = request.headers.get("accept-language") ?? "";
  for (const part of header.split(",")) {
    const base = (part.split(";")[0] ?? "").trim().toLowerCase().split("-")[0] ?? "";
    if (isLocale(base)) return base;
  }
  return DEFAULT_LOCALE;
}

/**
 * Next.js 16 proxy (formerly middleware):
 *  1. redirects un-prefixed paths to `/{locale}/…`
 *  2. refreshes the Supabase session cookie
 *  3. guards the app routes
 *
 * This is a convenience layer only. RLS in Postgres is the real boundary.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const segments = pathname.split("/").filter(Boolean);
  const first = segments[0] ?? "";

  if (!isLocale(first)) {
    const locale = detectLocale(request);
    const url = request.nextUrl.clone();
    url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
    return NextResponse.redirect(url);
  }

  const locale = first;
  const rest = segments.slice(1).join("/");
  let response = NextResponse.next({ request });

  if (supabaseConfigured()) {
    const { url, anonKey } = supabaseEnv();
    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    });

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const isProtected = PROTECTED_PREFIXES.some(
      (prefix) => rest === prefix || rest.startsWith(`${prefix}/`),
    );
    const isAuthPage = AUTH_PAGES.includes(rest);

    if (isProtected && !user) {
      const target = request.nextUrl.clone();
      target.pathname = `/${locale}/login`;
      target.search = `next=${encodeURIComponent(pathname + search)}`;
      return NextResponse.redirect(target);
    }

    if (isAuthPage && user) {
      const target = request.nextUrl.clone();
      target.pathname = `/${locale}/dashboard`;
      target.search = "";
      return NextResponse.redirect(target);
    }
  }

  return response;
}

export const config = {
  // Everything except API routes, the auth callback and static assets.
  matcher: ["/((?!api|auth|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
