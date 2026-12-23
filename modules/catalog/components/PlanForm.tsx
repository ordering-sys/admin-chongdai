"use client";

import { useActionState } from "react";
import { Badge, Button } from "@/components/ui";
import type { PlanRow } from "@/lib/supabase/database.types";
import { cn } from "@/lib/format";
import { savePlan, type ActionState } from "../server/actions";

function Field({
  label,
  name,
  defaultValue,
  hint,
  prefix,
  suffix,
}: {
  label: string;
  name: string;
  defaultValue: string | number;
  hint?: string;
  prefix?: string;
  suffix?: string;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-charcoal/80">{label}</span>
      <span className="flex h-10 items-center rounded-[10px] border border-line-strong bg-white transition-shadow focus-within:border-maroon focus-within:ring-2 focus-within:ring-maroon/20">
        {prefix && <span className="pl-3 text-sm text-muted">{prefix}</span>}
        <input
          name={name}
          defaultValue={defaultValue}
          inputMode="decimal"
          required
          className="h-full w-full min-w-0 bg-transparent px-3 font-[inherit] tabular-nums text-charcoal outline-none"
        />
        {suffix && <span className="pr-3 text-xs text-muted">{suffix}</span>}
      </span>
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-gold-ink/80">{title}</legend>
      <div className="grid grid-cols-2 gap-3">{children}</div>
    </fieldset>
  );
}

export function PlanForm({ plan }: { plan: PlanRow }) {
  const [state, action, pending] = useActionState(savePlan, {} as ActionState);
  const premium = plan.tier === "premium";
  return (
    <form
      action={action}
      className={cn(
        "relative flex flex-col overflow-hidden rounded-card bg-white",
        premium ? "shadow-[0_0_0_1px_var(--color-gold),0_10px_28px_-12px_rgba(122,31,43,0.25)]" : "shadow-card",
      )}
    >
      <input type="hidden" name="tier" value={plan.tier} />
      <div className={cn("h-1", premium ? "bg-linear-to-r from-gold via-gold-light to-gold" : "bg-line")} />

      <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
        <div>
          <p className={cn("text-lg font-bold capitalize", premium ? "text-maroon" : "text-charcoal")}>{plan.tier}</p>
          <p className="mt-0.5 flex items-baseline gap-1.5">
            <span className="text-3xl font-bold tabular-nums text-maroon-dark">${(plan.price_usd_cents / 100).toFixed(2)}</span>
            <span className="text-sm text-muted">/ {plan.price_khr.toLocaleString()} ៛</span>
          </p>
        </div>
        <Badge tone={premium ? "gold" : "sand"}>Online {plan.online_months} months after the event</Badge>
      </div>

      <div className="flex flex-col gap-5 px-5 py-5">
        <Group title="Pricing">
          <Field label="Price USD" name="price_usd" prefix="$" defaultValue={(plan.price_usd_cents / 100).toFixed(2)} />
          <Field label="Price riel" name="price_khr" suffix="៛" defaultValue={plan.price_khr} />
        </Group>
        <Group title="Limits">
          <Field label="Guest replies" name="max_rsvps" defaultValue={plan.max_rsvps} hint={premium ? "Shown to hosts as unlimited" : undefined} />
          <Field label="Photos" name="max_photos" defaultValue={plan.max_photos} hint="0 to 20" />
        </Group>
      </div>

      <div className="mt-auto flex items-center justify-end gap-3 border-t border-line bg-sand-light/60 px-5 py-3">
        {state.error && <span role="alert" className="mr-auto text-[13px] text-alert">{state.error}</span>}
        {state.ok && <span role="status" className="mr-auto text-[13px] text-jade-ink">{state.message}</span>}
        <Button type="submit" variant={premium ? "primary" : "secondary"} disabled={pending} className="h-10">
          {pending ? "Saving…" : "Save plan"}
        </Button>
      </div>
    </form>
  );
}
