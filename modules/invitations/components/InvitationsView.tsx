import Link from "next/link";
import { Badge, Card, inputClass } from "@/components/ui";
import { cn, coupleName, maskEmail, shortDate } from "@/lib/format";
import type { InvitationFilters, InvitationListItem } from "../server/invitations";
import { LiveToggle } from "./LiveToggle";

function href(f: InvitationFilters, patch: Partial<InvitationFilters>) {
  const n = { ...f, ...patch };
  const sp = new URLSearchParams();
  if (n.status !== "all") sp.set("status", n.status);
  if (n.type !== "all") sp.set("type", n.type);
  if (n.soon) sp.set("soon", "1");
  if (n.q) sp.set("q", n.q);
  const s = sp.toString();
  return s ? `/invitations?${s}` : "/invitations";
}

function Chip({ to, on, children }: { to: string; on: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={to}
      aria-current={on ? "page" : undefined}
      className={cn(
        "flex h-8 items-center rounded-full px-3.5 text-[13px] font-semibold transition-colors",
        on ? "bg-maroon text-ivory shadow-sm" : "text-muted hover:bg-white hover:text-charcoal",
      )}
    >
      {children}
    </Link>
  );
}

export function InvitationsView({ rows, filters, guestBaseUrl }: { rows: InvitationListItem[]; filters: InvitationFilters; guestBaseUrl: string }) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <nav aria-label="Filter by status" className="flex gap-1 rounded-full bg-sand-light p-1 ring-1 ring-line">
        <Chip to={href(filters, { status: "all" })} on={filters.status === "all"}>All</Chip>
        <Chip to={href(filters, { status: "live" })} on={filters.status === "live"}>Live</Chip>
        <Chip to={href(filters, { status: "draft" })} on={filters.status === "draft"}>Draft</Chip>
        </nav>
        <nav aria-label="Filter by type" className="flex flex-wrap gap-1 rounded-full bg-sand-light p-1 ring-1 ring-line">
        <Chip to={href(filters, { type: filters.type === "wedding" ? "all" : "wedding" })} on={filters.type === "wedding"}>Wedding</Chip>
        <Chip to={href(filters, { type: filters.type === "engagement" ? "all" : "engagement" })} on={filters.type === "engagement"}>Engagement</Chip>
        <Chip to={href(filters, { soon: !filters.soon })} on={filters.soon}>Event in next 7 days</Chip>
        </nav>
        <form action="/invitations" className="relative ml-auto flex items-center">
          {filters.status !== "all" && <input type="hidden" name="status" value={filters.status} />}
          {filters.type !== "all" && <input type="hidden" name="type" value={filters.type} />}
          {filters.soon && <input type="hidden" name="soon" value="1" />}
          <label className="sr-only" htmlFor="inv-q">Search invitations</label>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="pointer-events-none absolute left-3.5 text-muted"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input id="inv-q" name="q" defaultValue={filters.q} placeholder="Couple or slug" type="search" className={cn(inputClass, "h-9 w-64 rounded-full pr-4 pl-9")} />
        </form>
      </div>

      {rows.length === 0 && <Card className="p-10 text-center text-muted"><div className="font-semibold text-charcoal">No invitations match</div><div className="mt-1 text-[13px]">Try other filters or a different search.</div></Card>}

      <section className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-5">
        {rows.map((r) => {
          const status = r.purged ? { label: "Purged", tone: "sand" as const } : r.status === "live" ? { label: "Live", tone: "jade" as const } : r.paidTier ? { label: "Offline", tone: "alert" as const } : { label: "Draft", tone: "sand" as const };
          return (
            <Card key={r.id} className={cn("relative flex flex-col gap-4 overflow-hidden p-5 pt-6 transition-shadow hover:shadow-lift", "before:absolute before:inset-x-0 before:top-0 before:h-1", status.tone === "jade" ? "before:bg-jade" : status.tone === "alert" ? "before:bg-alert" : "before:bg-line-strong")}>
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-base font-bold text-charcoal">{coupleName(r.names)}</div>
                  <div className="mt-0.5 truncate font-mono text-xs text-maroon/70">/i/{r.slug}</div>
                  <div className="mt-2.5 flex items-center gap-1.5 text-[13px] text-muted capitalize"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" className="shrink-0"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg><span className="truncate">
                    {r.template?.event_type ?? "—"} · {r.eventDate ? shortDate(r.eventDate) : "No date yet"}
                  </span></div>
                  <div className="mt-1 flex items-center gap-1.5 text-[13px] text-muted"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" className="shrink-0"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></svg><span className="truncate">{maskEmail(r.email)} · {r.template?.name_en}</span></div>
                </div>
                <Badge tone={status.tone}>{status.label}</Badge>
              </div>
              <div className="grid grid-cols-3 divide-x divide-line rounded-xl bg-sand-light py-2.5 text-center text-[11px] font-medium tracking-wide text-muted uppercase">
                <div><div className="text-lg font-bold normal-case tracking-normal text-charcoal tabular-nums">{r.views.toLocaleString()}</div>Opens</div>
                <div><div className="text-lg font-bold normal-case tracking-normal text-charcoal tabular-nums">{r.rsvps.toLocaleString()}</div>Replies</div>
                <div><div className={cn("text-lg font-bold normal-case tracking-normal capitalize", r.paidTier ? "text-gold-ink" : "text-muted")}>{r.paidTier ?? "Unpaid"}</div>Plan</div>
              </div>
              <div className="mt-auto flex flex-wrap gap-2">
                {r.status === "live" && (
                  <a href={`${guestBaseUrl}/i/${r.slug}`} target="_blank" rel="noreferrer" className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-[10px] border border-line-strong text-sm font-semibold text-maroon transition-colors hover:bg-sand-light">
                    Open <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" /></svg>
                  </a>
                )}
                <Link href={`/payments?q=${r.slug}`} className="flex h-9 flex-1 items-center justify-center rounded-[10px] border border-line-strong text-sm font-semibold transition-colors hover:bg-sand-light">
                  Payments
                </Link>
                <LiveToggle id={r.id} live={r.status === "live"} canRepublish={Boolean(r.paidTier && r.publishedAt && !r.purged)} />
              </div>
            </Card>
          );
        })}
      </section>
      {rows.length === 60 && <p className="text-center text-[13px] text-muted">Showing the 60 most recently edited. Search or filter to narrow down.</p>}
    </>
  );
}
