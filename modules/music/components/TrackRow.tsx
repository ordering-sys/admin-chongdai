"use client";

import { useActionState, useState } from "react";
import { Badge, Button } from "@/components/ui";
import { deleteTrack, moveTrack, setTrackActive, type ActionState } from "../server/actions";
import type { TrackItem } from "../server/music";
import { MiniPlayer } from "./MiniPlayer";
import { SongForm } from "./SongForm";

function Arrow({ id, dir, disabled }: { id: string; dir: "up" | "down"; disabled: boolean }) {
  return (
    <form action={moveTrack}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="dir" value={dir} />
      <button
        type="submit"
        disabled={disabled}
        aria-label={`Move ${dir}`}
        className="flex size-7 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-sand-light disabled:cursor-default disabled:opacity-30"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d={dir === "up" ? "m6 15 6-6 6 6" : "m6 9 6 6 6-6"} />
        </svg>
      </button>
    </form>
  );
}

export function TrackRow({ track, index, total }: { track: TrackItem; index: number; total: number }) {
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [del, delAction, deleting] = useActionState(deleteTrack, {} as ActionState);

  return (
    <li className={`flex flex-col gap-3 border-t border-line p-4 transition-colors first:border-t-0 hover:bg-ivory/60 ${track.active ? "" : "opacity-70"}`}>
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-1">
          <span className="w-5 text-center text-[13px] font-semibold text-muted tabular-nums">{index + 1}</span>
          <div className="flex flex-col">
          <Arrow id={track.id} dir="up" disabled={index === 0} />
          <Arrow id={track.id} dir="down" disabled={index === total - 1} />
          </div>
        </div>
        <div aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center rounded-[10px] bg-gradient-to-br from-maroon to-maroon-dark text-gold-light shadow-sm">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></svg>
        </div>
        <div className="min-w-[200px] flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">{track.name_en}</span>
            {index === 0 && track.active && <Badge tone="gold">Default for new drafts</Badge>}
          </div>
          <div lang="km" className="font-khmer text-[13px] text-muted">{track.name_km}</div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
            <span className="rounded-full bg-rose-soft px-2 py-0.5 font-semibold text-maroon">{track.style_en}</span>
            <span className="rounded-full bg-sand-light px-2 py-0.5 tabular-nums">{track.duration}</span>
            <span className="rounded-full bg-sand-light px-2 py-0.5">{track.used} invitation{track.used === 1 ? "" : "s"}</span>
            <span className="font-mono text-[11px]">{track.id}</span>
          </div>
        </div>
        {track.playUrl ? (
          <MiniPlayer src={track.playUrl} title={track.name_en} duration={track.duration} />
        ) : (
          <span className="text-[13px] text-muted">Set NEXT_PUBLIC_GUEST_SITE_URL to preview</span>
        )}
        <form action={setTrackActive} className="flex items-center gap-2">
          <input type="hidden" name="id" value={track.id} />
          <input type="hidden" name="active" value={track.active ? "0" : "1"} />
          <span className={`w-14 text-right text-[13px] font-semibold ${track.active ? "text-jade-ink" : "text-muted"}`}>{track.active ? "Visible" : "Hidden"}</span>
          <button
            type="submit"
            role="switch"
            aria-checked={track.active}
            aria-label={`${track.active ? "Hide" : "Show"} ${track.name_en} in the editor`}
            className={`relative h-6 w-11 cursor-pointer rounded-full transition-colors ${track.active ? "bg-maroon" : "bg-line-strong"}`}
          >
            <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${track.active ? "left-[22px]" : "left-0.5"}`} />
          </button>
        </form>
        <Button variant="secondary" className="h-10" onClick={() => setEditing((v) => !v)} aria-expanded={editing}>
          {editing ? "Close" : "Edit"}
        </Button>
      </div>

      {editing && (
        <div className="flex flex-col gap-4 rounded-[10px] bg-ivory p-4">
          <SongForm track={track} onDone={() => setEditing(false)} />
          <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
            {track.used > 0 ? (
              <p className="text-[13px] text-muted">Can&apos;t delete: {track.used} invitation{track.used === 1 ? "" : "s"} use this song. Hide it instead.</p>
            ) : confirmDelete ? (
              <form action={delAction} className="flex flex-wrap items-center gap-2">
                <input type="hidden" name="id" value={track.id} />
                <span className="text-[13px]">Delete this song and its file for good?</span>
                <Button type="button" variant="secondary" className="h-10" onClick={() => setConfirmDelete(false)}>Keep it</Button>
                <Button type="submit" variant="danger" className="h-10" disabled={deleting}>{deleting ? "Deleting…" : "Delete"}</Button>
              </form>
            ) : (
              <Button variant="danger" className="h-10" onClick={() => setConfirmDelete(true)}>Delete song</Button>
            )}
            {del.error && <span role="alert" className="text-[13px] text-alert">{del.error}</span>}
          </div>
        </div>
      )}
    </li>
  );
}
