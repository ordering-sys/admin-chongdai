import { assertServer } from "@/lib/supabase/env";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

assertServer("modules/hosts/server/hosts");

const PAGE = 100;

/** Hosts (profiles) newest first, with invitation counts and money paid. Search matches email or name. */
export async function listHosts(q: string) {
  const db = getSupabaseAdminClient();
  let query = db.from("profiles").select("id, email, name, language, created_at").order("created_at", { ascending: false }).limit(PAGE);
  const term = q.trim().toLowerCase().replace(/[,()%]/g, "");
  if (term) query = query.or(`email.ilike.%${term}%,name.ilike.%${term}%`);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  const hosts = data ?? [];
  const ids = hosts.map((h) => h.id);
  if (ids.length === 0) return [];

  const [invs, pays] = await Promise.all([
    db.from("invitations").select("user_id, status").in("user_id", ids),
    db.from("payments").select("user_id, amount_usd_cents").eq("status", "paid").in("user_id", ids),
  ]);

  return hosts.map((h) => {
    const mine = (invs.data ?? []).filter((i) => i.user_id === h.id);
    return {
      ...h,
      live: mine.filter((i) => i.status === "live").length,
      drafts: mine.filter((i) => i.status === "draft").length,
      paidCents: (pays.data ?? []).filter((p) => p.user_id === h.id).reduce((s, p) => s + p.amount_usd_cents, 0),
    };
  });
}

export type HostListItem = Awaited<ReturnType<typeof listHosts>>[number];

/** One host's account details, invitations and payments. */
export async function getHostDetail(id: string) {
  const db = getSupabaseAdminClient();
  const [profile, auth, invs, pays] = await Promise.all([
    db.from("profiles").select("id, email, name, language, created_at").eq("id", id).maybeSingle(),
    db.auth.admin.getUserById(id),
    db
      .from("invitations")
      .select("id, slug, status, paid_tier, event_date, purged_at, updated_at, bride_en, groom_en, bride_km, groom_km")
      .eq("user_id", id)
      .order("updated_at", { ascending: false }),
    db
      .from("payments")
      .select("id, provider_ref, plan, kind, currency, amount_usd_cents, amount_khr, status, created_at")
      .eq("user_id", id)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);
  if (!profile.data) return null;

  const user = auth.data?.user;
  return {
    profile: profile.data,
    lastSignIn: user?.last_sign_in_at ?? null,
    providers: (user?.app_metadata?.providers as string[] | undefined) ?? (user?.app_metadata?.provider ? [String(user.app_metadata.provider)] : []),
    invitations: invs.data ?? [],
    payments: pays.data ?? [],
  };
}

export type HostDetail = NonNullable<Awaited<ReturnType<typeof getHostDetail>>>;
