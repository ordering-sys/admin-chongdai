import Link from "next/link";
import { Badge, Card } from "@/components/ui";
import { coupleName, dateTime, paidAmount, shortDate, usd } from "@/lib/format";
import { PAYMENT_STATUS } from "@/modules/payments/lib/status";
import type { HostDetail } from "../server/hosts";

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <Card className="flex flex-col gap-1 p-4">
      <span className="text-[11px] font-semibold tracking-wider text-muted uppercase">{label}</span>
      <span className={accent ? "text-2xl font-bold text-gold-ink tabular-nums" : "text-2xl font-bold text-charcoal tabular-nums"}>{value}</span>
    </Card>
  );
}

function SectionTitle({ title, count }: { title: string; count: number }) {
  return (
    <h2 className="glass flex items-center gap-2 rounded-[18px] px-4 py-2.5 text-base font-semibold text-maroon-dark shadow-card">
      {title}
      <span className="rounded-full bg-sand-light px-2 text-xs font-semibold text-muted ring-1 ring-line">{count}</span>
    </h2>
  );
}

export function HostDetailView({ d }: { d: HostDetail }) {
  const live = d.invitations.filter((i) => i.status === "live" && !i.purged_at).length;
  const drafts = d.invitations.filter((i) => i.status !== "live" && !i.purged_at).length;
  const paidCents = d.payments.filter((p) => p.status === "paid").reduce((sum, p) => sum + p.amount_usd_cents, 0);
  const initial = (d.profile.name ?? d.profile.email ?? "?")[0];

  return (
    <>
      <Link href="/hosts" className="glass flex min-h-11 w-fit items-center gap-1.5 rounded-[18px] px-4 text-sm font-medium text-muted shadow-card transition-colors hover:text-maroon">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m15 18-6-6 6-6" />
        </svg>
        All hosts
      </Link>

      <section className="flex flex-wrap items-center gap-5 rounded-card bg-linear-to-br from-maroon to-maroon-dark p-6 text-ivory shadow-lift">
        <span aria-hidden="true" className="flex size-16 shrink-0 items-center justify-center rounded-full bg-gold text-2xl font-semibold uppercase text-on-gold ring-4 ring-white/15">
          {initial}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold break-all">{d.profile.email ?? "No email"}</h1>
          {d.profile.name && <p className="mt-0.5 text-ivory/85">{d.profile.name}</p>}
        </div>
        <dl className="grid grid-cols-2 gap-x-8 gap-y-3 text-[13px] sm:grid-cols-4 [&_dt]:text-[11px] [&_dt]:font-semibold [&_dt]:tracking-wider [&_dt]:text-ivory/80 [&_dt]:uppercase [&_dd]:mt-1">
          <div><dt>Joined</dt><dd>{shortDate(d.profile.created_at)}</dd></div>
          <div><dt>Last sign-in</dt><dd>{d.lastSignIn ? dateTime(d.lastSignIn) : "—"}</dd></div>
          <div><dt>Signs in with</dt><dd className="capitalize">{d.providers.join(", ") || "—"}</dd></div>
          <div><dt>Language</dt><dd>{d.profile.language === "km" ? "Khmer" : "English"}</dd></div>
        </dl>
      </section>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Invitations" value={String(d.invitations.length)} />
        <Stat label="Live" value={String(live)} />
        <Stat label="Drafts" value={String(drafts)} />
        <Stat label="Total paid" value={paidCents ? usd(paidCents) : "—"} accent />
      </div>

      <div className="flex flex-wrap items-start gap-5">
        <section className="flex min-w-0 flex-[999_1_480px] flex-col gap-3">
          <SectionTitle title="Invitations" count={d.invitations.length} />
          {d.invitations.length === 0 ? (
            <Card className="p-8 text-center text-[13px] text-muted">No invitations yet.</Card>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3">
              {d.invitations.map((i) => (
                <Link key={i.id} href={`/invitations/${i.id}`} className="group flex flex-col gap-2 glass-flat rounded-[18px] p-4 shadow-card transition hover:-translate-y-0.5">
                  <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold group-hover:text-maroon">{coupleName(i)}</div>
                      <div className="truncate font-mono text-xs text-maroon/70">/i/{i.slug}</div>
                    </div>
                    <Badge tone={i.purged_at ? "sand" : i.status === "live" ? "jade" : i.paid_tier ? "alert" : "sand"}>
                      {i.purged_at ? "Purged" : i.status === "live" ? "Live" : i.paid_tier ? "Offline" : "Draft"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between text-[13px] text-muted">
                    <span>{i.event_date ? shortDate(i.event_date) : "No date yet"}</span>
                    <span className="capitalize">{i.paid_tier ?? "Unpaid"}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="flex min-w-0 flex-[1_1_380px] flex-col gap-3">
          <SectionTitle title="Payments" count={d.payments.length} />
          <Card className="overflow-hidden">
            {d.payments.length === 0 ? (
              <p className="p-8 text-center text-[13px] text-muted">No payments yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {d.payments.map((p) => (
                  <li key={p.id}>
                    <Link href={`/payments?id=${p.id}&q=${p.provider_ref}`} className="flex items-center gap-3 px-4 py-3 text-[13px] transition-colors hover:bg-ivory">
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-mono text-xs text-muted">{p.provider_ref}</div>
                        <div className="mt-0.5 capitalize">
                          {p.plan}
                          {p.kind === "upgrade" && <span className="ml-1.5 rounded bg-gold-soft px-1.5 py-0.5 text-[11px] font-semibold text-gold-ink">Upgrade</span>}
                          <span className="text-muted"> · {shortDate(p.created_at)}</span>
                        </div>
                      </div>
                      <span className="font-semibold tabular-nums">{paidAmount(p)}</span>
                      <Badge tone={PAYMENT_STATUS[p.status].tone}>{PAYMENT_STATUS[p.status].label}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>
      </div>
    </>
  );
}
