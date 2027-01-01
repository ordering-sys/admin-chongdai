import { assertServer } from "@/lib/supabase/env";

assertServer("lib/check-payment");

export type PaymentCheck = { result: "paid" | "not_found" | "mismatch"; alreadyPaid?: boolean } | { error: string };

/**
 * Asks the host app (chongdai) to look a payment up at Bakong, via POST /api/admin/check-payment.
 * The host app holds the Bakong token, and publishes the invitation itself if the money arrived.
 * Never throws. Any failure is an error code, so it can't be mistaken for "not paid".
 */
export async function checkPaymentWithBakong(id: string): Promise<PaymentCheck> {
  const base = (process.env.NEXT_PUBLIC_GUEST_SITE_URL ?? "").replace(/\/$/, "");
  const secret = process.env.ADMIN_REVALIDATE_SECRET;
  if (!base || !secret) return { error: "not_configured" };

  try {
    const res = await fetch(`${base}/api/admin/check-payment`, {
      method: "POST",
      headers: { authorization: `Bearer ${secret}`, "content-type": "application/json" },
      body: JSON.stringify({ id }),
      cache: "no-store",
      // Longer than the host app's own 8 s limit for Bakong.
      signal: AbortSignal.timeout(20_000),
    });
    const body = (await res.json().catch(() => null)) as { result?: unknown; alreadyPaid?: unknown; error?: unknown } | null;
    if (res.ok && (body?.result === "paid" || body?.result === "not_found" || body?.result === "mismatch")) {
      return { result: body.result, alreadyPaid: body.alreadyPaid === true };
    }
    console.error("checkPaymentWithBakong failed:", res.status, body?.error);
    return { error: typeof body?.error === "string" ? body.error : "host_app_error" };
  } catch (e) {
    console.error("checkPaymentWithBakong failed:", e);
    return { error: "host_app_unreachable" };
  }
}
