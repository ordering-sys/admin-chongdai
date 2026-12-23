"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/admin";
import { writeAudit } from "@/lib/audit";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabasePublicEnv } from "@/lib/supabase/env";

export type ActionState = { ok?: boolean; error?: string; message?: string };

const BUCKET = "songs";
const ID_RE = /^[a-z0-9-]{2,40}$/;
const DURATION_RE = /^[0-9]{1,2}:[0-9]{2}$/;
const EXT = ["mp3", "m4a", "mp4", "aac", "ogg"];

/**
 * Step 1 of adding or replacing a song: a one-time signed URL so the browser uploads the
 * file straight to the public `songs` bucket (up to 15 MB, too big to send through a Server Action).
 */
export async function createSongUpload(fileName: string): Promise<{ path?: string; token?: string; error?: string }> {
  await requireAdmin();
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  if (!EXT.includes(ext)) return { error: "Use an MP3, M4A, AAC or OGG file." };
  const stem = fileName.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "song";
  const path = `${stem}-${Date.now().toString(36)}.${ext}`;
  const { data, error } = await getSupabaseAdminClient().storage.from(BUCKET).createSignedUploadUrl(path);
  if (error || !data) return { error: `Couldn't start the upload: ${error?.message ?? "unknown error"}` };
  return { path: data.path, token: data.token };
}

function publicUrl(path: string) {
  return `${getSupabasePublicEnv().url}/storage/v1/object/public/${BUCKET}/${path}`;
}

function readFields(form: FormData) {
  const f = (k: string) => String(form.get(k) ?? "").trim();
  return {
    name_km: f("name_km"),
    name_en: f("name_en"),
    style_km: f("style_km"),
    style_en: f("style_en"),
    duration: f("duration"),
  };
}

function validate(v: ReturnType<typeof readFields>) {
  if (!v.name_km || !v.name_en) return "Enter the song name in Khmer and English.";
  if (!v.style_km || !v.style_en) return "Enter the style in Khmer and English.";
  if ([v.name_km, v.name_en, v.style_km, v.style_en].some((s) => s.length > 120)) return "Keep names and styles under 120 characters.";
  if (!DURATION_RE.test(v.duration)) return "Duration must look like 3:05.";
  return null;
}

/** Step 2 of adding: save the song's details once the file is uploaded. New songs go last and start hidden. */
export async function createTrack(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = String(form.get("id") ?? "").trim().toLowerCase();
  const path = String(form.get("path") ?? "");
  const v = readFields(form);
  if (!ID_RE.test(id)) return { error: "ID: 2 to 40 lowercase letters, digits or dashes." };
  if (!path) return { error: "Upload the audio file first." };
  const bad = validate(v);
  if (bad) return { error: bad };

  const db = getSupabaseAdminClient();
  const { data: last } = await db.from("music_tracks").select("position").order("position", { ascending: false }).limit(1).maybeSingle();
  const { error } = await db.from("music_tracks").insert({ id, ...v, url: publicUrl(path), position: (last?.position ?? 0) + 1, active: false });
  if (error) return { error: error.code === "23505" ? "A song with this ID or file already exists." : error.message };

  await writeAudit(admin, { action: "add_song", targetType: "music_track", targetId: id, details: { path } });
  revalidatePath("/music");
  return { ok: true, message: "Added. It's hidden until you turn it on." };
}

/**
 * Edit a song's details, and optionally swap its file. A new file gets a new URL, so every
 * invitation that uses the old URL is moved to the new one (music_url must match an active track).
 */
export async function updateTrack(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = String(form.get("id") ?? "");
  const newPath = String(form.get("path") ?? "");
  const v = readFields(form);
  const bad = validate(v);
  if (bad) return { error: bad };

  const db = getSupabaseAdminClient();
  const { data: track } = await db.from("music_tracks").select("*").eq("id", id).single();
  if (!track) return { error: "Song not found." };

  const url = newPath ? publicUrl(newPath) : track.url;
  const { error } = await db.from("music_tracks").update({ ...v, url }).eq("id", id);
  if (error) return { error: error.message };

  let moved = 0;
  if (url !== track.url) {
    const { data, error: moveError } = await db.from("invitations").update({ music_url: url }).eq("music_url", track.url).select("id");
    if (moveError) return { error: `Song saved, but moving invitations to the new file failed: ${moveError.message}` };
    moved = data?.length ?? 0;
  }

  await writeAudit(admin, {
    action: newPath ? "replace_song_file" : "edit_song",
    targetType: "music_track",
    targetId: id,
    details: { before: { ...track }, after: { ...v, url }, invitations_moved: moved },
  });
  revalidatePath("/music");
  return { ok: true, message: moved ? `Saved. ${moved} invitation${moved === 1 ? "" : "s"} now use the new file.` : "Saved." };
}

/** Show or hide in the host editor. Invitations that already picked it keep playing it. */
export async function setTrackActive(form: FormData) {
  const admin = await requireAdmin();
  const id = String(form.get("id") ?? "");
  const active = form.get("active") === "1";
  const { error } = await getSupabaseAdminClient().from("music_tracks").update({ active }).eq("id", id);
  if (error) throw new Error(error.message);
  await writeAudit(admin, { action: active ? "show_song" : "hide_song", targetType: "music_track", targetId: id });
  revalidatePath("/music");
}

/** Move a song one place up or down in the picker. New drafts start with the first visible song. */
export async function moveTrack(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  const dir = form.get("dir") === "up" ? -1 : 1;
  const db = getSupabaseAdminClient();
  const { data: tracks } = await db.from("music_tracks").select("id, position").order("position").order("id");
  const list = tracks ?? [];
  const i = list.findIndex((t) => t.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  // Renumber 1..n so ties from the seed data can't make the order ambiguous.
  await Promise.all(list.map((t, n) => (t.position === n + 1 ? null : db.from("music_tracks").update({ position: n + 1 }).eq("id", t.id))));
  revalidatePath("/music");
}

/** Delete a song nobody uses, and its file if it lives in the songs bucket. */
export async function deleteTrack(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = String(form.get("id") ?? "");
  const db = getSupabaseAdminClient();
  const { data: track } = await db.from("music_tracks").select("*").eq("id", id).single();
  if (!track) return { error: "Song not found." };
  const { count } = await db.from("invitations").select("id", { count: "exact", head: true }).eq("music_url", track.url);
  if (count) return { error: `${count} invitation${count === 1 ? "" : "s"} use this song. Hide it instead.` };

  const { error } = await db.from("music_tracks").delete().eq("id", id);
  if (error) return { error: error.message };
  const prefix = `/storage/v1/object/public/${BUCKET}/`;
  const at = track.url.indexOf(prefix);
  if (at >= 0) await db.storage.from(BUCKET).remove([decodeURIComponent(track.url.slice(at + prefix.length))]);

  await writeAudit(admin, { action: "delete_song", targetType: "music_track", targetId: id, details: { ...track } });
  revalidatePath("/music");
  return { ok: true };
}
