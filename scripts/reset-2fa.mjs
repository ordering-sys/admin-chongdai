/**
 * For an admin who lost their authenticator: removes it, so the next sign-in sets up a new one.
 *   node --env-file=.env scripts/reset-2fa.mjs <admin email>
 * Needs the service-role key, so only someone with the server's .env can run it. Make sure the
 * request really comes from that person: until they set up a new one, the password is enough to do it.
 */
import { createClient } from "@supabase/supabase-js";

const email = process.argv[2]?.trim().toLowerCase();
const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key, ADMIN_EMAILS = "" } = process.env;
function stop(message) {
  console.error(message);
  process.exit(1);
}
if (!email) stop("Usage: node --env-file=.env scripts/reset-2fa.mjs <admin email>");
if (!url || !key) stop("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set.");
if (!ADMIN_EMAILS.toLowerCase().split(",").map((e) => e.trim()).includes(email)) stop("That email is not in ADMIN_EMAILS.");

const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const { data: profile, error } = await db.from("profiles").select("id").eq("email", email).maybeSingle();
if (error) stop(error.message);
if (!profile) stop("No account with that email.");

const { data, error: listError } = await db.auth.admin.mfa.listFactors({ userId: profile.id });
if (listError) stop(listError.message);
for (const f of data.factors) {
  const { error: deleteError } = await db.auth.admin.mfa.deleteFactor({ id: f.id, userId: profile.id });
  if (deleteError) stop(deleteError.message);
}
console.log(data.factors.length ? "Authenticator removed. The next sign-in sets up a new one." : "This admin has no authenticator set up.");
