#!/usr/bin/env node
/**
 * Two-user RLS + auth smoke test.
 *
 * Run against a local Supabase stack (`npx supabase start`) or a hosted
 * project with throwaway users. It:
 *   1. creates two users through the admin API and signs each one in with
 *      email + password (so every call carries a real user JWT);
 *   2. verifies the `handle_new_user` trigger created one profile per user;
 *   3. checks that each user can CRUD their own CVs but cannot read, update,
 *      delete or forge CVs/profiles belonging to the other user;
 *   4. checks privilege hardening (anon has no access, `plan` is not
 *      client-writable) and that the service role still sees everything;
 *   5. deletes both users (cascade removes their rows).
 *
 * Usage:
 *   node scripts/test-rls.mjs
 *   (reads .env.local or SUPABASE_URL + SUPABASE_ANON_KEY + SUPABASE_SERVICE_ROLE_KEY)
 */
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";

import { createClient } from "@supabase/supabase-js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function loadEnvLocal() {
  try {
    const text = readFileSync(path.join(root, ".env.local"), "utf8");
    for (const line of text.split(/\r?\n/)) {
      const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
      if (!match) continue;
      const [, key, raw] = match;
      if (!process.env[key]) process.env[key] = raw.replace(/^["']|["']$/g, "");
    }
  } catch {
    // No .env.local: rely on the process environment.
  }
}
loadEnvLocal();

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON_KEY = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !ANON_KEY || !SERVICE_KEY) {
  console.error(
    "Missing Supabase credentials. Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY (or put them in .env.local).",
  );
  process.exit(2);
}

const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const results = [];
let failed = 0;
function check(name, pass, detail = "") {
  results.push({ name, pass: Boolean(pass), detail });
  if (!pass) failed += 1;
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? `  — ${detail}` : ""}`);
}

function section(title) {
  console.log(`\n== ${title} ==`);
}

/** A PostgREST/RLS denial looks like code 42501 (insufficient_privilege). */
function denied(error) {
  return Boolean(error) && error.code === "42501";
}

function userClient(accessToken) {
  const client = createClient(SUPABASE_URL, ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
  return client;
}

function anonClient() {
  return createClient(SUPABASE_URL, ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
}

function minimalDocument(fullName) {
  return {
    personal: {
      fullName,
      headline: "",
      email: "",
      phone: "",
      city: "",
      country: "",
      links: [],
    },
    summary: "",
    sections: [],
    settings: {
      paper: "a4",
      accent: "#1f2937",
      fontScale: 1,
      showPhoto: false,
      dateStyle: "numeric",
    },
  };
}

async function createAndSignIn(label, runId, fullName) {
  const email = `rls-${label}-${runId}@example.test`;
  const password = `Test-${runId}-${label}!`;
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName, locale: "fr" },
  });
  if (createError || !created.user) {
    throw new Error(`Could not create ${label}: ${createError?.message}`);
  }

  const signIn = await anonClient().auth.signInWithPassword({ email, password });
  if (signIn.error || !signIn.data.session) {
    throw new Error(`Could not sign in ${label}: ${signIn.error?.message}`);
  }
  return {
    label,
    email,
    user: created.user,
    session: signIn.data.session,
    db: userClient(signIn.data.session.access_token),
  };
}

const runId = randomUUID().slice(0, 8);
let userA;
let userB;

try {
  section("Setup: two users, email + password sign-in");
  userA = await createAndSignIn("a", runId, "Amina A");
  userB = await createAndSignIn("b", runId, "Bilal B");
  const anon = anonClient();
  check("user A signed in", Boolean(userA.session.access_token), userA.email);
  check("user B signed in", Boolean(userB.session.access_token), userB.email);
  check("user A and B are distinct", userA.user.id !== userB.user.id, `${userA.user.id} ≠ ${userB.user.id}`);

  // Confirm the JWT really is user A's token.
  const whoA = await userA.db.auth.getUser();
  check(
    "user A's JWT resolves to user A",
    whoA.data.user?.id === userA.user.id,
    whoA.data.user?.id ?? whoA.error?.message,
  );

  section("Profiles: trigger creates one row per auth user");
  const profA = await userA.db.from("profiles").select("id, full_name, preferred_locale, plan").eq("id", userA.user.id);
  const profB = await userB.db.from("profiles").select("id, full_name, preferred_locale").eq("id", userB.user.id);
  check("profile auto-created for A with metadata full_name", profA.data?.length === 1 && profA.data[0].full_name === "Amina A", JSON.stringify(profA.data?.[0]));
  check("profile auto-created for B with metadata full_name", profB.data?.length === 1 && profB.data[0].full_name === "Bilal B", JSON.stringify(profB.data?.[0]));

  const profAReadsB = await userA.db.from("profiles").select("*").eq("id", userB.user.id);
  check("A cannot read B's profile", !profAReadsB.error && (profAReadsB.data?.length ?? 0) === 0, `rows=${profAReadsB.data?.length}`);
  const profAList = await userA.db.from("profiles").select("id");
  check("A's unfiltered profile list shows only A", profAList.data?.length === 1 && profAList.data[0].id === userA.user.id, `rows=${profAList.data?.length}`);

  const profAUpdate = await userA.db.from("profiles").update({ full_name: "Amina A. Updated" }).eq("id", userA.user.id).select("full_name");
  check("A can update own full_name", profAUpdate.data?.[0]?.full_name === "Amina A. Updated", JSON.stringify(profAUpdate.error ?? profAUpdate.data?.[0]?.full_name));
  const profAUpdateOther = await userA.db.from("profiles").update({ full_name: "Hacked" }).eq("id", userB.user.id).select("id");
  check("A cannot update B's profile", !profAUpdateOther.error && (profAUpdateOther.data?.length ?? 0) === 0, `rows=${profAUpdateOther.data?.length}`);
  const profAPlan = await userA.db.from("profiles").update({ plan: "pro" }).eq("id", userA.user.id).select("plan");
  check("A cannot change own plan (column grant)", denied(profAPlan.error), profAPlan.error ? `${profAPlan.error.code} ${profAPlan.error.message}` : `plan=${profAPlan.data?.[0]?.plan}`);

  section("CVs: a user can own many CVs, and only sees their own");
  const cvA1 = await userA.db.from("resumes").insert({ user_id: userA.user.id, title: "CV A1", locale: "fr", template_id: "classic", document: minimalDocument("Amina A") }).select("id, user_id, title").single();
  const cvA2 = await userA.db.from("resumes").insert({ user_id: userA.user.id, title: "CV A2", locale: "ar", template_id: "modern", document: minimalDocument("Amina A") }).select("id, user_id, title").single();
  const cvB1 = await userB.db.from("resumes").insert({ user_id: userB.user.id, title: "CV B1", locale: "en", template_id: "compact", document: minimalDocument("Bilal B") }).select("id, user_id, title").single();
  check("A inserts CV A1 and A2 (one user, many CVs)", !cvA1.error && !cvA2.error && Boolean(cvA1.data?.id) && Boolean(cvA2.data?.id), `${cvA1.data?.title}, ${cvA2.data?.title}`);
  check("B inserts CV B1", !cvB1.error && Boolean(cvB1.data?.id), cvB1.error?.message ?? cvB1.data?.title);

  const listA = await userA.db.from("resumes").select("id, title").order("title");
  const listB = await userB.db.from("resumes").select("id, title").order("title");
  check("A's CV list contains only A's CVs", listA.data?.length === 2 && listA.data.every((r) => [cvA1.data?.id, cvA2.data?.id].includes(r.id)), JSON.stringify(listA.data?.map((r) => r.title)));
  check("B's CV list contains only B's CV", listB.data?.length === 1 && listB.data[0].id === cvB1.data?.id, JSON.stringify(listB.data?.map((r) => r.title)));

  const readBByA = await userA.db.from("resumes").select("id, title, user_id").eq("id", cvB1.data?.id);
  check("A cannot read B's CV by id", !readBByA.error && (readBByA.data?.length ?? 0) === 0, `rows=${readBByA.data?.length}`);

  const updateBByA = await userA.db.from("resumes").update({ title: "Stolen" }).eq("id", cvB1.data?.id).select("id");
  check("A cannot update B's CV", !updateBByA.error && (updateBByA.data?.length ?? 0) === 0, `rows=${updateBByA.data?.length}`);

  const deleteBByA = await userA.db.from("resumes").delete().eq("id", cvB1.data?.id).select("id");
  check("A cannot delete B's CV", !deleteBByA.error && (deleteBByA.data?.length ?? 0) === 0, `rows=${deleteBByA.data?.length}`);

  const forgeForB = await userA.db.from("resumes").insert({ user_id: userB.user.id, title: "Forged", locale: "fr", template_id: "classic", document: minimalDocument("X") }).select("id");
  check("A cannot insert a CV owned by B", denied(forgeForB.error), forgeForB.error ? `${forgeForB.error.code} ${forgeForB.error.message}` : "row created!");

  const giveAway = await userA.db.from("resumes").update({ user_id: userB.user.id }).eq("id", cvA1.data?.id).select("id");
  check("A cannot transfer own CV to B", denied(giveAway.error), giveAway.error ? `${giveAway.error.code} ${giveAway.error.message}` : "row moved!");

  const ownUpdate = await userA.db.from("resumes").update({ title: "CV A1 (edited)" }).eq("id", cvA1.data?.id).select("title").single();
  check("A can update own CV", !ownUpdate.error && ownUpdate.data?.title === "CV A1 (edited)", ownUpdate.error?.message ?? ownUpdate.data?.title);

  section("Service role and anonymous access");
  const all = await admin.from("resumes").select("id, title, user_id");
  const runRows = (all.data ?? []).filter((r) => [cvA1.data?.id, cvA2.data?.id, cvB1.data?.id].includes(r.id));
  check("service role sees all three CVs (bypasses RLS)", runRows.length === 3, `rows=${runRows.length}`);

  const anonRead = await anon.from("resumes").select("id");
  check("anonymous (no session) gets permission denied on resumes", denied(anonRead.error), anonRead.error ? `${anonRead.error.code} ${anonRead.error.message}` : `rows=${anonRead.data?.length}`);
  const anonProfiles = await anon.from("profiles").select("id");
  check("anonymous (no session) gets permission denied on profiles", denied(anonProfiles.error), anonProfiles.error ? `${anonProfiles.error.code} ${anonProfiles.error.message}` : `rows=${anonProfiles.data?.length}`);

  section("Cleanup: deleting the auth users cascades");
  const userAId = userA.user.id;
  const userBId = userB.user.id;
  await admin.auth.admin.deleteUser(userAId);
  await admin.auth.admin.deleteUser(userBId);
  userA = null;
  userB = null;
  const leftResumes = await admin.from("resumes").select("id").in("id", [cvA1.data?.id, cvA2.data?.id, cvB1.data?.id]);
  const leftProfiles = await admin.from("profiles").select("id").in("id", [userAId, userBId]);
  check("CVs are gone after the users are deleted", (leftResumes.data?.length ?? -1) === 0, `rows=${leftResumes.data?.length}`);
  check("profiles are gone after the users are deleted", (leftProfiles.data?.length ?? -1) === 0, `rows=${leftProfiles.data?.length}`);
} catch (error) {
  console.error("\nTest run aborted:", error);
  failed += 1;
} finally {
  // Best-effort cleanup if something threw halfway.
  for (const u of [userA, userB]) {
    if (u?.user?.id) await admin.auth.admin.deleteUser(u.user.id).catch(() => {});
  }
}

section("Summary");
const passed = results.filter((r) => r.pass).length;
console.log(`${passed}/${results.length} checks passed${failed ? `, ${failed} failed` : ""}`);
process.exit(failed ? 1 : 0);
