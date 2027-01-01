import { assertServer } from "@/lib/supabase/env";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { lifecycle } from "../lib/lifecycle";
import { missingToPublish } from "../lib/missing";

assertServer("modules/invitations/server/detail");

/** Fails loudly, so a broken read never shows up as "0 replies" or "no payments". */
function ok<T extends { error: { message: string } | null }>(result: T): T {
  if (result.error) throw new Error(result.error.message);
  return result;
}

/**
 * Everything support needs about one invitation. Guests are only counted: their names, messages
 * and the gift ledger are the host's private data and are never read here.
 */
export async function getInvitationDetail(id: string) {
  const db = getSupabaseAdminClient();
  const { data: inv } = ok(
    await db
      .from("invitations")
      .select(
        "id, user_id, template_id, slug, status, paid_tier, bride_km, bride_en, groom_km, groom_en, event_date, start_time, venue_name_km, venue_name_en, venue_address_km, venue_address_en, schedule, music_url, custom_music_name, gift_qr_url, gift_note_km, gift_note_en, published_at, created_at, updated_at, purged_at",
      )
      .eq("id", id)
      .maybeSingle(),
  );
  if (!inv) return null;

  const count = { count: "exact", head: true } as const;
  const [profile, template, plans, track, photos, replies, coming, opens, lastOpen, guests, payments] = await Promise.all([
    db.from("profiles").select("id, email, name").eq("id", inv.user_id).maybeSingle().then(ok),
    db.from("templates").select("name_en, event_type, tier").eq("id", inv.template_id).maybeSingle().then(ok),
    db.from("plans").select("tier, online_months, max_rsvps, max_photos, custom_music").then(ok),
    db.from("music_tracks").select("name_en").eq("url", inv.music_url ?? "").limit(1).then(ok),
    db.from("photos").select("id", count).eq("invitation_id", id).then(ok),
    db.from("rsvps").select("id", count).eq("invitation_id", id).then(ok),
    db.from("rsvps").select("id", count).eq("invitation_id", id).eq("attending", true).then(ok),
    db.from("views").select("id", count).eq("invitation_id", id).then(ok),
    db.from("views").select("opened_at").eq("invitation_id", id).order("opened_at", { ascending: false }).limit(1).then(ok),
    db.from("invitation_guests").select("id", count).eq("invitation_id", id).then(ok),
    db
      .from("payments")
      .select("id, provider_ref, plan, kind, currency, amount_usd_cents, amount_khr, status, created_at")
      .eq("invitation_id", id)
      .neq("provider", "sandbox")
      .order("created_at", { ascending: false })
      .limit(20)
      .then(ok),
  ]);

  // Its own history, plus what was done to its payments.
  const { data: audit } = ok(
    await db
      .from("admin_audit_log")
      .select("id, admin_email, action, reason, created_at")
      .in("target_type", ["invitation", "payment"])
      .in("target_id", [id, ...(payments.data ?? []).map((p) => p.id)])
      .order("created_at", { ascending: false })
      .limit(30),
  );

  const paidPlan = plans.data?.find((p) => p.tier === inv.paid_tier) ?? null;
  const templatePlan = plans.data?.find((p) => p.tier === template.data?.tier) ?? null;
  const photoCount = photos.count ?? 0;
  const life = lifecycle(
    {
      status: inv.status,
      eventDate: inv.event_date,
      publishedAt: inv.published_at,
      updatedAt: inv.updated_at,
      purgedAt: inv.purged_at,
      onlineMonths: paidPlan?.online_months ?? null,
    },
    new Date(),
  );
  const song = !inv.music_url
    ? null
    : inv.music_url.startsWith("storage://")
      ? `Own song${inv.custom_music_name ? `: ${inv.custom_music_name}` : ""}`
      : (track.data?.[0]?.name_en ?? "A song no longer in the library");

  return {
    id: inv.id,
    slug: inv.slug,
    status: inv.status,
    names: { bride_en: inv.bride_en, groom_en: inv.groom_en, bride_km: inv.bride_km, groom_km: inv.groom_km },
    host: { id: inv.user_id, email: profile.data?.email ?? null, name: profile.data?.name ?? null },
    template: template.data,
    paidTier: inv.paid_tier,
    eventDate: inv.event_date,
    startTime: inv.start_time?.slice(0, 5) ?? null,
    venue: inv.venue_name_en || inv.venue_name_km || null,
    address: inv.venue_address_en || inv.venue_address_km || null,
    song,
    hasGiftQr: Boolean(inv.gift_qr_url),
    photoCount,
    maxPhotos: (paidPlan ?? templatePlan)?.max_photos ?? null,
    createdAt: inv.created_at,
    updatedAt: inv.updated_at,
    publishedAt: inv.published_at,
    life,
    missing: life.kind === "draft" ? missingToPublish(inv, photoCount, templatePlan) : [],
    replies: replies.count ?? 0,
    coming: coming.count ?? 0,
    // Premium's number is only an abuse cap; hosts are told "unlimited".
    replyLimit: inv.paid_tier === "basic" ? (paidPlan?.max_rsvps ?? null) : null,
    opens: opens.count ?? 0,
    lastOpenedAt: lastOpen.data?.[0]?.opened_at ?? null,
    personalLinks: guests.count ?? 0,
    payments: payments.data ?? [],
    audit: audit ?? [],
  };
}

export type InvitationDetail = NonNullable<Awaited<ReturnType<typeof getInvitationDetail>>>;
