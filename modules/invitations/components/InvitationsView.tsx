import Link from "next/link";
import { Badge, Card, Chip, inputClass } from "@/components/ui";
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

/** The design's cover; a wedding and an engagement share one. Under it, for a design without a picture, are the two rings and its name. */
function Cover({ templateId, name, faded }: { templateId: string; name?: string; faded: boolean }) {
  return (
    <div aria-hidden="true" className={cn("relative aspect-[13/24] w-[76px] shrink-0 self-start overflow-hidden rounded-xl bg-jade-soft bg-[url(/openings/plain.svg)] bg-cover bg-center ring-1 ring-line", faded && "opacity-55 grayscale")}>
      <span className="absolute inset-x-2 top-[62%] text-center font-serif text-[10px] leading-tight text-gold-ink">{name}</span>
      <span className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(/openings/${templateId.replace(/-engagement$/, "")}.webp)` }} />
    </div>
  );
}

export function InvitationsView({ rows, filters, guestBaseUrl }: { rows: InvitationListItem[]; filters: InvitationFilters; guestBaseUrl: string }) {
  return (
    <>
      <Card className="flex flex-wrap items-center gap-2.5 px-4 py-2.5">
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

      {!guestBaseUrl && rows.some((r) => r.status === "live") && (
        <Card className="px-5 py-3 text-[13px] text-muted">Guest pages can&apos;t be opened from here until NEXT_PUBLIC_GUEST_SITE_URL is set.</Card>
      )}

      <section className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] gap-4">
        {rows.map((r) => {
          const status = r.purged ? { label: "Purged", tone: "sand" as const } : r.status === "live" ? { label: "Live", tone: "jade" as const } : r.paidTier ? { label: "Offline", tone: "alert" as const } : { label: "Draft", tone: "sand" as const };
          return (
            <Card key={r.id} flat className="flex flex-col overflow-hidden rounded-[20px]! transition-shadow hover:shadow-lift">
              <div className="flex flex-1 gap-3 p-3">
                <Cover templateId={r.templateId} name={r.template?.name_en} faded={r.status !== "live"} />
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge tone={status.tone}>{status.label}</Badge>
                    <Badge tone={r.paidTier === "premium" ? "gold" : "sand"}><span className="capitalize">{r.paidTier ?? "Unpaid"}</span></Badge>
                  </div>
                  <h2 className="mt-1.5 text-[15px] leading-tight font-bold">
                    <Link href={`/invitations/${r.id}`} className="line-clamp-2 break-words text-charcoal hover:text-maroon hover:underline hover:decoration-gold hover:underline-offset-4">{coupleName(r.names)}</Link>
                  </h2>
                  <p className="mt-1 text-[13px] leading-snug text-charcoal">
                    <span className="capitalize">{r.template?.event_type ?? "—"}</span> · {r.eventDate ? shortDate(r.eventDate) : "No date yet"}
                  </p>
                  <div className="mt-1 text-xs leading-normal text-muted">
                    <p className="truncate">{r.template?.name_en ?? "—"} · {maskEmail(r.email)}</p>
                    <p className="truncate font-mono text-[11px] leading-normal">/i/{r.slug}</p>
                  </div>
                  <dl className="mt-auto flex gap-4 pt-1.5 text-xs">
                    <div className="flex flex-row-reverse items-baseline gap-1.5"><dt className="text-muted">opens</dt><dd className="text-[15px] leading-none font-bold tabular-nums">{r.views.toLocaleString()}</dd></div>
                    <div className="flex flex-row-reverse items-baseline gap-1.5"><dt className="text-muted">replies</dt><dd className="text-[15px] leading-none font-bold tabular-nums">{r.rsvps.toLocaleString()}</dd></div>
                  </dl>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-line bg-sand-light px-3 py-2">
                <Link href={`/invitations/${r.id}`} className="flex h-9 items-center rounded-[10px] bg-maroon px-3.5 text-[13px] font-semibold text-ivory transition-colors hover:bg-maroon-dark">
                  Details
                </Link>
                {r.status === "live" && guestBaseUrl && (
                  <a href={`${guestBaseUrl}/i/${r.slug}`} target="_blank" rel="noreferrer" aria-label={`Open the guest page of ${coupleName(r.names)}`} className="flex h-9 items-center gap-1.5 rounded-[10px] border border-line-strong bg-white px-3 text-[13px] font-semibold text-maroon transition-colors hover:bg-sand-light">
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
