import { assertServer } from "@/lib/supabase/env";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import type { PaymentStatus } from "@/lib/supabase/database.types";

assertServer("modules/payments/server/payments");

export const STATUS_FILTERS = ["all", "pending", "paid", "expired", "refunded"] as const;
export type StatusFilter = (typeof STATUS_FILTERS)[number];

const LIST_COLUMNS =
  "id, provider_ref, plan, kind, currency, amount_usd_cents, amount_khr, provider, status, created_at, expires_at, paid_at, invitation_id, user_id";

export async function listPayments({ status, q }: { status: StatusFilter; q: string }) {
  const db = getSupabaseAdminClient();
  let query = db.from("payments").select(LIST_COLUMNS).order("created_at", { ascending: false }).neq("provider", "sandbox")
    .limit(100);
  if (status !== "all") query = query.eq("status", status as PaymentStatus);

  const term = q.trim().toLowerCase();
  if (term) {
    // Match a payment ref, or an invitation slug, or a host email.
    const [invs, profiles] = await Promise.all([
      db.from("invitations").select("id").ilike("slug", `%${term}%`).limit(50),
      db.from("profiles").select("id").ilike("email", `%${term}%`).limit(50),
    ]);
    const ors = [`provider_ref.ilike.%${term.replace(/[,()]/g, "")}%`];
    const invIds = (invs.data ?? []).map((r) => r.id);
    const userIds = (profiles.data ?? []).map((r) => r.id);
    if (invIds.length) ors.push(`invitation_id.in.(${invIds.join(",")})`);
    if (userIds.length) ors.push(`user_id.in.(${userIds.join(",")})`);
    query = query.or(ors.join(","));
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  const rows = data ?? [];

  const invIds = [...new Set(rows.map((p) => p.invitation_id).filter((x): x is string => Boolean(x)))];
  const userIds = [...new Set(rows.map((p) => p.user_id).filter((x): x is string => Boolean(x)))];
  const [invs, profiles] = await Promise.all([
    invIds.length
      ? db.from("invitations").select("id, slug, status, bride_en, groom_en, bride_km, groom_km").in("id", invIds)
      : Promise.resolve({ data: [] }),
    userIds.length ? db.from("profiles").select("id, email").in("id", userIds) : Promise.resolve({ data: [] }),
  ]);

  return rows.map((p) => ({
    ...p,
    invitation: (invs.data ?? []).find((i) => i.id === p.invitation_id) ?? null,
    email: (profiles.data ?? []).find((u) => u.id === p.user_id)?.email ?? null,
  }));
}

export type PaymentListItem = Awaited<ReturnType<typeof listPayments>>[number];

export async function getPaymentAudit(paymentId: string) {
  const { data } = await getSupabaseAdminClient()
    .from("admin_audit_log")
    .select("id, admin_email, action, reason, created_at")
    .eq("target_type", "payment")
    .eq("target_id", paymentId)
    .order("created_at", { ascending: false })
    .limit(20);
  return data ?? [];
}
