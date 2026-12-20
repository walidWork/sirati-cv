import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/supabase/server";

export const runtime = "nodejs";

/**
 * Deletes the signed-in user's account. This is the one place the service
 * role key is used, and it never leaves the server. Deleting the auth user
 * cascades to profiles, resumes, versions and exports via foreign keys.
 */
export async function POST() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY is not configured" },
      { status: 503 },
    );
  }

  const admin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    console.error("[account/delete]", error);
    return NextResponse.json({ error: "Account deletion failed" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
