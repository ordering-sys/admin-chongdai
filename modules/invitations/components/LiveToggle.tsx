"use client";

import { useActionState, useState } from "react";
import { Button, inputClass } from "@/components/ui";
import { setInvitationLive, type ActionState } from "../server/actions";

export function LiveToggle({ id, live, canRepublish }: { id: string; live: boolean; canRepublish: boolean }) {
  const [state, formAction, pending] = useActionState(setInvitationLive, {} as ActionState);
  const [open, setOpen] = useState(false);

  if (!live && !canRepublish) return null;

  if (!open) {
    return (
      <>
        <Button variant={live ? "danger" : "secondary"} className="h-9 flex-1 text-sm" onClick={() => setOpen(true)}>
          {live ? "Unpublish" : "Republish"}
        </Button>
        {state.ok && <p role="status" className="basis-full text-[13px] text-jade-ink">{state.message}</p>}
      </>
    );
  }

  return (
    <form action={formAction} className="flex basis-full flex-col gap-2 rounded-[10px] bg-sand-light p-3">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="live" value={live ? "0" : "1"} />
      <label className="flex flex-col gap-1.5 text-[13px] font-medium">
        {live ? "Why take it offline? Guests will see a not-found page." : "Why put it back online?"}
        <input name="reason" required minLength={5} maxLength={500} className={inputClass} />
      </label>
      <div className="flex gap-2">
        <Button type="button" variant="secondary" className="h-10 flex-1" onClick={() => setOpen(false)}>Cancel</Button>
        <Button type="submit" variant={live ? "danger" : "primary"} className="h-10 flex-1" disabled={pending}>
          {pending ? "Saving…" : live ? "Unpublish" : "Republish"}
        </Button>
      </div>
      {state.error && <p role="alert" className="text-[13px] text-alert">{state.error}</p>}
    </form>
  );
}
