import type { Factor } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { assertServer } from "@/lib/supabase/env";
import { getSupabaseServerClient } from "@/lib/supabase/server";

assertServer("lib/auth/admin");

/** Emails allowed into the console, from ADMIN_EMAILS (comma separated). Empty means nobody. */
export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return adminEmails().includes(email.trim().toLowerCase());
}

export type Admin = { id: string; email: string };

/**
 * How far this browser has got with signing in:
 * - "done": password and authenticator code. The only state that may open the console.
 * - "code": password only; the account has an authenticator, so its code is still needed.
 * - "setup": password only; no authenticator has been set up yet.
 */
export type AdminSession = { admin: Admin; step: "done" | "code" | "setup"; factors: Factor[] };

/** The `aal` claim ("aal1" password only, "aal2" with a second factor). Only for a token Supabase has just verified. */
function assuranceLevel(verifiedToken: string): unknown {
  try {
    return JSON.parse(Buffer.from(verifiedToken.split(".")[1], "base64url").toString("utf8")).aal;
  } catch {
    return null;
  }
}

/**
 * Who is signing in and what is still missing. For the sign-in pages only: "code" and "setup"
 * are not signed in. Everything else uses getAdmin() or requireAdmin().
 */
export async function getAdminSession(): Promise<AdminSession | null> {
  // cacheComponents: render at request time before Supabase reads Date.now() during prerender.
  await connection();
  const supabase = await getSupabaseServerClient();
  const token = (await supabase.auth.getSession()).data.session?.access_token;
  if (!token) return null;
  // The cookie can't be trusted by itself: Supabase checks this exact token, and only then is its level read.
  const {
    data: { user },
  } = await supabase.auth.getUser(token);
  if (!user?.email || !isAdminEmail(user.email)) return null;

  const factors = user.factors ?? [];
  // Also needs a factor that still exists, so resetting one takes effect at once.
  const hasFactor = factors.some((f) => f.status === "verified");
  const step = !hasFactor ? "setup" : assuranceLevel(token) === "aal2" ? "done" : "code";
  return { admin: { id: user.id, email: user.email.toLowerCase() }, step, factors };
}

/** The admin, or null when signed out, not on the allowlist, or without the second step. */
export async function getAdmin(): Promise<Admin | null> {
  const session = await getAdminSession();
  return session?.step === "done" ? session.admin : null;
}

/**
 * Call at the top of every admin page and Server Action before touching data.
 * Data access uses the service-role key, so this check is the only gate.
 */
export async function requireAdmin(): Promise<Admin> {
  const session = await getAdminSession();
  if (!session) redirect("/signin");
  if (session.step !== "done") redirect("/signin/verify");
  return session.admin;
}
