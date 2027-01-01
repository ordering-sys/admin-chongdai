"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/format";

const fmt = (s: number) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");

/**
 * A song's cover, which is also its play button, beside its name.
 * Once the song starts, a seek bar takes the place of `subtitle`, so the row keeps its height.
 */
export function MiniPlayer({
  src,
  title,
  duration,
  dimmed,
  heading,
  subtitle,
}: {
  /** null when there is no address to play from. */
  src: string | null;
  title: string;
  duration: string;
  dimmed?: boolean;
  heading: ReactNode;
  subtitle: ReactNode;
}) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [total, setTotal] = useState(0);

  // Only one song plays at a time across the page.
  useEffect(() => {
    const a = ref.current;
    if (!a) return;
    const stopOthers = (e: Event) => { if (e.target !== a) a.pause(); };
    document.addEventListener("play", stopOthers, true);
    return () => document.removeEventListener("play", stopOthers, true);
  }, []);

  const toggle = () => {
    const a = ref.current;
    if (!a) return;
    if (a.paused) void a.play();
    else a.pause();
  };

  const pct = total ? (time / total) * 100 : 0;
  const started = playing || time > 0;
  const cover = cn(
    "flex size-13 shrink-0 items-center justify-center rounded-2xl",
    dimmed ? "bg-sand text-muted" : "bg-gradient-to-br from-maroon to-maroon-dark text-gold-light shadow-sm",
  );

  return (
    <div data-playing={playing || undefined} className="flex min-w-0 items-center gap-3">
      {src ? (
        <>
          <audio
            ref={ref}
            src={src}
            preload="none"
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onEnded={() => { setPlaying(false); setTime(0); }}
            onTimeUpdate={(e) => setTime(e.currentTarget.ended ? 0 : e.currentTarget.currentTime)}
            onLoadedMetadata={(e) => setTotal(e.currentTarget.duration)}
          />
          <button
            type="button"
            onClick={toggle}
            aria-label={`${playing ? "Pause" : "Play"} ${title}`}
            className={cn(cover, "cursor-pointer transition hover:brightness-125 active:scale-95", playing && "ring-2 ring-gold")}
          >
            {playing ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="ml-0.5"><path d="M7 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 7 5.5Z" /></svg>
            )}
          </button>
        </>
      ) : (
        <span aria-hidden="true" className={cover}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></svg>
        </span>
      )}
      <div className="min-w-0 flex-1">
        {heading}
        <div className="flex min-h-6 items-center">
          {started ? (
            <div className="flex w-full max-w-[340px] items-center gap-2.5">
              <input
                type="range"
                min={0}
                max={total || 1}
                step={0.1}
                value={time}
                onChange={(e) => { const a = ref.current; if (a) a.currentTime = Number(e.target.value); }}
                aria-label={`Seek ${title}`}
                disabled={!total}
                className="h-1.5 min-w-0 flex-1 cursor-pointer appearance-none rounded-full accent-gold disabled:cursor-default"
                style={{ background: `linear-gradient(to right, var(--color-gold) ${pct}%, var(--color-line-strong) ${pct}%)` }}
              />
              <span className="shrink-0 text-xs text-muted tabular-nums">{fmt(time)} / {total ? fmt(total) : duration}</span>
            </div>
          ) : (
            subtitle
          )}
        </div>
      </div>
    </div>
  );
}
