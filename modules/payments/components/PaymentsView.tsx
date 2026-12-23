import Link from "next/link";
import { Badge, Card, inputClass } from "@/components/ui";
import { cn, coupleName, dateTime, maskEmail, paidAmount, riel, usd } from "@/lib/format";
import { PAYMENT_STATUS, PROVIDER_LABEL } from "../lib/status";
import { getPaymentAudit, STATUS_FILTERS, type PaymentListItem, type StatusFilter } from "../server/payments";
import { PaymentActions } from "./PaymentActions";

function href(params: { status?: string; q?: string; id?: string }) {
  const sp = new URLSearchParams();
  if (params.status && params.status !== "all") sp.set("status", params.status);
  if (params.q) sp.set("q", params.q);
  if (params.id) sp.set("id", params.id);
  const s = sp.toString();
  return s ? `/payments?${s}` : "/payments";
}

export async function PaymentsView({
  rows,
  status,
  q,
  selectedId,
}: {
  rows: PaymentListItem[];
  status: StatusFilter;
  q: string;
  selectedId?: string;
}) {
  const selected = rows.find((r) => r.id === selectedId) ?? rows[0];
  const audit = selected ? await getPaymentAudit(selected.id) : [];

  return (
    <div className="flex flex-wrap items-start gap-5">
      <Card className="flex min-w-0 flex-[999_1_560px] flex-col overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
          <nav aria-label="Filter by status" className="flex flex-wrap gap-1 rounded-full bg-sand-light p-1">
          {STATUS_FILTERS.map((s) => (
            <Link
              key={s}
              href={href({ status: s, q })}
              aria-current={s === status ? "page" : undefined}
              className={cn(
                "flex h-8 items-center rounded-full px-3.5 text-[13px] font-semibold capitalize transition-colors",
                s === status ? "bg-maroon text-ivory shadow-sm" : "text-muted hover:bg-white hover:text-charcoal",
              )}
            >
              {s}
            </Link>
          ))}
          </nav>
          <form action="/payments" className="relative ml-auto flex items-center">
            {status !== "all" && <input type="hidden" name="status" value={status} />}
            <label className="sr-only" htmlFor="pay-q">Search payments</label>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="pointer-events-none absolute left-3.5 text-muted"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            <input id="pay-q" name="q" defaultValue={q} placeholder="Ref, slug or email" type="search" className={cn(inputClass, "h-9 w-64 rounded-full pr-4 pl-9")} />
          </form>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-line bg-ivory/60 text-left text-[11px] tracking-wider text-muted uppercase">
                <th className="py-3 pr-2 pl-5 font-semibold">Ref</th>
                <th className="px-2 py-3 font-semibold">Invitation</th>
                <th className="px-2 py-3 font-semibold">Plan</th>
                <th className="px-2 py-3 text-right font-semibold">Amount</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-2 py-3 font-semibold">Created</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-muted"><div className="font-semibold text-charcoal">No payments match</div><div className="mt-1 text-xs">Try another status or search.</div></td></tr>
              )}
              {rows.map((p) => (
                <tr key={p.id} className={cn("relative border-t border-line first:border-t-0 transition-colors", p.id === selected?.id ? "bg-sand-light shadow-[inset_3px_0_0_var(--color-maroon)]" : "hover:bg-ivory")}>
                  <td className="py-3.5 pr-2 pl-5">
                    <Link href={href({ status, q, id: p.id })} title={p.provider_ref} className="block max-w-[120px] truncate font-mono text-xs text-muted after:absolute after:inset-0 hover:text-maroon">{p.provider_ref}</Link>
                  </td>
                  <td className="px-2 py-3">
                    <div className="font-semibold">{p.invitation ? coupleName(p.invitation) : "Deleted invitation"}</div>
                    {p.email && <div className="text-xs text-muted">{maskEmail(p.email)}</div>}
                  </td>
                  <td className="px-2 py-3">
                    <span className="flex items-center gap-1.5">
                      <span className={cn("size-2 rounded-full", p.plan === "premium" ? "bg-maroon" : "bg-gold")} aria-hidden="true" />
                      <span className="capitalize">{p.plan}</span>
                      {p.kind === "upgrade" && <span className="rounded bg-gold-soft px-1.5 py-0.5 text-[11px] font-semibold text-gold-ink">Upgrade</span>}
                    </span>
                  </td>
                  <td className="px-2 py-3 text-right font-semibold tabular-nums">{paidAmount(p)}</td>
                  <td className="px-4 py-3"><Badge tone={PAYMENT_STATUS[p.status].tone}>{PAYMENT_STATUS[p.status].label}</Badge></td>
                  <td className="px-2 py-3 whitespace-nowrap text-muted">{dateTime(p.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {selected && (
        <aside aria-label="Payment detail" className="sticky top-20 flex max-w-[400px] flex-[1_1_320px] flex-col gap-5 rounded-card bg-white p-5 shadow-lift ring-1 ring-line">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Payment detail</h2>
            <Badge tone={PAYMENT_STATUS[selected.status].tone}>{PAYMENT_STATUS[selected.status].label}</Badge>
          </div>
          <div className="rounded-xl bg-linear-to-br from-maroon to-maroon-dark px-5 py-4 text-ivory shadow-sm">
            <div className="text-[11px] font-semibold tracking-wider text-gold-soft/80 uppercase">Amount</div>
            <div className="text-[34px] leading-tight font-bold tabular-nums">{paidAmount(selected)}</div>
            <div className="text-[13px] text-gold-soft/80">{riel(selected.amount_khr)} · {PROVIDER_LABEL[selected.provider]}</div>
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-4 text-[13px] [&_dt]:text-[11px] [&_dt]:font-semibold [&_dt]:tracking-wider [&_dt]:uppercase">
            <div className="col-span-2"><dt className="text-muted">Reference</dt><dd className="mt-1 rounded-lg bg-sand-light px-2.5 py-1.5 font-mono text-xs break-all select-all">{selected.provider_ref}</dd></div>
            <div>
              <dt className="text-muted">Invitation</dt>
              <dd className="mt-1 font-semibold">
                {selected.invitation ? (
                  <Link href={`/invitations?q=${selected.invitation.slug}`} className="text-maroon hover:text-maroon-dark">/i/{selected.invitation.slug}</Link>
                ) : "—"}
              </dd>
            </div>
            <div><dt className="text-muted">Host</dt><dd className="mt-1">{maskEmail(selected.email)}</dd></div>
            <div><dt className="text-muted">Plan</dt><dd className="mt-1 capitalize">{selected.plan} · {selected.kind}</dd></div>
            <div><dt className="text-muted">Price</dt><dd className="mt-1">{usd(selected.amount_usd_cents)} / {riel(selected.amount_khr)}</dd></div>
            <div><dt className="text-muted">Created</dt><dd className="mt-1">{dateTime(selected.created_at)}</dd></div>
            <div><dt className="text-muted">{selected.paid_at ? "Paid" : "QR expires"}</dt><dd className="mt-1">{dateTime(selected.paid_at ?? selected.expires_at)}</dd></div>
          </dl>

          {audit.length > 0 && (
            <div className="flex flex-col gap-2 border-t border-line pt-3 text-[13px]">
              <div className="font-semibold">Admin history</div>
              {audit.map((a) => (
                <div key={a.id}>
                  <span className="text-muted">{dateTime(a.created_at)} · {a.admin_email}</span>
                  <div>{a.action.replaceAll("_", " ")}: {a.reason}</div>
                </div>
              ))}
            </div>
          )}

          <div className="border-t border-line pt-3">
            <PaymentActions key={`${selected.id}-${selected.status}`} id={selected.id} status={selected.status} />
          </div>
        </aside>
      )}
    </div>
  );
}
