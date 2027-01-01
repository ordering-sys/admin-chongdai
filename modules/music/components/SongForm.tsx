"use client";

import { useActionState, useState } from "react";
import { Button, inputClass } from "@/components/ui";
import { cn } from "@/lib/format";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { createSongUpload, createTrack, updateTrack, type ActionState } from "../server/actions";
import type { TrackItem } from "../server/music";

const MAX_BYTES = 15 * 1024 * 1024;

/** Reads an audio file's length in the browser, as m:ss. */
function readDuration(file: File): Promise<string | null> {
  return new Promise((resolve) => {
    const audio = document.createElement("audio");
    const src = URL.createObjectURL(file);
    audio.preload = "metadata";
    audio.onloadedmetadata = () => {
      const s = Math.round(audio.duration);
      URL.revokeObjectURL(src);
      resolve(Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : null);
    };
    audio.onerror = () => {
      URL.revokeObjectURL(src);
      resolve(null);
    };
    audio.src = src;
  });
}

function Field({ label, name, defaultValue, lang, placeholder }: { label: string; name: string; defaultValue?: string; lang?: string; placeholder?: string }) {
  return (
    <label className="flex flex-col gap-1 text-[13px] text-muted">
      {label}
      <input name={name} defaultValue={defaultValue} lang={lang} placeholder={placeholder} required className={cn(inputClass, lang === "km" && "font-khmer")} />
    </label>
  );
}

export function SongForm({ track, onDone }: { track?: TrackItem; onDone?: () => void }) {
  const [state, action, saving] = useActionState(track ? updateTrack : createTrack, {} as ActionState);
  const [path, setPath] = useState("");
  const [duration, setDuration] = useState(track?.duration ?? "");
  const [upload, setUpload] = useState<{ busy?: boolean; error?: string; name?: string }>({});

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (file.size > MAX_BYTES) return setUpload({ error: "The file is over 15 MB." });
    setUpload({ busy: true, name: file.name });
    const d = await readDuration(file);
    if (d) setDuration(d);
    const signed = await createSongUpload(file.name);
    if (!signed.path || !signed.token) return setUpload({ error: signed.error ?? "Couldn't start the upload." });
    const { error } = await getSupabaseBrowserClient().storage.from("songs").uploadToSignedUrl(signed.path, signed.token, file, { contentType: file.type || undefined });
    if (error) return setUpload({ error: `Upload failed: ${error.message}` });
    setPath(signed.path);
    setUpload({ name: file.name });
  }

  if (state.ok && !track) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p role="status" className="text-jade-ink">{state.message}</p>
        {onDone && <Button variant="secondary" onClick={onDone}>Close</Button>}
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="path" value={path} />
      {/* The file input covers the box, so a click and a dropped file both reach it. */}
      <div className="relative flex items-center gap-3 rounded-[18px] border-2 border-dashed border-line-strong bg-sand-light p-4 transition-colors hover:border-gold has-[:focus-visible]:border-gold">
        <span aria-hidden="true" className={cn("flex size-11 shrink-0 items-center justify-center rounded-2xl", path && !upload.busy ? "bg-jade-soft text-jade-ink" : "bg-maroon text-ivory")}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d={path && !upload.busy ? "m5 12.5 4.5 4.5L19 7.5" : "M12 16V4m-5 5 5-5 5 5M4 20h16"} />
          </svg>
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{track ? "Replace the audio file (optional)" : "Choose or drop an audio file"}</p>
          <p role="status" className={cn("truncate text-[13px]", path && !upload.busy ? "text-jade-ink" : "text-muted")}>
            {upload.busy ? `Uploading ${upload.name}…` : path ? `Uploaded ${upload.name ?? "file"}` : "MP3, M4A, AAC or OGG, up to 15 MB"}
          </p>
        </div>
        <input
          type="file"
          accept="audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,audio/ogg,.mp3,.m4a,.aac,.ogg"
          onChange={(e) => onFile(e.target.files?.[0])}
          aria-label={track ? "Replace the audio file" : "Audio file"}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
        />
      </div>
      {upload.error && <p role="alert" className="text-[13px] text-alert">{upload.error}</p>}
      {track ? (
        <input type="hidden" name="id" value={track.id} />
      ) : (
        <Field label="ID (used in links, can't change later)" name="id" placeholder="e.g. sweet-promise" />
      )}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
        <Field label="Name (Khmer)" name="name_km" lang="km" defaultValue={track?.name_km} />
        <Field label="Name (English)" name="name_en" defaultValue={track?.name_en} />
        <Field label="Style (Khmer)" name="style_km" lang="km" defaultValue={track?.style_km} />
        <Field label="Style (English)" name="style_en" defaultValue={track?.style_en} />
      </div>
      <label className="flex flex-col gap-1 self-start text-[13px] text-muted">
        Duration
        <input name="duration" value={duration} onChange={(e) => setDuration(e.target.value)} placeholder="3:05" required className={cn(inputClass, "w-28")} />
      </label>
      {track && path && track.used > 0 && (
        <p className="text-[13px] text-gold-ink">The {track.used} invitation{track.used === 1 ? "" : "s"} using this song will switch to the new file.</p>
      )}
      <p className="text-xs text-muted">Only upload music you have the rights to use.</p>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={saving || upload.busy || (!track && !path)}>{saving ? "Saving…" : track ? "Save" : "Add song"}</Button>
        {onDone && <Button type="button" variant="secondary" onClick={onDone}>Cancel</Button>}
        {state.error && <span role="alert" className="text-[13px] text-alert">{state.error}</span>}
        {state.ok && <span role="status" className="text-[13px] text-jade-ink">{state.message}</span>}
      </div>
    </form>
  );
}
