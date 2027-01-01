"use client";

import { useActionState } from "react";
import { Card } from "@/components/ui";
import { cn } from "@/lib/format";
import { setHomePlace, type ActionState } from "../server/actions";
import type { HomeDesign } from "../server/catalog";

const PLACES = [
  { value: "first", label: "First" },
  { value: "more", label: "More" },
  { value: "hidden", label: "Hidden" },
] as const;

/** One row per design: shown first on the public home page, after "Show all designs", or not at all. */
export function HomeDesigns({ designs }: { designs: HomeDesign[] }) {
  const [state, action, pending] = useActionState(setHomePlace, {} as ActionState);
  const on = designs.filter((d) => d.active);
  const count = (place: HomeDesign["place"]) => on.filter((d) => d.place === place).length;

  return (
    <Card className="p-5">
      <form action={action} className="flex flex-col gap-4">
        <p className="text-[13px] text-muted">
          <b className="font-semibold text-charcoal">{count("first")}</b> shown first,{" "}
          <b className="font-semibold text-charcoal">{count("more")}</b> more after “Show all designs”,{" "}
          <b className="font-semibold text-charcoal">{count("hidden")}</b> hidden. Six first fills one row; phones start with four.
        </p>

        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,310px),1fr))] gap-x-6">
          {designs.map((d) => (
            <li key={d.id} className="flex items-center gap-3 border-t border-line py-2.5">
              {/* A design without a picture shows the plain tile. */}
              <span
                aria-hidden
                className={cn("h-16 w-9 shrink-0 rounded-md bg-jade-soft bg-cover bg-center", (!d.active || d.place === "hidden") && "opacity-40 grayscale")}
                style={{ backgroundImage: `url(/openings/${d.id}.webp)` }}
              />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <p className="truncate text-sm font-semibold">{d.name}</p>
                {d.active ? (
                  <div role="group" aria-label={`${d.name} on the home page`} className="flex rounded-[10px] bg-sand p-0.5">
                    {PLACES.map((p) => (
                      <button
                        key={p.value}
                        type="submit"
                        name="set"
                        value={`${d.id}:${p.value}`}
                        aria-pressed={d.place === p.value}
                        disabled={pending || d.place === p.value}
                        className={cn(
                          "min-h-8 flex-1 cursor-pointer rounded-lg px-2 text-[13px] whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-maroon/30 focus-visible:outline-none disabled:cursor-default",
                          d.place === p.value ? "bg-solid font-semibold text-maroon-dark shadow-sm" : "text-muted hover:text-charcoal",
                        )}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-[13px] text-muted">Hidden from hosts, so not on the home page</p>
                )}
              </div>
            </li>
          ))}
        </ul>

        {/* Stays in view, so the result shows wherever in the list the change was made. */}
        <p
          role="status"
          className={cn(
            "sticky bottom-3 self-center rounded-xl bg-solid px-4 py-2 text-[13px] font-medium shadow-lift empty:sr-only",
            state.error && !pending ? "text-alert" : "text-jade-ink",
          )}
        >
          {pending ? "Saving…" : state.error ?? state.message}
        </p>
      </form>
    </Card>
  );
}
