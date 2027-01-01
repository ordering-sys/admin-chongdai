import { assertServer } from "@/lib/supabase/env";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Json, TemplateRow } from "@/lib/supabase/database.types";

assertServer("modules/catalog/server/catalog");

/** A design as the home page shows it. `active`: hosts can pick at least one of its templates. */
export type HomeDesign = { id: string; name: string; place: TemplateRow["home_place"]; active: boolean };

function layoutOf(theme: Json) {
  const layout = ((theme ?? {}) as Record<string, unknown>).layout;
  return typeof layout === "string" ? layout : "classic";
}

/** The wedding and engagement templates of one design share a layout and a name (as in the host app's isSameDesign). */
export function designKey(t: Pick<TemplateRow, "theme" | "name_en">) {
  return `${layoutOf(t.theme)}|${t.name_en}`;
}

export async function getCatalog() {
  const db = getSupabaseAdminClient();
  const [plans, templates, usage] = await Promise.all([
    db.from("plans").select("*").order("price_usd_cents"),
    // Every column, so the page still loads before the home_place migration is applied.
    db.from("templates").select("*").order("position"),
    db.from("invitations").select("template_id").limit(10000),
  ]);
  const used = new Map<string, number>();
  for (const r of usage.data ?? []) used.set(r.template_id, (used.get(r.template_id) ?? 0) + 1);
  const rows = (templates.data ?? []).map((t) => ({ ...t, layout: layoutOf(t.theme), used: used.get(t.id) ?? 0 }));

  const designs = new Map<string, HomeDesign>();
  for (const t of rows) {
    const key = designKey(t);
    const design = designs.get(key);
    if (design) design.active ||= t.active;
    else designs.set(key, { id: t.id, name: t.name_en, place: t.home_place, active: t.active });
  }
  return {
    plans: plans.data ?? [],
    templates: rows,
    /** Null until the home_place migration is applied. */
    homeDesigns: rows.some((t) => t.home_place === undefined) ? null : [...designs.values()],
  };
}

export type Catalog = Awaited<ReturnType<typeof getCatalog>>;
