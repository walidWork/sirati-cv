import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { supabaseConfigured, supabaseEnv } from "./config";

/**
 * Server-side Supabase client bound to the request cookies.
 * Returns null when Supabase is not configured (local draft mode).
 */
export async function getSupabaseServer() {
  if (!supabaseConfigured()) return null;

  const { url, anonKey } = supabaseEnv();
  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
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
          // Called from a Server Component: cookies are read-only here.
          // The proxy refresh is responsible for writing the session.
        }
      },
    },
  });
}

export async function getCurrentUser() {
  const supabase = await getSupabaseServer();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error) return null;
  return data.user;
}
