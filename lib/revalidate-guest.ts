import { assertServer } from "@/lib/supabase/env";

assertServer("lib/revalidate-guest");

/**
 * Asks the host app (chongdai) to drop its cached guest page for these invitations,
 * via POST /api/admin/revalidate. Never throws: the database change already happened,
 * so a failure here only means guests see the old page until the cache expires.
 * Returns false when the refresh didn't go through, so the UI can say so.
 */
export async function revalidateGuestPages(slugs: (string | null | undefined)[]): Promise<boolean> {
  const list = slugs.filter((s): s is string => Boolean(s));
  if (list.length === 0) return true;
  return postRevalidate({ slugs: list });
}

/** Asks the host app to drop its cached plan prices, so the landing page, pricing and pay screens show the new ones. */
export async function revalidateGuestPlans(): Promise<boolean> {
  return postRevalidate({ plans: true });
}

/** Asks the host app to drop its cached list of home page templates. */
export async function revalidateGuestTemplates(): Promise<boolean> {
  return postRevalidate({ templates: true });
}

async function postRevalidate(payload: { slugs?: string[]; plans?: boolean; templates?: boolean }): Promise<boolean> {
  const base = (process.env.NEXT_PUBLIC_GUEST_SITE_URL ?? "").replace(/\/$/, "");
  const secret = process.env.ADMIN_REVALIDATE_SECRET;
  if (!base || !secret) {
    console.warn("revalidateGuestPages skipped: NEXT_PUBLIC_GUEST_SITE_URL or ADMIN_REVALIDATE_SECRET not set");
    return false;
  }

  try {
    const res = await fetch(`${base}/api/admin/revalidate`, {
      method: "POST",
      headers: { authorization: `Bearer ${secret}`, "content-type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error("revalidateGuestPages failed:", res.status);
    return res.ok;
  } catch (e) {
    console.error("revalidateGuestPages failed:", e);
    return false;
  }
}
