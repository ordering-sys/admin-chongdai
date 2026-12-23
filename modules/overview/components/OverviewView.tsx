import Link from "next/link";
import { Badge, Card } from "@/components/ui";
import { coupleName, dateTime, maskEmail, paidAmount, usd } from "@/lib/format";
import { PAYMENT_STATUS } from "@/modules/payments/lib/status";
import type { Overview } from "../server/overview";
import { ConversionRing, PlanDonut, RevenueChart, RevenueSparkline } from "./OverviewCharts";

function Stat({ label, value, note, good, children }: { label: string; value: string; note: string; good?: boolean; children?: React.ReactNode }) {
  return (
    <Card className="flex items-end justify-between gap-3 p-[18px]">
      <div className="flex min-w-0 flex-col gap-1.5">
        <span className="text-[13px] text-muted">{label}</span>
        <span className="text-[28px] leading-tight font-bold tabular-nums">{value}</span>
        <span className={good ? "text-[13px] text-jade-ink" : "text-[13px] text-muted"}>{note}</span>
      </div>
      {children && <div className="w-24 shrink-0">{children}</div>}
    </Card>
  );
}

function Alert({ tone, title, body, href }: { tone: "alert" | "gold" | "jade"; title: string; body: string; href?: string }) {
  const bg = { alert: "bg-alert-soft", gold: "bg-gold-soft", jade: "bg-jade-soft" }[tone];
  const dot = { alert: "bg-alert", gold: "bg-gold-ink", jade: "bg-jade-ink" }[tone];
  const inner = (
    <>
      <span className={`size-2 shrink-0 rounded-full ${dot}`} aria-hidden="true" />
      <div className="flex-1">
        <div className="font-semibold">{title}</div>
        <div className="text-[13px] text-muted">{body}</div>
      </div>
    </>
  );
  const cls = `flex items-center gap-3 rounded-[10px] p-3 ${bg}`;
  return href ? <Link href={href} className={`${cls} hover:brightness-95`}>{inner}</Link> : <div className={cls}>{inner}</div>;
}

export function OverviewView({ data }: { data: Overview }) {
  const change = data.prevRevenue ? Math.round(((data.revenue - data.prevRevenue) / data.prevRevenue) * 100) : null;

  return (
    <>
      <section aria-label="Key numbers" className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
        <Stat
          label="Revenue, last 30 days"
          value={usd(data.revenue)}
          note={change === null ? `${data.paidCount} payments` : `${change >= 0 ? "+" : ""}${change}% vs prior 30 days`}
          good={change !== null && change >= 0}
        >
          <RevenueSparkline days={data.days} />
        </Stat>
        <Stat label="Live invitations" value={String(data.liveBasic + data.livePremium)} note={`Basic ${data.liveBasic} · Premium ${data.livePremium}`} />
        <Stat label="Drafts in progress" value={String(data.drafts)} note="Share of invitations paid">
          <div className="flex justify-end"><ConversionRing value={data.conversion} /></div>
        </Stat>
        <Stat label="Guest replies, last 30 days" value={data.rsvps.toLocaleString()} note={`${data.views.toLocaleString()} invitation opens`} />
      </section>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] gap-4">
        <Card className="flex flex-col gap-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold">Revenue by day</h2>
            <span className="flex gap-3 text-xs text-muted">
              <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-maroon" />Premium</span>
              <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-gold" />Basic</span>
            </span>
          </div>
          <div role="img" aria-label={`Daily revenue for the last 30 days, ${usd(data.revenue)} in total`}>
            <RevenueChart days={data.days} />
          </div>
        </Card>

        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-4 p-5">
            <h2 className="text-base font-semibold">Live invitations by plan</h2>
            <PlanDonut basic={data.liveBasic} premium={data.livePremium} />
          </Card>
        <Card className="flex flex-1 flex-col gap-3 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Needs attention</h2>
            <Link href="/payments?status=pending" className="text-[13px] font-semibold text-maroon hover:text-maroon-dark">Open queue</Link>
          </div>
          {data.stuckPayments > 0 && (
            <Alert tone="alert" href="/payments?status=pending" title={`${data.stuckPayments} KHQR payment${data.stuckPayments === 1 ? "" : "s"} pending over 15 min`} body="Bakong didn't confirm. Check, then mark paid or expired." />
          )}
          {data.draftsEventSoon > 0 && (
            <Alert tone="gold" href="/invitations?status=draft&soon=1" title={`${data.draftsEventSoon} unpaid draft${data.draftsEventSoon === 1 ? "" : "s"} with an event in the next 7 days`} body="These hosts may need help publishing." />
          )}
          {data.stuckPayments === 0 && data.draftsEventSoon === 0 && (
            <Alert tone="jade" title="Nothing waiting" body="No stuck payments and no urgent drafts." />
          )}
        </Card>
        </div>
      </div>

      <Card className="flex flex-col gap-3 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Latest payments</h2>
          <Link href="/payments" className="text-[13px] font-semibold text-maroon hover:text-maroon-dark">View all</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse">
            <thead>
              <tr className="text-left text-xs tracking-wide text-muted uppercase">
                <th className="px-2 py-2.5 font-semibold">Invitation</th>
                <th className="px-2 py-2.5 font-semibold">Host</th>
                <th className="px-2 py-2.5 font-semibold">Plan</th>
                <th className="px-2 py-2.5 font-semibold">Amount</th>
                <th className="px-2 py-2.5 font-semibold">Status</th>
                <th className="px-2 py-2.5 font-semibold">Time</th>
              </tr>
            </thead>
            <tbody>
              {data.latest.length === 0 && (
                <tr><td colSpan={6} className="px-2 py-6 text-center text-muted">No payments yet.</td></tr>
              )}
              {data.latest.map((p) => (
                <tr key={p.id} className="border-t border-line transition-colors hover:bg-sand-light">
                  <td className="px-2 py-3 font-semibold">
                    <Link href={`/payments?id=${p.id}`} className="hover:text-maroon">{p.invitation ? coupleName(p.invitation) : "Deleted invitation"}</Link>
                  </td>
                  <td className="px-2 py-3 text-muted">{maskEmail(p.email)}</td>
                  <td className="px-2 py-3 capitalize">{p.plan}</td>
                  <td className="px-2 py-3">{paidAmount(p)}</td>
                  <td className="px-2 py-3"><Badge tone={PAYMENT_STATUS[p.status].tone}>{PAYMENT_STATUS[p.status].label}</Badge></td>
                  <td className="px-2 py-3 text-muted">{dateTime(p.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
