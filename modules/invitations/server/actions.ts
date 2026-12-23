"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/admin";
import { writeAudit } from "@/lib/audit";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { revalidateGuestPages } from "@/lib/revalidate-guest";

export type ActionState = { ok?: boolean; error?: string; message?: string };

/**
 * Take a live invitation offline (back to draft) or put a paid one back online.
 * Payment fields (paid_tier, published_at) are kept, so republishing needs no new payment.
 */
export async function setInvitationLive(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = String(form.get("id") ?? "");
  const live = form.get("live") === "1";
  const reason = String(form.get("reason") ?? "").trim();
  if (reason.length < 5 || reason.length > 500) return { error: "Write a reason of 5 to 500 characters." };

  const db = getSupabaseAdminClient();
  const { data: inv } = await db.from("invitations").select("id, slug, status, paid_tier, published_at, purged_at").eq("id", id).single();
  if (!inv) return { error: "Invitation not found." };

  if (live) {
    if (inv.status === "live") return { error: "Already live." };
    if (!inv.paid_tier || !inv.published_at) return { error: "This draft was never paid for, so it can't be put online." };
    if (inv.purged_at) return { error: "This invitation's content was purged by data retention." };
  } else if (inv.status !== "live") {
    return { error: "Already offline." };
  }

  const { error } = await db.from("invitations").update({ status: live ? "live" : "draft" }).eq("id", id);
  if (error) return { error: error.message };

  await writeAudit(admin, {
    action: live ? "republish_invitation" : "unpublish_invitation",
    targetType: "invitation",
    targetId: id,
    reason,
    details: { slug: inv.slug },
  });

  const refreshed = await revalidateGuestPages([inv.slug]);
  revalidatePath("/", "layout");
  const base = live ? "Back online." : "Taken offline.";
  return { ok: true, message: refreshed ? base : `${base} The guest page couldn't be refreshed, so it may show the old state for a while.` };
}
