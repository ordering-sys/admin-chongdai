"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import { Button, inputClass } from "@/components/ui";
import type { PaymentStatus } from "@/lib/supabase/database.types";
import { checkPayment, updatePayment, type ActionState } from "../server/actions";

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

export function PaymentActions({ id, status, reference }: { id: string; status: PaymentStatus; reference: string }) {
  const [state, formAction, pending] = useActionState(updatePayment, {} as ActionState);
  const [chosen, setChosen] = useState<Action | null>(null);
  const router = useRouter();
  const [checking, startCheck] = useTransition();
  const [checkError, setCheckError] = useState("");

  function check() {
    setCheckError("");
    startCheck(async () => {
      try {
        const result = await checkPayment(id);
        if (result.ok) {
          // Under a "Pending" filter the paid row would vanish, so show this payment by its reference.
          router.replace(`/payments?${new URLSearchParams({ q: reference, id })}`);
        } else setCheckError(result.error ?? "Couldn't complete the check.");
      } catch {
        setCheckError("Couldn't complete the check. Reload this page to see the current status.");
      }
    });
  }

  const available: Action[] =
    status === "pending" ? ["mark_paid", "mark_expired"] : status === "expired" ? ["mark_paid"] : status === "paid" ? ["refund"] : [];

  if (available.length === 0) return <p className="text-[13px] text-muted">No actions for a refunded payment.</p>;

  return (
    <div className="flex flex-col gap-3">
      {!chosen && (status === "pending" || status === "expired") && (
        <div className="flex flex-col gap-1.5">
          <Button type="button" onClick={check} disabled={checking}>{checking ? "Asking Bakong…" : "Check with Bakong"}</Button>
          <p className="text-[13px] text-muted">If the money arrived, the invitation goes online.</p>
          {checkError && <p role="alert" className="text-[13px] text-alert">{checkError}</p>}
        </div>
      )}
      {!chosen && (
        <div className="flex gap-2">
          {available.map((a) => (
            <Button key={a} variant={a === "refund" ? "danger" : "secondary"} className="flex-1" disabled={checking} onClick={() => setChosen(a)}>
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
