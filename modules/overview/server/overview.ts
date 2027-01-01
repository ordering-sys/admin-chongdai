import { assertServer } from "@/lib/supabase/env";

assertServer("modules/overview/server/overview");
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { dayKey } from "@/lib/format";

const DAY = 24 * 60 * 60 * 1000;

/** Rows shown in "Needs checking"; the rest are one click away on the payments page. */
const QUEUE_SIZE = 3;
const PAYMENT_COLUMNS = "id, provider_ref, plan, currency, amount_usd_cents, amount_khr, status, created_at, invitation_id, user_id" as const;

export async function getOverview() {
  const db = getSupabaseAdminClient();
  const now = Date.now();
  const since = new Date(now - 30 * DAY).toISOString();
  const prevSince = new Date(now - 60 * DAY).toISOString();
  const stuckBefore = new Date(now - 15 * 60 * 1000).toISOString();
  const today = dayKey(new Date());
  const weekAgo = new Date(now - 7 * DAY).toISOString();
  const weekAhead = dayKey(new Date(now + 7 * DAY));

  const count = { count: "exact" as const, head: true };
  const [paid, prevPaid, live, realPaid, drafts, rsvps, views, stuck, soonDrafts, latest, published, templates, audit] = await Promise.all([
    db.from("payments").select("plan, amount_usd_cents, amount_khr, paid_at").neq("provider", "sandbox").eq("status", "paid").gte("paid_at", since),
    db.from("payments").select("amount_usd_cents").neq("provider", "sandbox").eq("status", "paid").gte("paid_at", prevSince).lt("paid_at", since),
    db.from("invitations").select("id, paid_tier").eq("status", "live"),
    // Invitations with at least one real (non-sandbox) paid payment.
    db.from("payments").select("invitation_id").eq("status", "paid").neq("provider", "sandbox"),
    db.from("invitations").select("id", count).eq("status", "draft"),
    db.from("rsvps").select("id", count).gte("created_at", since),
    db.from("views").select("id", count).gte("opened_at", since),
    db
      .from("payments")
      .select(PAYMENT_COLUMNS, { count: "exact" })
      .neq("provider", "sandbox")
      .eq("status", "pending")
      .lt("created_at", stuckBefore)
      .order("created_at", { ascending: false })
      .limit(QUEUE_SIZE),
    db.from("invitations").select("id", count).eq("status", "draft").gte("event_date", today).lte("event_date", weekAhead),
    db
      .from("payments")
      .select(PAYMENT_COLUMNS)
      .neq("provider", "sandbox")
      .order("created_at", { ascending: false })
      .limit(8),
    db.from("invitations").select("id, template_id").gte("published_at", weekAgo),
    db.from("templates").select("id, name_en"),
    db.from("admin_audit_log").select("id, admin_email, action, target_type, target_id, reason, details, created_at").order("created_at", { ascending: false }).limit(3),
  ]);

  // Revenue per day, split by plan. amount_usd_cents is the plan price in dollars whatever the host paid in.
  const days: { key: string; basic: number; premium: number; basicCount: number; premiumCount: number; khr: number }[] = [];
  for (let i = 29; i >= 0; i--) days.push({ key: dayKey(new Date(now - i * DAY)), basic: 0, premium: 0, basicCount: 0, premiumCount: 0, khr: 0 });
  const byKey = new Map(days.map((d) => [d.key, d]));
  let revenue = 0;
  for (const p of paid.data ?? []) {
    revenue += p.amount_usd_cents;
    const d = p.paid_at && byKey.get(dayKey(new Date(p.paid_at)));
    if (d) {
      d[p.plan] += p.amount_usd_cents;
      d[p.plan === "basic" ? "basicCount" : "premiumCount"] += 1;
      d.khr += p.amount_khr;
    }
  }
  const prevRevenue = (prevPaid.data ?? []).reduce((s, p) => s + p.amount_usd_cents, 0);

  // Names for the queue and the latest payments table.
  const latestRows = latest.data ?? [];
  const stuckRows = stuck.data ?? [];
  const named = [...stuckRows, ...latestRows];
  const invIds = [...new Set(named.map((p) => p.invitation_id).filter((x): x is string => Boolean(x)))];
  const userIds = [...new Set(named.map((p) => p.user_id).filter((x): x is string => Boolean(x)))];
  const [invs, profiles] = await Promise.all([
    invIds.length
      ? db.from("invitations").select("id, slug, bride_en, groom_en, bride_km, groom_km").in("id", invIds)
      : Promise.resolve({ data: [] }),
    userIds.length ? db.from("profiles").select("id, email").in("id", userIds) : Promise.resolve({ data: [] }),
  ]);

  const withNames = (p: (typeof named)[number]) => ({
    ...p,
    invitation: (invs.data ?? []).find((i) => i.id === p.invitation_id) ?? null,
    email: (profiles.data ?? []).find((u) => u.id === p.user_id)?.email ?? null,
  });

  // Live invitations count only when a real payment unlocked them, so sandbox test purchases stay out.
  const realIds = new Set((realPaid.data ?? []).map((p) => p.invitation_id));
  const realLive = (live.data ?? []).filter((i) => realIds.has(i.id));
  const liveB = realLive.filter((i) => i.paid_tier === "basic").length;
  const liveP = realLive.filter((i) => i.paid_tier === "premium").length;
  const draftCount = drafts.count ?? 0;

  // Designs of invitations published this week. A design's wedding and engagement templates count as one.
  const design = (templateId: string) => templateId.replace(/-engagement$/, "");
  const nameOf = new Map((templates.data ?? []).map((t) => [t.id, t.name_en]));
  const chosen = new Map<string, { id: string; name: string; count: number }>();
  for (const i of published.data ?? []) {
    if (!realIds.has(i.id)) continue;
    const id = design(i.template_id);
    const row = chosen.get(id) ?? { id, name: nameOf.get(id) ?? nameOf.get(i.template_id) ?? id, count: 0 };
    row.count += 1;
    chosen.set(id, row);
  }

  return {
    revenue,
    prevRevenue,
    paidCount: paid.data?.length ?? 0,
    liveBasic: liveB,
    livePremium: liveP,
    drafts: draftCount,
    conversion: liveB + liveP + draftCount ? (liveB + liveP) / (liveB + liveP + draftCount) : 0,
    rsvps: rsvps.count ?? 0,
    views: views.count ?? 0,
    stuckPayments: stuck.count ?? stuckRows.length,
    queue: stuckRows.map(withNames),
    draftsEventSoon: soonDrafts.count ?? 0,
    days,
    latest: latestRows.map(withNames),
    topDesigns: [...chosen.values()].sort((a, b) => b.count - a.count).slice(0, 4),
    audit: audit.data ?? [],
  };
}

export type Overview = Awaited<ReturnType<typeof getOverview>>;
