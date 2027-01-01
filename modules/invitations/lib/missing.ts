/**
 * What a draft still needs before its host can pay and publish. Pure.
 * Copies the host app's modules/payments/lib/invitation-checks.ts and the plan limits in its
 * /api/payments/khqr route; keep them in sync.
 */
import type { InvitationRow, PlanRow } from "@/lib/supabase/database.types";

const filled = (v: unknown) => typeof v === "string" && v.trim() !== "";
const all = (...values: unknown[]) => values.every(filled);

export type PublishFields = Pick<
  InvitationRow,
  | "groom_km" | "groom_en" | "bride_km" | "bride_en" | "event_date" | "start_time" | "venue_name_km" | "venue_name_en"
  | "venue_address_km" | "venue_address_en" | "schedule" | "music_url" | "gift_qr_url" | "gift_note_km" | "gift_note_en"
>;

/** In the editor's order. Empty means the host only has to pay. */
export function missingToPublish(inv: PublishFields, photoCount: number, plan: Pick<PlanRow, "max_photos" | "custom_music"> | null): string[] {
  const missing: string[] = [];
  if (!all(inv.groom_km, inv.groom_en, inv.bride_km, inv.bride_en)) missing.push("Both names, in Khmer and English");
  if (!filled(inv.event_date)) missing.push("Event date");
  if (!filled(inv.start_time)) missing.push("Start time");
  if (!all(inv.venue_name_km, inv.venue_name_en)) missing.push("Venue name, in Khmer and English");
  if (!all(inv.venue_address_km, inv.venue_address_en)) missing.push("Address, in Khmer and English");
  const schedule = (Array.isArray(inv.schedule) ? inv.schedule : []) as ({ time?: unknown; titleKm?: unknown; titleEn?: unknown } | null)[];
  if (!schedule.length || !schedule.every((s) => all(s?.time, s?.titleKm, s?.titleEn))) {
    missing.push("Program, with a time and both languages on every line");
  }
  if (photoCount < 1) missing.push("At least one photo");
  if (!filled(inv.music_url)) missing.push("A song");
  if (filled(inv.gift_qr_url) && filled(inv.gift_note_km) !== filled(inv.gift_note_en)) missing.push("Gift note in both languages");
  if (plan && photoCount > plan.max_photos) missing.push(`Fewer photos: this plan allows ${plan.max_photos}`);
  if (plan && !plan.custom_music && inv.music_url?.startsWith("storage://")) missing.push("A built-in song: uploaded songs need Premium");
  return missing;
}
