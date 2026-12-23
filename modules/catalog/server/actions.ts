"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/admin";
import { writeAudit } from "@/lib/audit";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { revalidateGuestPlans } from "@/lib/revalidate-guest";

export type ActionState = { ok?: boolean; error?: string; message?: string };

function int(form: FormData, key: string) {
  const n = Number(String(form.get(key) ?? "").replace(/[,\s]/g, ""));
  return Number.isFinite(n) ? n : NaN;
}

/** Edit a plan's price and limits. New prices apply to new payments only. */
export async function savePlan(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const tier = String(form.get("tier"));
  if (tier !== "basic" && tier !== "premium") return { error: "Unknown plan." };

  const usd = Number(String(form.get("price_usd") ?? "").trim());
  const next = {
    price_usd_cents: Math.round(usd * 100),
    price_khr: int(form, "price_khr"),
    max_rsvps: int(form, "max_rsvps"),
    max_photos: int(form, "max_photos"),
  };
  if (!(next.price_usd_cents > 0)) return { error: "USD price must be above 0." };
  if (!(next.price_khr > 0) || !Number.isInteger(next.price_khr)) return { error: "Riel price must be a whole number above 0." };
  if (!(next.max_rsvps > 0) || !Number.isInteger(next.max_rsvps)) return { error: "Reply limit must be a whole number above 0." };
  if (!Number.isInteger(next.max_photos) || next.max_photos < 0 || next.max_photos > 20) return { error: "Photo limit must be 0 to 20." };

  const db = getSupabaseAdminClient();
  const { data: before } = await db.from("plans").select("*").eq("tier", tier).single();
  if (!before) return { error: "Plan not found." };

  const { error } = await db.from("plans").update(next).eq("tier", tier);
  if (error) return { error: error.message };

  await writeAudit(admin, {
    action: "update_plan",
    targetType: "plan",
    targetId: tier,
    details: {
      before: { price_usd_cents: before.price_usd_cents, price_khr: before.price_khr, max_rsvps: before.max_rsvps, max_photos: before.max_photos },
      after: next,
    },
  });
  revalidatePath("/templates");
  const live = await revalidateGuestPlans();
  return {
    ok: true,
    message: live ? "Saved. The public site shows the new prices now." : "Saved, but the public site didn't refresh: it shows the new prices within an hour.",
  };
}

/** Show or hide a template in the host's template picker. Existing invitations keep it. */
export async function setTemplateActive(form: FormData) {
  const admin = await requireAdmin();
  const id = String(form.get("id") ?? "");
  const active = form.get("active") === "1";
  const { error } = await getSupabaseAdminClient().from("templates").update({ active }).eq("id", id);
  if (error) throw new Error(error.message);
  await writeAudit(admin, { action: active ? "show_template" : "hide_template", targetType: "template", targetId: id });
  revalidatePath("/templates");
}
