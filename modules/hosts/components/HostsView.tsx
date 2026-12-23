import Link from "next/link";
import { Card, inputClass } from "@/components/ui";
import { cn, shortDate, usd } from "@/lib/format";
import type { HostListItem } from "../server/hosts";

export function HostsView({ rows, q }: { rows: HostListItem[]; q: string }) {
  return (
    <div className="flex flex-col">
      <Card className="flex min-w-0 flex-col overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-4">
          <span className="rounded-full bg-sand-light px-3 py-1 text-[13px] font-semibold text-muted ring-1 ring-line">{rows.length === 100 ? "Newest 100 hosts" : `${rows.length} host${rows.length === 1 ? "" : "s"}`}</span>
          <form action="/hosts" className="relative ml-auto flex items-center">
            <label className="sr-only" htmlFor="host-q">Search hosts</label>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="pointer-events-none absolute left-3.5 text-muted"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            <input id="host-q" name="q" defaultValue={q} placeholder="Email or name" type="search" className={cn(inputClass, "h-9 w-64 rounded-full pr-4 pl-9")} />
          </form>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-line bg-ivory/60 text-left text-[11px] tracking-wider text-muted uppercase">
                <th className="py-3 pr-2 pl-5 font-semibold">Host</th>
                <th className="px-2 py-3 text-center font-semibold">Live</th>
                <th className="px-2 py-3 text-center font-semibold">Drafts</th>
                <th className="px-2 py-3 text-right font-semibold">Paid</th>
                <th className="w-4" aria-hidden="true" />
                <th className="px-2 py-3 font-semibold">Language</th>
                <th className="px-2 py-3 font-semibold">Joined</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-muted"><div className="font-semibold text-charcoal">No hosts match</div><div className="mt-1 text-xs">Try a different email or name.</div></td></tr>
              )}
              {rows.map((h) => (
                <tr key={h.id} className={cn("relative border-t border-line first:border-t-0 transition-colors", "hover:bg-ivory")}>
                  <td className="py-3 pr-2 pl-5">
                    <Link href={`/hosts/${h.id}`} className="flex items-center gap-3 after:absolute after:inset-0 hover:text-maroon">
                      <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gold-soft text-sm font-semibold uppercase text-gold-ink">{(h.name ?? h.email ?? "?")[0]}</span>
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate font-semibold">{h.email ?? "No email"}</span>
                        {h.name && <span className="truncate text-xs text-muted">{h.name}</span>}
                      </span>
                    </Link>
                  </td>
                  <td className="px-2 py-3 text-center"><span className={cn("inline-flex min-w-7 justify-center rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums", h.live ? "bg-jade-soft text-jade-ink" : "text-muted")}>{h.live}</span></td>
                  <td className="px-2 py-3 text-center tabular-nums text-muted">{h.drafts}</td>
                  <td className={cn("px-2 py-3 text-right tabular-nums", h.paidCents ? "font-semibold" : "text-muted")}>{h.paidCents ? usd(h.paidCents) : "—"}</td>
                  <td aria-hidden="true" />
                  <td className="px-2 py-3"><span className="rounded-md bg-sand-light px-1.5 py-0.5 text-[11px] font-semibold uppercase text-muted">{h.language}</span></td>
                  <td className="px-2 py-3 whitespace-nowrap text-muted">{shortDate(h.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

    </div>
  );
}

