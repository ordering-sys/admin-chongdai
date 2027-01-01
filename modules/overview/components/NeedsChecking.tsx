"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { Button, Card, inputClass } from "@/components/ui";
import { checkPayment, updatePayment, type ActionState } from "@/modules/payments/server/actions";

/** Text only, already formatted on the server. */
export type QueueItem = { id: string; names: string; plan: string; amount: string; reference: string; since: string };

/** KHQR payments Bakong never confirmed, each settled here with a reason, and unpaid drafts whose event is close. */
export function NeedsChecking({ items, total, draftsEventSoon }: { items: QueueItem[]; total: number; draftsEventSoon: number }) {
  const [picked, setPicked] = useState<QueueItem | null>(null);
  const [notice, setNotice] = useState("");

  return (
    <Card className="flex min-w-0 flex-[1_1_320px] flex-col gap-3.5 p-6">
      <div>
        <h2 className="text-lg font-bold">Needs checking</h2>
        <p className="text-muted">Pending for over 15 minutes. Bakong didn&apos;t confirm them.</p>
      </div>

      {items.map((p) => (
        <div key={p.id} className="flex items-center justify-between gap-3 rounded-[18px] bg-white py-3 pr-3 pl-4">
          <div className="min-w-0">
            <p className="truncate font-semibold">{p.names}</p>
            <p className="text-sm text-muted"><span className="capitalize">{p.plan}</span> {p.amount} · {p.since}</p>
          </div>
          <Button
            className="shrink-0"
            aria-label={`Check payment for ${p.names}`}
            onClick={() => {
              setNotice("");
              setPicked(p);
            }}
          >
            Check
          </Button>
        </div>
      ))}
      {items.length === 0 && <p className="rounded-[18px] bg-white px-4 py-5 font-semibold">Nothing waiting. Every payment is settled.</p>}
      {total > items.length && (
        <Link href="/payments?status=pending" className="flex min-h-11 items-center font-semibold text-maroon underline decoration-gold underline-offset-4">
          See all pending payments ({total})
        </Link>
      )}
      {draftsEventSoon > 0 && (
        <Link href="/invitations?status=draft&soon=1" className="rounded-[18px] bg-gold-soft px-4 py-3 text-gold-ink">
          <span className="block font-semibold">{draftsEventSoon} unpaid draft{draftsEventSoon === 1 ? "" : "s"} with an event in the next 7 days</span>
          <span className="block text-sm">These hosts may need help publishing.</span>
        </Link>
      )}
      <p role="status" className="mt-auto font-semibold text-jade-ink">{notice}</p>

      {picked && (
        <PaymentDialog
          key={picked.id}
          payment={picked}
          onClose={() => setPicked(null)}
          onDone={(message) => {
            setPicked(null);
            setNotice(`${picked.names}: ${message}`);
          }}
        />
      )}
    </Card>
  );
}

function PaymentDialog({ payment, onClose, onDone }: { payment: QueueItem; onClose: () => void; onDone: (message: string) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState("");
  const [state, action, pending] = useActionState(async (prev: ActionState, form: FormData) => {
    const result = await updatePayment(prev, form);
    if (result.ok) onDone(result.message ?? "Saved.");
    return result;
  }, {} as ActionState);

  const [checking, startCheck] = useTransition();
  const [checkError, setCheckError] = useState("");

  function check() {
    setCheckError("");
    startCheck(async () => {
      try {
        const result = await checkPayment(payment.id);
        if (result.ok) onDone(result.message ?? "Paid.");
        else setCheckError(result.error ?? "Couldn't complete the check.");
      } catch {
        setCheckError("Couldn't complete the check. Reload this page to see the current status.");
      }
    });
  }

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const ready = reason.trim().length >= 5 && !pending && !checking;
  return (
    <dialog
      ref={ref}
      aria-labelledby="check-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget && !pending && !checking) onClose();
      }}
      className="m-auto w-[min(480px,calc(100vw-32px))] rounded-card bg-solid p-0 text-charcoal shadow-lift backdrop:bg-black/50 open:animate-[modal-in_160ms_ease-out]"
    >
      <form action={action} className="flex flex-col gap-4 p-6">
        <input type="hidden" name="id" value={payment.id} />
        <h2 id="check-title" className="text-xl font-bold">Did this payment arrive?</h2>
        <div className="rounded-2xl border border-line px-4 py-3">
          <p className="font-semibold">{payment.names}</p>
          <p className="text-muted"><span className="capitalize">{payment.plan}</span> · {payment.amount} · {payment.since}</p>
          <p className="text-sm break-all text-muted">Reference {payment.reference}</p>
        </div>
        <Button type="button" autoFocus onClick={check} disabled={checking || pending}>{checking ? "Asking Bakong…" : "Check with Bakong"}</Button>
        {checkError && <p role="alert" className="text-alert">{checkError}</p>}
        <p>Or settle it yourself: look for it in the bank account first. Marking it paid puts the invitation online straight away.</p>
        <label className="flex flex-col gap-1.5 font-semibold">
          Reason, saved in the audit log
          <textarea
            name="reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            required
            minLength={5}
            maxLength={500}
            rows={3}
            placeholder="Found in the bank statement at 14:02"
            className={`${inputClass} h-auto py-2.5 font-normal`}
          />
        </label>
        {state.error && <p role="alert" className="text-alert">{state.error}</p>}
        <div className="flex flex-wrap gap-2.5">
          <Button type="submit" name="action" value="mark_paid" variant="secondary" disabled={!ready} className="flex-[1_1_100%]">{pending ? "Saving…" : "Mark as paid"}</Button>
          <Button type="submit" name="action" value="mark_expired" variant="secondary" disabled={!ready} className="flex-1">Mark as expired</Button>
          <Button variant="secondary" type="button" disabled={pending || checking} onClick={onClose} className="flex-1">Cancel</Button>
        </div>
      </form>
    </dialog>
  );
}
