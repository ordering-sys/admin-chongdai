import { paidAmount } from "@/lib/format";
import type { Json } from "@/lib/supabase/database.types";

/** Actions whose name alone doesn't read well. Any other is shown as its name without underscores. */
const LABELS: Record<string, string> = {
  account_created: "New account",
  signed_in: "Signed in",
  invitation_created: "Created an invitation",
  invitation_edited: "Edited an invitation",
  invitation_published: "Invitation published",
  invitation_deleted: "Invitation deleted",
  invitation_content_deleted: "Ended invitation's content deleted",
  payment_started: "Started a payment",
  payment_received: "Payment received",
  payment_expired: "Payment expired",
  reply_sent: "Guest replied",
  personal_link_opened: "Guest opened their personal link",
  sign_in: "Signed in to the console",
  sign_out: "Signed out of the console",
};

export function actionLabel(action: string) {
  const text = LABELS[action] ?? action.replaceAll("_", " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** One short line about a host's or guest's activity, from the details its trigger stored. */
export function activityNote(details: Json): string {
  if (!details || typeof details !== "object" || Array.isArray(details)) return "";
  const { parts, plan, kind, currency, amount_usd_cents: cents, amount_khr: khr, method } = details;
  const notes: string[] = [];
  if (Array.isArray(parts)) notes.push(`Changed: ${parts.join(", ")}`);
  if ((currency === "USD" || currency === "KHR") && typeof cents === "number" && typeof khr === "number") {
    notes.push(paidAmount({ currency, amount_usd_cents: cents, amount_khr: khr }));
  }
  if (typeof plan === "string") notes.push(`${plan.charAt(0).toUpperCase()}${plan.slice(1)}${kind === "upgrade" ? " upgrade" : ""}`);
  if (method === "google") notes.push("With Google");
  if (method === "email") notes.push("With an email code");
  return notes.join(" · ");
}
