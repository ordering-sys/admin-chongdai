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

/** The signed-in admin, or null when signed out or not on the allowlist. */
export async function getAdmin(): Promise<Admin | null> {
  // cacheComponents: render at request time before Supabase reads Date.now() during prerender.
  await connection();
  const supabase = await getSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email || !isAdminEmail(user.email)) return null;
  return { id: user.id, email: user.email.toLowerCase() };
}

/**
 * Call at the top of every admin page and Server Action before touching data.
 * Data access uses the service-role key, so this check is the only gate.
 */
export async function requireAdmin(): Promise<Admin> {
  const admin = await getAdmin();
  if (!admin) redirect("/signin");
  return admin;
}
