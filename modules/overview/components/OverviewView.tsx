import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Badge, Button, Card, inputClass } from "@/components/ui";
import { coupleName, dateTime, maskEmail, paidAmount } from "@/lib/format";
import { PAYMENT_STATUS } from "@/modules/payments/lib/status";
import type { Overview } from "../server/overview";
import { MoneyReceived } from "./MoneyReceived";
import { NeedsChecking } from "./NeedsChecking";
import { ConversionRing } from "./OverviewCharts";

const names = (p: Overview["latest"][number]) => (p.invitation ? coupleName(p.invitation) : "Deleted invitation");

export function OverviewView({ data }: { data: Overview }) {
  return (
    <>
      <div className="flex flex-wrap gap-6">
        <MoneyReceived days={data.days} prevRevenue={data.prevRevenue} />
        <NeedsChecking
          items={data.queue.map((p) => ({ id: p.id, names: names(p), plan: p.plan, amount: paidAmount(p), reference: p.provider_ref, since: dateTime(p.created_at) }))}
          total={data.stuckPayments}
          draftsEventSoon={data.draftsEventSoon}
        />
      </div>

      <Card className="px-6 py-4">
        <dl className="grid grid-cols-2 gap-x-8 gap-y-4 lg:grid-cols-4">
          <Fact label="Live invitations" value={data.liveBasic + data.livePremium} note={`${data.livePremium} Premium, ${data.liveBasic} Basic`} />
          <Fact label="Drafts" value={data.drafts} note="Not paid yet" />
          <Fact label="Guest replies" value={data.rsvps} note={`30 days, ${data.views.toLocaleString("en-US")} opens`} />
          <div className="flex items-center gap-3">
            <ConversionRing value={data.conversion} />
            <div>
              <dt className="font-semibold">Paid share</dt>
              <dd className="text-sm text-muted">of live invitations and drafts</dd>
            </div>
          </div>
        </dl>
      </Card>

      <div className="flex flex-wrap items-start gap-6">
        <LatestPayments rows={data.latest} />
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-6">
          <TopDesigns designs={data.topDesigns} />
          <Activity rows={data.audit} />
        </div>
      </div>
    </>
  );
}

function Fact({ label, value, note }: { label: string; value: number; note: string }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd>
        <span className="block text-2xl leading-tight font-bold tabular-nums">{value.toLocaleString("en-US")}</span>
        <span className="text-sm text-muted">{note}</span>
      </dd>
    </div>
  );
}

function Heading({ title, href, link, children }: { title: string; href: string; link: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-4">
      <div>
        <h2 className="text-lg font-bold">{title}</h2>
        {children}
      </div>
      <Link href={href} className="-my-1.5 flex min-h-11 items-center font-semibold text-maroon underline decoration-gold underline-offset-4">{link}</Link>
    </div>
  );
}

function LatestPayments({ rows }: { rows: Overview["latest"] }) {
  const th = "border-b border-line py-2 pr-3 text-sm font-semibold text-muted";
  const td = "border-t border-line py-2.5 pr-3";
  return (
    <Card className="flex min-w-0 flex-[1.65_1_420px] flex-col gap-4 p-6">
      <Heading title="Latest payments" href="/payments" link="View all" />
      <form action="/payments" className="flex gap-2">
        <label className="sr-only" htmlFor="overview-q">Search payments</label>
        <input id="overview-q" name="q" type="search" placeholder="Reference, link name or email" className={`${inputClass} min-w-0 flex-1`} />
        <Button type="submit" variant="secondary">Search</Button>
      </form>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] border-separate border-spacing-0 text-left tabular-nums">
          <thead>
            <tr>
              <th scope="col" className={th}>Invitation</th>
              <th scope="col" className={th}>Plan</th>
              <th scope="col" className={th}>Amount</th>
              <th scope="col" className={th}>Status</th>
              <th scope="col" className={`${th} pr-0 text-right`}>Started</th>
            </tr>
          </thead>
          <tbody className="[&>tr:first-child>*]:border-t-0">
            {rows.length === 0 && (
              <tr><td colSpan={5} className="py-8 text-center text-muted">No payments yet.</td></tr>
            )}
            {rows.map((p) => (
              <tr key={p.id} className="transition-colors hover:bg-white">
                <th scope="row" className={`${td} font-semibold`}>
                  <Link href={`/payments?id=${p.id}`} className="block max-w-[260px]">
                    <span className="block truncate hover:underline">{names(p)}</span>
                    <span className="block truncate text-sm font-normal text-muted">{maskEmail(p.email)}</span>
                  </Link>
                </th>
                <td className={`${td} capitalize`}>{p.plan}</td>
                <td className={`${td} font-semibold whitespace-nowrap`}>{paidAmount(p)}</td>
                <td className={td}><Badge tone={PAYMENT_STATUS[p.status].tone}>{PAYMENT_STATUS[p.status].label}</Badge></td>
                <td className={`${td} pr-0 text-right whitespace-nowrap text-muted`}>{dateTime(p.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function TopDesigns({ designs }: { designs: Overview["topDesigns"] }) {
  return (
    <Card className="flex flex-col gap-4 p-6">
      <Heading title="Most chosen designs" href="/templates" link="All designs">
        <p className="text-muted">Published in the last 7 days</p>
      </Heading>
      {designs.length === 0 ? (
        <p className="text-muted">No invitations published this week.</p>
      ) : (
        <ul className="grid grid-cols-4 gap-3">
          {designs.map((d) => (
            <li key={d.id} className="min-w-0 text-sm leading-snug">
              {/* Copied from the host app's public/templates/openings. A design without a picture shows the plain tile. */}
              <div className="relative aspect-[13/24] overflow-hidden rounded-xl bg-jade-soft">
                <Image src={`/openings/${d.id}.webp`} alt="" fill unoptimized sizes="100px" className="object-cover" />
              </div>
              <p className="mt-2 text-xl font-bold tabular-nums">{d.count}</p>
              <p className="break-words">{d.name}</p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function Activity({ rows }: { rows: Overview["audit"] }) {
  return (
    <Card className="flex flex-col gap-3 p-6">
      <Heading title="Activity log" href="/audit" link="View all">
        <p className="text-muted">Admin changes and their reasons</p>
      </Heading>
      {rows.length === 0 ? (
        <p className="text-muted">No admin changes yet.</p>
      ) : (
        <ol className="divide-y divide-line">
          {rows.map((a) => (
            <li key={a.id} className="py-2.5 first:pt-0 last:pb-0">
              <p className="font-semibold first-letter:uppercase">{a.action.replaceAll("_", " ")}</p>
              {a.reason && <p className="break-words">“{a.reason}”</p>}
              <p className="truncate text-sm text-muted">{a.admin_email} · {dateTime(a.created_at)}</p>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
