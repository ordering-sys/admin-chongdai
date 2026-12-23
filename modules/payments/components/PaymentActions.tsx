"use client";

import { useActionState, useState } from "react";
import { Button, inputClass } from "@/components/ui";
import type { PaymentStatus } from "@/lib/supabase/database.types";
import { updatePayment, type ActionState } from "../server/actions";

type Action = "mark_paid" | "mark_expired" | "refund";

const LABEL: Record<Action, string> = {
  mark_paid: "Mark paid",
  mark_expired: "Mark expired",
  refund: "Refund",
};

const HELP: Record<Action, string> = {
  mark_paid: "Publishes the invitation, the same as a confirmed Bakong payment. Only do this after you've seen the money arrive.",
  mark_expired: "Closes this payment. The host can start a new one.",
  refund: "Marks the payment refunded. Send the money back yourself; the invitation stays live until you unpublish it.",
};

export function PaymentActions({ id, status }: { id: string; status: PaymentStatus }) {
  const [state, formAction, pending] = useActionState(updatePayment, {} as ActionState);
  const [chosen, setChosen] = useState<Action | null>(null);

  const available: Action[] =
    status === "pending" ? ["mark_paid", "mark_expired"] : status === "expired" ? ["mark_paid"] : status === "paid" ? ["refund"] : [];

  if (available.length === 0) return <p className="text-[13px] text-muted">No actions for a refunded payment.</p>;

  return (
    <div className="flex flex-col gap-3">
      {!chosen && (
        <div className="flex gap-2">
          {available.map((a) => (
            <Button key={a} variant={a === "refund" ? "danger" : a === "mark_paid" ? "primary" : "secondary"} className="flex-1" onClick={() => setChosen(a)}>
              {LABEL[a]}
            </Button>
          ))}
        </div>
      )}

      {chosen && (
        <form action={formAction} className="flex flex-col gap-3 rounded-[10px] bg-sand-light p-3">
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="action" value={chosen} />
          <p className="text-[13px]">{HELP[chosen]}</p>
          <label className="flex flex-col gap-1.5 text-[13px] font-medium">
            Reason (saved in the audit log)
            <textarea name="reason" required minLength={5} maxLength={500} rows={2} className={`${inputClass} h-auto py-2`} />
          </label>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" className="flex-1" onClick={() => setChosen(null)}>Cancel</Button>
            <Button type="submit" variant={chosen === "refund" ? "danger" : "primary"} className="flex-1" disabled={pending}>
              {pending ? "Saving…" : `Confirm: ${LABEL[chosen].toLowerCase()}`}
            </Button>
          </div>
        </form>
      )}

      {state.error && <p role="alert" className="text-[13px] text-alert">{state.error}</p>}
      {state.ok && <p role="status" className="text-[13px] text-jade-ink">{state.message}</p>}
    </div>
  );
}
