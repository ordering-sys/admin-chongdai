import { assertServer } from "@/lib/supabase/env";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

assertServer("modules/catalog/server/catalog");

export async function getCatalog() {
  const db = getSupabaseAdminClient();
  const [plans, templates, usage] = await Promise.all([
    db.from("plans").select("*").order("price_usd_cents"),
    db.from("templates").select("id, name_en, name_km, event_type, tier, theme, position, active").order("position"),
    db.from("invitations").select("template_id").limit(10000),
  ]);
  const used = new Map<string, number>();
  for (const r of usage.data ?? []) used.set(r.template_id, (used.get(r.template_id) ?? 0) + 1);
  return {
    plans: plans.data ?? [],
    templates: (templates.data ?? []).map((t) => {
      const theme = (t.theme ?? {}) as Record<string, unknown>;
      return { ...t, layout: typeof theme.layout === "string" ? theme.layout : "classic", used: used.get(t.id) ?? 0 };
    }),
  };
}

export type Catalog = Awaited<ReturnType<typeof getCatalog>>;
