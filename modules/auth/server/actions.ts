"use server";

import { redirect } from "next/navigation";
import { isAdminEmail } from "@/lib/auth/admin";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export type SignInState = { email: string; error?: string };

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const BAD_LOGIN = "Wrong email or password.";

/** Email + password sign-in, only for addresses on ADMIN_EMAILS. Sets the session cookie and opens the console. */
export async function signIn(_prev: SignInState, form: FormData): Promise<SignInState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!EMAIL_RE.test(email)) return { email, error: "Enter a valid email address." };
  if (!password) return { email, error: "Enter your password." };

  // Same answer for non-admins as for a wrong password, so the form can't be used to find admin emails.
  if (!isAdminEmail(email)) return { email, error: BAD_LOGIN };

  const supabase = await getSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    if (error?.status === 429) return { email, error: "Too many attempts. Wait a minute and try again." };
    if (error && error.code !== "invalid_credentials") console.error("admin signIn failed:", error.status, error.message);
    return { email, error: BAD_LOGIN };
  }
  redirect("/");
}

export async function signOut() {
  const supabase = await getSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/signin");
}
