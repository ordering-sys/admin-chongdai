import Link from "next/link";
import { Badge, Card, Chip, inputClass, type Tone } from "@/components/ui";
import { cn, dateTime, maskEmail } from "@/lib/format";
import type { ActivityFeedRow } from "@/lib/supabase/database.types";
import { actionLabel, activityNote } from "../lib/describe";
import { ACTORS, type ActivityFilters, type ActivityPage } from "../server/activity";

const ACTOR: Record<(typeof ACTORS)[number], { label: string; plural: string; tone: Tone }> = {
  admin: { label: "Staff", plural: "Staff", tone: "gold" },
  host: { label: "Host", plural: "Hosts", tone: "jade" },
  guest: { label: "Guest", plural: "Guests", tone: "rose" },
  system: { label: "System", plural: "System", tone: "sand" },
};

function href(f: ActivityFilters, patch: Partial<ActivityFilters>) {
  const n = { ...f, page: 1, ...patch };
  const sp = new URLSearchParams();
  if (n.actor !== "all") sp.set("who", n.actor);
  if (n.q) sp.set("q", n.q);
  if (n.page > 1) sp.set("page", String(n.page));
  const s = sp.toString();
  return s ? `/audit?${s}` : "/audit";
}

/** Staff are named in full. For a guest's or the system's activity, the email is the invitation's host. */
function Who({ r }: { r: ActivityFeedRow }) {
  const email = r.actor === "admin" ? r.email : r.email && maskEmail(r.email);
  return (
    <div className="flex flex-col items-start gap-1">
      <Badge tone={ACTOR[r.actor].tone}>{ACTOR[r.actor].label}</Badge>
      {email && <span className="text-[13px] break-all">{r.actor === "guest" || r.actor === "system" ? `Host: ${email}` : email}</span>}
    </div>
  );
}

function About({ r }: { r: ActivityFeedRow }) {
  if (r.target_type === "account" || r.target_type === "admin") return <span className="text-muted">—</span>;
  const text = r.target_type === "invitation" && r.label !== r.target_id ? `/i/${r.label}` : r.label;
  const className = "font-mono text-xs break-all";
  return r.invitation_id ? (
    <Link href={`/invitations/${r.invitation_id}`} className={cn(className, "text-maroon underline decoration-line-strong underline-offset-4 hover:decoration-gold")}>{text}</Link>
  ) : (
    <span className={className}>{text}</span>
  );
}

const pageLink = "flex h-9 items-center rounded-[10px] border border-line-strong bg-white px-3.5 text-[13px] font-semibold text-maroon transition-colors hover:bg-sand-light";

export function ActivityView({ data, filters }: { data: ActivityPage; filters: ActivityFilters }) {
  const { rows, hasMore, complete } = data;
  return (
    <>
      {complete ? (
        <Card className="flex flex-wrap items-center gap-2.5 px-4 py-2.5">
          <nav aria-label="Filter by who did it" className="flex flex-wrap gap-1 rounded-full bg-sand-light p-1 ring-1 ring-line">
            <Chip to={href(filters, { actor: "all" })} on={filters.actor === "all"}>All</Chip>
            {ACTORS.map((a) => <Chip key={a} to={href(filters, { actor: a })} on={filters.actor === a}>{ACTOR[a].plural}</Chip>)}
          </nav>
          <form action="/audit" className="ml-auto">
            {filters.actor !== "all" && <input type="hidden" name="who" value={filters.actor} />}
            <label className="sr-only" htmlFor="audit-q">Search activity</label>
            <input id="audit-q" name="q" type="search" defaultValue={filters.q} placeholder="Email, slug, ref or action" className={cn(inputClass, "h-9 w-64 rounded-full px-4")} />
          </form>
        </Card>
      ) : (
        <Card className="px-5 py-3 text-[13px] text-muted">
          Only staff changes are shown. To also see what hosts and guests do, apply the migration 20270102140000_activity_log.sql from the host app.
        </Card>
      )}

      <Card className="overflow-x-auto px-4 py-2">
        <table className="w-full min-w-[820px] border-collapse text-sm">
          <thead>
            <tr className="text-left text-xs text-muted">
              {["When", "Who", "What", "About", "Details"].map((h) => <th key={h} className="px-2 py-2.5 font-semibold">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={5} className="px-2 py-8 text-center text-muted">No activity found.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-line align-top">
                <td className="px-2 py-2.5 whitespace-nowrap text-muted tabular-nums">{dateTime(r.created_at)}</td>
                <td className="px-2 py-2.5"><Who r={r} /></td>
                <td className="px-2 py-2.5 font-semibold">{actionLabel(r.action)}</td>
                <td className="px-2 py-2.5"><About r={r} /></td>
                <td className="px-2 py-2.5 text-muted">{(r.actor === "admin" ? r.reason : activityNote(r.details)) || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {(filters.page > 1 || hasMore) && (
        <nav aria-label="Pages" className="glass flex w-fit items-center gap-3 self-center rounded-[18px] px-4 py-2 text-[13px] shadow-card">
          {filters.page > 1 && <Link href={href(filters, { page: filters.page - 1 })} className={pageLink}>Newer</Link>}
          <span className="text-muted">Page {filters.page}</span>
          {hasMore && <Link href={href(filters, { page: filters.page + 1 })} className={pageLink}>Older</Link>}
        </nav>
      )}
    </>
  );
}
