"use client";

import { startTransition, useActionState, useRef, useState } from "react";
import { Button } from "@/components/ui";
import { cn } from "@/lib/format";
import { verifyCode, type CodeState } from "../server/actions";

const LENGTH = 6;

/**
 * The 6-digit authenticator code, for signing in and for finishing setup. Sends itself on the last digit.
 * The six boxes are only drawn: one real, see-through input lies over them, so pasting, autofill
 * and screen readers work as with any single field.
 */
export function CodeForm({ submitLabel }: { submitLabel: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState("");
  const [state, action, pending] = useActionState(async (prev: CodeState, form: FormData) => {
    const result = await verifyCode(prev, form);
    // Still here, so it was refused: empty the boxes for the next try.
    setCode("");
    input.current?.focus();
    return result;
  }, {} as CodeState);

  function submit(value: string) {
    if (pending) return;
    const form = new FormData();
    form.set("code", value);
    startTransition(() => action(form));
  }

  function change(raw: string) {
    if (pending) return;
    const next = raw.replace(/\D/g, "").slice(0, LENGTH);
    setCode(next);
    if (next.length === LENGTH && next !== code) submit(next);
  }

  /** Digits are only added or removed at the end, so the cursor always matches the highlighted box. */
  function cursorToEnd(el: HTMLInputElement) {
    const end = el.value.length;
    if (el.selectionStart !== end || el.selectionEnd !== end) el.setSelectionRange(end, end);
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(code);
      }}
      className="flex flex-col gap-4"
    >
      <div className="flex flex-col gap-2">
        <label htmlFor="code" className="font-medium">6-digit code</label>
        <div className="group relative">
          <div aria-hidden="true" className="grid grid-cols-6 gap-2">
            {Array.from({ length: LENGTH }, (_, i) => (
              <span
                key={i}
                className={cn(
                  "flex aspect-square items-center justify-center rounded-xl border bg-white text-2xl font-bold tabular-nums transition-colors",
                  state.error && !code ? "border-alert" : code[i] ? "border-maroon night:border-gold" : "border-line-strong",
                  i === Math.min(code.length, LENGTH - 1) && !pending && "group-focus-within:border-gold group-focus-within:ring-2 group-focus-within:ring-gold",
                  pending && "opacity-60",
                )}
              >
                {code[i]}
              </span>
            ))}
          </div>
          {/* outline-none!: the highlighted box is the focus mark, in place of the outline in globals.css. */}
          <input
            ref={input}
            id="code"
            name="code"
            value={code}
            onChange={(e) => change(e.target.value)}
            onSelect={(e) => cursorToEnd(e.currentTarget)}
            required
            autoFocus
            readOnly={pending}
            inputMode="numeric"
            autoComplete="one-time-code"
            aria-invalid={Boolean(state.error)}
            aria-describedby={state.error ? "code-error" : undefined}
            className="absolute inset-0 size-full cursor-text bg-transparent text-base text-transparent caret-transparent outline-none! selection:bg-transparent"
          />
        </div>
      </div>
      {state.error && !pending && <p id="code-error" role="alert" className="text-alert">{state.error}</p>}
      <Button type="submit" disabled={pending || code.length < LENGTH}>{pending ? "Checking…" : submitLabel}</Button>
    </form>
  );
}
