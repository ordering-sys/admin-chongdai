import { assertServer } from "@/lib/supabase/env";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

assertServer("modules/music/server/music");

/** All built-in songs in picker order, with how many invitations use each one. */
export async function listTracks() {
  const db = getSupabaseAdminClient();
  const { data: tracks, error } = await db.from("music_tracks").select("*").order("position").order("id");
  if (error) throw new Error(error.message);
  const urls = (tracks ?? []).map((t) => t.url);
  const { data: uses } = urls.length
    ? await db.from("invitations").select("music_url").in("music_url", urls).limit(20000)
    : { data: [] as { music_url: string | null }[] };
  const count = new Map<string, number>();
  for (const u of uses ?? []) if (u.music_url) count.set(u.music_url, (count.get(u.music_url) ?? 0) + 1);

  const base = process.env.NEXT_PUBLIC_GUEST_SITE_URL?.replace(/\/$/, "") ?? "";
  return (tracks ?? []).map((t) => ({
    ...t,
    used: count.get(t.url) ?? 0,
    // Seeded songs use site-relative paths (/music/x.mp3) served by the host app.
    playUrl: t.url.startsWith("/") ? (base ? `${base}${t.url}` : null) : t.url,
  }));
}

export type TrackItem = Awaited<ReturnType<typeof listTracks>>[number];
