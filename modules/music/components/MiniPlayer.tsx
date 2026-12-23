"use client";

import { useEffect, useRef, useState } from "react";

const fmt = (s: number) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");

export function MiniPlayer({ src, title, duration }: { src: string; title: string; duration: string }) {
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

  return (
    <div className="flex w-full max-w-[320px] items-center gap-3 rounded-full bg-sand-light py-1.5 pr-4 pl-1.5">
      <audio
        ref={ref}
        src={src}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => { setPlaying(false); setTime(0); }}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setTotal(e.currentTarget.duration)}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={`${playing ? "Pause" : "Play"} ${title}`}
        className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-maroon text-ivory shadow-sm transition hover:bg-maroon-dark active:scale-95"
      >
        {playing ? (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
        ) : (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="ml-0.5"><path d="M7 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 7 5.5Z" /></svg>
        )}
      </button>
      <input
        type="range"
        min={0}
        max={total || 1}
        step={0.1}
        value={time}
        onChange={(e) => { const a = ref.current; if (a) a.currentTime = Number(e.target.value); }}
        aria-label={`Seek ${title}`}
        disabled={!total}
        className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full accent-maroon disabled:cursor-default"
        style={{ background: `linear-gradient(to right, var(--color-maroon) ${pct}%, var(--color-line-strong) ${pct}%)` }}
      />
      <span className="w-[76px] shrink-0 text-right text-xs text-muted tabular-nums">
        {fmt(time)} / {total ? fmt(total) : duration}
      </span>
    </div>
  );
}
