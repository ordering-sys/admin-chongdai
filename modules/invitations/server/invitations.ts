import { assertServer } from "@/lib/supabase/env";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { dayKey } from "@/lib/format";
import type { EventType, InvitationStatus } from "@/lib/supabase/database.types";

assertServer("modules/invitations/server/invitations");

export type InvitationFilters = {
  status: "all" | InvitationStatus;
  type: "all" | EventType;
  soon: boolean;
  q: string;
};

export async function listInvitations(f: InvitationFilters) {
  const db = getSupabaseAdminClient();
  let query = db
    .from("invitations")
    .select(
      "id, slug, status, paid_tier, user_id, template_id, event_date, published_at, purged_at, created_at, updated_at, bride_en, groom_en, bride_km, groom_km, templates!inner(name_en, event_type, tier), rsvps(count), views(count)",
    )
    .order("updated_at", { ascending: false })
    .limit(60);

  if (f.status !== "all") query = query.eq("status", f.status);
  if (f.type !== "all") query = query.eq("templates.event_type", f.type);
  if (f.soon) {
    const now = Date.now();
    query = query.gte("event_date", dayKey(new Date(now))).lte("event_date", dayKey(new Date(now + 7 * 864e5)));
  }
  const term = f.q.trim().toLowerCase().replace(/[,()%]/g, "");
  if (term) {
    query = query.or(
      ["slug", "bride_en", "groom_en", "bride_km", "groom_km"].map((c) => `${c}.ilike.%${term}%`).join(","),
    );
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  const rows = data ?? [];

  const userIds = [...new Set(rows.map((r) => r.user_id))];
  const { data: profiles } = userIds.length
    ? await db.from("profiles").select("id, email").in("id", userIds)
    : { data: [] as { id: string; email: string | null }[] };

  return rows.map((r) => {
    // Embedded relations and counts come back as objects or one-item arrays depending on the relation.
    const t = Array.isArray(r.templates) ? r.templates[0] : r.templates;
    const countOf = (v: unknown) => (Array.isArray(v) ? ((v[0] as { count?: number })?.count ?? 0) : 0);
    return {
      id: r.id,
      slug: r.slug,
      status: r.status,
      paidTier: r.paid_tier,
      eventDate: r.event_date,
      publishedAt: r.published_at,
      purged: Boolean(r.purged_at),
      updatedAt: r.updated_at,
      names: { bride_en: r.bride_en, groom_en: r.groom_en, bride_km: r.bride_km, groom_km: r.groom_km },
      templateId: r.template_id,
      template: t as { name_en: string; event_type: EventType; tier: string } | undefined,
      rsvps: countOf(r.rsvps),
      views: countOf(r.views),
      email: (profiles ?? []).find((p) => p.id === r.user_id)?.email ?? null,
    };
  });
}

export type InvitationListItem = Awaited<ReturnType<typeof listInvitations>>[number];
