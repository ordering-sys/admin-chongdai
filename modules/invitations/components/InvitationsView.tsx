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
      <Card className="flex flex-wrap items-center gap-3 p-4">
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
      </Card>

      {rows.length === 0 && <Card className="p-10 text-center text-muted"><div className="font-semibold text-charcoal">No invitations match</div><div className="mt-1 text-[13px]">Try other filters or a different search.</div></Card>}

      <section className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,330px),1fr))] gap-5">
        {rows.map((r) => {
          const status = r.purged ? { label: "Purged", tone: "sand" as const } : r.status === "live" ? { label: "Live", tone: "jade" as const } : r.paidTier ? { label: "Offline", tone: "alert" as const } : { label: "Draft", tone: "sand" as const };
          return (
            <Card key={r.id} flat className="flex flex-col gap-4 p-4 transition-shadow hover:shadow-lift">
              <div className="flex gap-4">
                {/* The design's cover; a wedding and an engagement share one. A design without a picture shows the two rings. */}
                <span
                  aria-hidden="true"
                  className={cn("aspect-[13/24] w-[78px] shrink-0 self-start rounded-xl bg-jade-soft bg-cover bg-center ring-1 ring-line", r.status !== "live" && "opacity-55 grayscale")}
                  style={{ backgroundImage: `url(/openings/${r.templateId.replace(/-engagement$/, "")}.webp), url(/openings/plain.svg)` }}
                />
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start gap-2">
                    <h2 className="min-w-0 flex-1 text-[17px] leading-snug font-bold">
                      <Link href={`/invitations/${r.id}`} className="line-clamp-2 break-words text-charcoal hover:text-maroon hover:underline hover:decoration-gold hover:underline-offset-4">{coupleName(r.names)}</Link>
                    </h2>
                    <Badge tone={status.tone}>{status.label}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-charcoal">
                    <span className="capitalize">{r.template?.event_type ?? "—"}</span> · {r.eventDate ? shortDate(r.eventDate) : "No date yet"}
                  </p>
                  <div className="mt-auto pt-2 text-[13px] leading-relaxed text-muted">
                    <p className="truncate">{r.template?.name_en ?? "—"}</p>
                    <p className="truncate">{maskEmail(r.email)}</p>
                    <p className="truncate font-mono text-xs leading-relaxed">/i/{r.slug}</p>
                  </div>
                </div>
              </div>

              <dl className="grid grid-cols-3 border-y border-line py-3 text-[13px]">
                <div><dt className="text-muted">Opens</dt><dd className="text-lg leading-tight font-bold tabular-nums">{r.views.toLocaleString()}</dd></div>
                <div><dt className="text-muted">Replies</dt><dd className="text-lg leading-tight font-bold tabular-nums">{r.rsvps.toLocaleString()}</dd></div>
                <div><dt className="text-muted">Plan</dt><dd className={cn("text-lg leading-tight font-bold capitalize", r.paidTier === "premium" ? "text-gold-ink" : r.paidTier ? "text-charcoal" : "text-muted")}>{r.paidTier ?? "Unpaid"}</dd></div>
              </dl>

              <div className="mt-auto flex flex-wrap items-center gap-2">
                <Link href={`/invitations/${r.id}`} className="flex h-10 items-center rounded-xl bg-maroon px-4 text-sm font-semibold text-ivory transition-colors hover:bg-maroon-dark">
                  Details
                </Link>
                {r.status === "live" && (
                  <a href={`${guestBaseUrl}/i/${r.slug}`} target="_blank" rel="noreferrer" aria-label={`Open the guest page of ${coupleName(r.names)}`} className="flex h-10 items-center gap-1.5 rounded-xl border border-line-strong px-3.5 text-sm font-semibold text-maroon transition-colors hover:bg-sand-light">
                    Open <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" /></svg>
                  </a>
                )}
                <LiveToggle quiet id={r.id} live={r.status === "live"} canRepublish={Boolean(r.paidTier && r.publishedAt && !r.purged)} />
              </div>
            </Card>
          );
        })}
      </section>
      {rows.length === 60 && <Card className="px-5 py-3 text-center text-[13px] text-muted">Showing the 60 most recently edited. Search or filter to narrow down.</Card>}
    </>
  );
}
