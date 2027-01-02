import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import type { ActivityFeedRow } from "@/lib/supabase/database.types";
import { assertServer } from "@/lib/supabase/env";

assertServer("modules/audit/server/activity");

export const ACTORS = ["admin", "host", "guest", "system"] as const;
export type ActivityFilters = { actor: "all" | (typeof ACTORS)[number]; q: string; page: number };

const PAGE_SIZE = 50;

export type ActivityPage = {
  rows: ActivityFeedRow[];
  hasMore: boolean;
  /** False until the activity_log migration is applied: only the staff log exists then. */
  complete: boolean;
};

/** Staff changes and host app activity in one list, newest first. Call requireAdmin() before this. */
export async function listActivity(f: ActivityFilters): Promise<ActivityPage> {
  const db = getSupabaseAdminClient();
  const from = (f.page - 1) * PAGE_SIZE;
  // One more than a page, to know whether there is a next one.
  let query = db.from("activity_feed").select("*").order("created_at", { ascending: false }).order("id", { ascending: false }).range(from, from + PAGE_SIZE);
  if (f.actor !== "all") query = query.eq("actor", f.actor);
  const term = f.q.trim().toLowerCase().replace(/[,()%"\\]/g, "");
  if (term) {
    query = query.or([`email.ilike.%${term}%`, `label.ilike.%${term}%`, `action.ilike.%${term.replace(/\s+/g, "_")}%`].join(","));
  }
  const { data, error } = await query;
  if (!error) return { rows: data.slice(0, PAGE_SIZE), hasMore: data.length > PAGE_SIZE, complete: true };

  // PGRST205 / 42P01: the view doesn't exist yet.
  if (error.code !== "PGRST205" && error.code !== "42P01") throw new Error(error.message);
  const old = await db.from("admin_audit_log").select("*").order("created_at", { ascending: false }).limit(200);
  if (old.error) throw new Error(old.error.message);
  const rows = old.data.map((a): ActivityFeedRow => ({
    id: `admin-${a.id}`,
    actor: "admin",
    email: a.admin_email,
    action: a.action,
    target_type: a.target_type,
    target_id: a.target_id,
    label: a.target_id,
    invitation_id: a.target_type === "invitation" ? a.target_id : null,
    reason: a.reason,
    details: a.details,
    created_at: a.created_at,
  }));
  return { rows, hasMore: false, complete: false };
}
