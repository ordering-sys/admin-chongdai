"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";
import { SongForm } from "./SongForm";

export function AddSong() {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState(0);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const close = () => {
    setOpen(false);
    setKey((k) => k + 1); // fresh, empty form next time
  };

  return (
    <>
      <Button onClick={() => setOpen(true)} className="gap-2">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        Add song
      </Button>
      <dialog
        ref={ref}
        aria-labelledby="add-song-title"
        onClose={() => open && close()}
        onClick={(e) => { if (e.target === e.currentTarget) close(); }}
        className="m-auto w-[min(560px,calc(100vw-32px))] max-h-[calc(100dvh-48px)] overflow-y-auto rounded-card bg-solid p-0 text-charcoal shadow-lift backdrop:bg-black/50 open:animate-[modal-in_160ms_ease-out]"
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h2 id="add-song-title" className="text-lg font-semibold">New song</h2>
            <p className="text-[13px] text-muted">Hosts can pick it once it is visible.</p>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="flex size-9 cursor-pointer items-center justify-center rounded-full text-muted hover:bg-sand-light hover:text-charcoal"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        </div>
        <div className="p-5">{open && <SongForm key={key} onDone={close} />}</div>
      </dialog>
    </>
  );
}
