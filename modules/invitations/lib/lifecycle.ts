/**
 * When an invitation goes offline and when its content is deleted. Pure.
 * Copies the host app's modules/retention/lib/policy.ts and public.online_until(); keep them in sync.
 */
import { dayKey } from "@/lib/format";
import type { InvitationStatus } from "@/lib/supabase/database.types";

const PURGE_GRACE_DAYS = 30;
const DRAFT_IDLE_MONTHS = 3;
const MAX_EVENT_OFFSET_MONTHS = 12;

/** Adds calendar months to YYYY-MM-DD, stopping at the month's last day (like Postgres). */
function addMonths(day: string, months: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1 + months, 1));
  const lastDay = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  first.setUTCDate(Math.min(d, lastDay));
  return first.toISOString().slice(0, 10);
}

function addDays(day: string, days: number): string {
  const t = new Date(`${day}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() + days);
  return t.toISOString().slice(0, 10);
}

/** Dates are YYYY-MM-DD in Cambodia time. */
export type Lifecycle =
  | { kind: "draft"; deleteOn: string }
  /** Paid, then taken offline by an admin. Its content is deleted on the paid schedule, as if it were live. */
  | { kind: "offline"; purgeOn: string }
  | { kind: "online"; until: string; purgeOn: string }
  | { kind: "ended"; until: string; purgeOn: string }
  | { kind: "purged"; at: string };

export function lifecycle(
  inv: {
    status: InvitationStatus;
    eventDate: string | null;
    publishedAt: string | null;
    updatedAt: string;
    purgedAt: string | null;
    /** plans.online_months of the paid plan. */
    onlineMonths: number | null;
  },
  now: Date,
): Lifecycle {
  if (inv.purgedAt) return { kind: "purged", at: dayKey(new Date(inv.purgedAt)) };
  if (!inv.publishedAt || !inv.onlineMonths) {
    return { kind: "draft", deleteOn: addMonths(dayKey(new Date(inv.updatedAt)), DRAFT_IDLE_MONTHS) };
  }
  const published = dayKey(new Date(inv.publishedAt));
  const cap = addMonths(published, MAX_EVENT_OFFSET_MONTHS);
  const from = inv.eventDate ? (inv.eventDate < cap ? inv.eventDate : cap) : published;
  const until = addMonths(from, inv.onlineMonths);
  const purgeOn = addDays(until, PURGE_GRACE_DAYS + 1);
  if (inv.status !== "live") return { kind: "offline", purgeOn };
  return { kind: dayKey(now) <= until ? "online" : "ended", until, purgeOn };
}
