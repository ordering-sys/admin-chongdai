"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/admin";
import { writeAudit } from "@/lib/audit";
import { checkPaymentWithBakong } from "@/lib/check-payment";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { revalidateGuestPages } from "@/lib/revalidate-guest";

export type ActionState = { ok?: boolean; error?: string; message?: string };

const ACTIONS = ["mark_paid", "mark_expired", "refund"] as const;
type PaymentAction = (typeof ACTIONS)[number];

const CHECK_ERRORS: Record<string, string> = {
  not_configured: "The check isn't set up. NEXT_PUBLIC_GUEST_SITE_URL and ADMIN_REVALIDATE_SECRET must be set here, and the same secret in the host app.",
  unauthorized: "The host app refused this console. ADMIN_REVALIDATE_SECRET must be the same in both apps.",
  provider_not_configured: "Bakong isn't set up in the host app.",
  provider_refused: "Bakong refused the request, so we don't know if this was paid. The token may have expired, or the host app's server is outside Cambodia.",
  provider_unreachable: "Bakong didn't give a clear answer, so we don't know if this was paid. Try again in a minute.",
  publish_failed: "Bakong says this was paid, but it couldn't be saved. Try again.",
  payment_not_found: "Payment not found.",
  refunded: "This payment was refunded.",
  unsupported_provider: "Only Bakong payments can be checked.",
};

/**
 * Asks Bakong whether a pending or expired payment arrived. If it did, the host app publishes the
 * invitation, as it does when the pay sheet confirms one. Nothing changes on any other answer.
 * Needs no typed reason: Bakong's confirmation is the reason, and that is what gets logged.
 */
export async function checkPayment(id: string): Promise<ActionState> {
  const admin = await requireAdmin();
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) return { error: "Payment not found." };

  const { data: payment } = await getSupabaseAdminClient().from("payments").select("provider_ref, status, invitation_id").eq("id", id).single();
  if (!payment) return { error: "Payment not found." };

  const check = await checkPaymentWithBakong(id);
  if ("error" in check) {
    return { error: CHECK_ERRORS[check.error] ?? "Couldn't complete the check. Reload this page to see the payment's current status, then try again." };
  }
  if (check.result === "not_found") return { error: "Bakong has no payment for this QR code. Nothing was changed." };
  if (check.result === "mismatch") {
    return { error: "Bakong found a payment for this QR code, but the amount, currency or account is different. Nothing was changed. Check the bank account." };
  }

  if (!check.alreadyPaid) {
    await writeAudit(admin, {
      action: "confirm_payment_with_bakong",
      targetType: "payment",
      targetId: id,
      reason: "Bakong confirmed the payment.",
      details: { provider_ref: payment.provider_ref, from: payment.status, invitation_id: payment.invitation_id },
    });
  }
  revalidatePath("/", "layout");
  return { ok: true, message: check.alreadyPaid ? "Already marked paid." : "Bakong confirmed it. The invitation is now live." };
}

/**
 * Manual payment changes. Every one needs a reason and is written to admin_audit_log.
 * - mark_paid: runs mark_payment_paid(), the same function the Bakong webhook uses, so the
 *   invitation goes live (or is upgraded) exactly as if the payment had been confirmed.
 * - mark_expired: only for a pending payment.
 * - refund: only for a paid payment. Marks the record; the money itself is returned outside the app.
 *   The invitation stays live: unpublish it from Invitations if needed.
 */
export async function updatePayment(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = String(form.get("id") ?? "");
  const action = String(form.get("action") ?? "") as PaymentAction;
  const reason = String(form.get("reason") ?? "").trim();

  if (!ACTIONS.includes(action)) return { error: "Unknown action." };
  if (reason.length < 5) return { error: "Write a short reason (at least 5 characters). It goes in the audit log." };
  if (reason.length > 500) return { error: "Keep the reason under 500 characters." };

  const db = getSupabaseAdminClient();
  let guestRefreshed = true;
  const { data: payment } = await db.from("payments").select("*").eq("id", id).single();
  if (!payment) return { error: "Payment not found." };

  if (action === "mark_paid") {
    if (payment.status === "paid") return { error: "This payment is already paid." };
    if (payment.status === "refunded") return { error: "A refunded payment can't be marked paid." };
    const amount = payment.currency === "USD" ? payment.amount_usd_cents : payment.amount_khr;
    const { data: result, error } = await db.rpc("mark_payment_paid", {
      p_provider_ref: payment.provider_ref,
      p_amount: amount,
      p_currency: payment.currency,
      p_raw: { manual: true, admin: admin.email, reason },
    });
    if (error) return { error: `Couldn't mark paid: ${error.message}` };
    guestRefreshed = await revalidateGuestPages([result?.[0]?.slug]);
  } else if (action === "mark_expired") {
    if (payment.status !== "pending") return { error: "Only a pending payment can be marked expired." };
    const { error } = await db.from("payments").update({ status: "expired" }).eq("id", id).eq("status", "pending");
    if (error) return { error: error.message };
  } else {
    if (payment.status !== "paid") return { error: "Only a paid payment can be refunded." };
    const { error } = await db.from("payments").update({ status: "refunded" }).eq("id", id).eq("status", "paid");
    if (error) return { error: error.message };
  }

  await writeAudit(admin, {
    action: action === "refund" ? "refund_payment" : action === "mark_paid" ? "mark_payment_paid" : "mark_payment_expired",
    targetType: "payment",
    targetId: id,
    reason,
    details: { provider_ref: payment.provider_ref, from: payment.status, invitation_id: payment.invitation_id },
  });

  revalidatePath("/", "layout");
  const done = { mark_paid: "Marked paid. The invitation is now live.", mark_expired: "Marked expired.", refund: "Marked refunded." };
  const stale = guestRefreshed ? "" : " The guest page couldn't be refreshed, so it may show the old state for a while.";
  return { ok: true, message: done[action] + stale };
}
