"use client";

import { useActionState, useState } from "react";
import { Badge, Button } from "@/components/ui";
import { cn } from "@/lib/format";
import { deleteTrack, moveTrack, setTrackActive, type ActionState } from "../server/actions";
import type { TrackItem } from "../server/music";
import { MiniPlayer } from "./MiniPlayer";
import { SongForm } from "./SongForm";
import { trackColumns } from "./columns";

function Arrow({ id, name, dir, disabled }: { id: string; name: string; dir: "up" | "down"; disabled: boolean }) {
  return (
    <form action={moveTrack}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="dir" value={dir} />
      <button
        type="submit"
        disabled={disabled}
        aria-label={`Move ${name} ${dir}`}
        className="flex h-6 w-8 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-sand-light disabled:cursor-default disabled:opacity-30"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d={dir === "up" ? "m6 15 6-6 6 6" : "m6 9 6 6 6-6"} />
        </svg>
      </button>
    </form>
  );
}

export function TrackRow({ track, index, total, isDefault }: { track: TrackItem; index: number; total: number; isDefault: boolean }) {
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [del, delAction, deleting] = useActionState(deleteTrack, {} as ActionState);

  return (
    <li className="border-t border-line transition-colors hover:bg-ivory/60 has-[[data-playing]]:bg-gold-soft/35">
      <div className={cn("grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 px-4 py-3.5 @4xl:gap-x-4 @4xl:px-5", trackColumns)}>
        <div className="flex items-center gap-1">
          <span className={cn("w-6 text-center text-[15px] font-bold tabular-nums", track.active ? "text-maroon" : "text-muted")}>{index + 1}</span>
          <div className="flex flex-col">
            <Arrow id={track.id} name={track.name_en} dir="up" disabled={index === 0} />
            <Arrow id={track.id} name={track.name_en} dir="down" disabled={index === total - 1} />
          </div>
        </div>

        <MiniPlayer
          src={track.playUrl}
          title={track.name_en}
          duration={track.duration}
          dimmed={!track.active}
          heading={
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className={cn("font-semibold", !track.active && "text-muted")}>{track.name_en}</span>
              {isDefault && <Badge tone="gold">Default</Badge>}
            </div>
          }
          subtitle={<span lang="km" className="font-khmer text-[13px] text-muted">{track.name_km}</span>}
        />

        {/* One line under the song on narrow screens, separate columns on wide ones. */}
        <div className="col-span-full flex items-center gap-x-3 text-[13px] text-muted @4xl:contents">
          <span className="min-w-0 truncate" title={track.style_en}>{track.style_en}</span>
          <span className="shrink-0 tabular-nums @4xl:text-right">{track.duration}</span>
          <span className="shrink-0 tabular-nums @4xl:text-right">
            {track.used}<span className="@4xl:sr-only"> invitation{track.used === 1 ? "" : "s"}</span>
          </span>
          <form action={setTrackActive} className="ml-auto flex shrink-0 items-center justify-end gap-2">
            <input type="hidden" name="id" value={track.id} />
            <input type="hidden" name="active" value={track.active ? "0" : "1"} />
            <span className={cn("font-semibold", track.active && "text-jade-ink")}>{track.active ? "Visible" : "Hidden"}</span>
            <button
              type="submit"
              role="switch"
              aria-checked={track.active}
              aria-label={`Show ${track.name_en} in the editor`}
              className={cn("relative h-6 w-11 cursor-pointer rounded-full transition-colors", track.active ? "bg-maroon" : "bg-line-strong")}
            >
              <span className={cn("absolute top-0.5 size-5 rounded-full bg-[#fff] shadow transition-all", track.active ? "left-[22px]" : "left-0.5")} />
            </button>
          </form>
        </div>

        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          aria-expanded={editing}
          aria-label={`${editing ? "Close" : "Edit"} ${track.name_en}`}
          className="col-start-3 row-start-1 h-9 cursor-pointer rounded-xl border border-line-strong bg-white px-3 text-[13px] font-semibold transition-colors hover:bg-sand-light @4xl:col-auto @4xl:row-auto"
        >
          {editing ? "Close" : "Edit"}
        </button>
      </div>

      {editing && (
        <div className="mx-4 mb-4 flex flex-col gap-4 rounded-[18px] border border-line bg-ivory p-4 @4xl:mx-5 @4xl:p-5">
          <p className="text-[13px] text-muted">Song ID: <span className="font-mono text-charcoal">{track.id}</span></p>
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
