"use server";

import { redirect } from "next/navigation";
import { getAdmin, getAdminSession, isAdminEmail, type Admin } from "@/lib/auth/admin";
import { writeAudit } from "@/lib/audit";
import { getSupabaseServerClient } from "@/lib/supabase/server";

/** Signing in or out must work even when it can't be logged. */
async function logSession(admin: Admin, action: "sign_in" | "sign_out") {
  try {
    await writeAudit(admin, { action, targetType: "admin", targetId: admin.id });
  } catch (e) {
    console.error(e);
  }
}

export type SignInState = { email: string; error?: string };

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const BAD_LOGIN = "Wrong email or password.";

/** Email + password sign-in, only for addresses on ADMIN_EMAILS. The authenticator code comes next, at /signin/verify. */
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
  redirect("/signin/verify");
}

export type SetupState = { qr?: string; secret?: string; error?: string };

/** First sign-in: creates the authenticator's key. It counts only once verifyCode() has seen a code from it. */
export async function startSetup(): Promise<SetupState> {
  const session = await getAdminSession();
  if (!session) redirect("/signin");
  // An account that already has an authenticator must use it, never replace it with only a password.
  if (session.step !== "setup") redirect("/signin/verify");

  const supabase = await getSupabaseServerClient();
  // Left over from a setup that was never finished.
  for (const f of session.factors) await supabase.auth.mfa.unenroll({ factorId: f.id });
  const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", issuer: "Chongdai Admin", friendlyName: "Chongdai Admin" });
  if (error) {
    console.error("admin 2FA setup failed:", error.status, error.code, error.message);
    return { error: "Couldn't start the setup. Try again in a minute." };
  }
  // Supabase returns raw SVG in the data URL; encode it so characters like # can't cut it short.
  const svg = data.totp.qr_code.slice(data.totp.qr_code.indexOf(",") + 1);
  return { qr: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, secret: data.totp.secret };
}

export type CodeState = { error?: string };

/** Checks the authenticator code. On success Supabase upgrades the session, which is what requireAdmin() looks for. */
export async function verifyCode(_prev: CodeState, form: FormData): Promise<CodeState> {
  const code = String(form.get("code") ?? "").replace(/\s/g, "");
  const session = await getAdminSession();
  if (!session) redirect("/signin");
  if (session.step === "done") redirect("/");
  if (!/^\d{6}$/.test(code)) return { error: "Enter the 6 digits from your authenticator app." };

  const wanted = session.step === "code" ? "verified" : "unverified";
  const factor = session.factors.find((f) => f.factor_type === "totp" && f.status === wanted);
  if (!factor) return { error: "This setup is no longer valid. Reload the page and start again." };

  const supabase = await getSupabaseServerClient();
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
  if (error) {
    if (error.status === 429) return { error: "Too many attempts. Wait a minute and try again." };
    if (error.code === "mfa_verification_failed") return { error: "That code didn't work. Wait for a new one and try again." };
    console.error("admin 2FA check failed:", error.status, error.code, error.message);
    return { error: "Couldn't check the code. Try again in a minute." };
  }
  await logSession(session.admin, "sign_in");
  redirect("/");
}

export async function signOut() {
  const supabase = await getSupabaseServerClient();
  const admin = await getAdmin();
  await supabase.auth.signOut();
  if (admin) await logSession(admin, "sign_out");
  redirect("/signin");
}
