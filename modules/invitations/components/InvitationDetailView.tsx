import Link from "next/link";
import type { ReactNode } from "react";
import { Badge, Card, type Tone } from "@/components/ui";
import { cn, coupleName, dateTime, maskEmail, paidAmount, shortDate } from "@/lib/format";
import { PAYMENT_STATUS } from "@/modules/payments/lib/status";
import type { Lifecycle } from "../lib/lifecycle";
import type { InvitationDetail } from "../server/detail";
import { LiveToggle } from "./LiveToggle";

const STATE: Record<Lifecycle["kind"], { label: string; tone: Tone }> = {
  draft: { label: "Draft", tone: "sand" },
  offline: { label: "Offline", tone: "alert" },
  online: { label: "Live", tone: "jade" },
  ended: { label: "Ended", tone: "gold" },
  purged: { label: "Purged", tone: "sand" },
};

function Stat({ label, value, note, alert }: { label: string; value: string; note: string; alert?: boolean }) {
  return (
    <Card className="flex flex-col gap-1 p-4">
      <span className="text-[11px] font-semibold tracking-wider text-muted uppercase">{label}</span>
      <span className="text-2xl font-bold text-charcoal tabular-nums">{value}</span>
      <span className={cn("text-[13px]", alert ? "font-semibold text-alert" : "text-muted")}>{note}</span>
    </Card>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="flex flex-col gap-4 p-5">
      <h2 className="text-base font-semibold text-maroon-dark">{title}</h2>
      {children}
    </Card>
  );
}

function Fact({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <dt className="text-[11px] font-semibold tracking-wider text-muted uppercase">{label}</dt>
      <dd className="mt-1 break-words">{children}</dd>
    </div>
  );
}

function OnlinePeriod({ life }: { life: Lifecycle }) {
  switch (life.kind) {
    case "online":
      return <p>Online until <strong>{shortDate(life.until)}</strong>. Its content is deleted on {shortDate(life.purgeOn)}.</p>;
    case "ended":
      return <p>Ended on <strong>{shortDate(life.until)}</strong>. Guests see an “ended” page. Its content is deleted on {shortDate(life.purgeOn)}.</p>;
    case "purged":
      return <p>Content deleted on {shortDate(life.at)}. Only the names, date and link are kept.</p>;
    case "offline":
      return (
        <p role="note" className="rounded-xl bg-alert-soft px-4 py-3 text-alert">
          This was paid for, but it is offline, so guests can&apos;t open it. Its content is deleted on{" "}
          <strong>{shortDate(life.purgeOn)}</strong>, the same as if it were live.
        </p>
      );
    case "draft":
      return <p>Not published. If the host doesn&apos;t edit it, the draft is deleted after <strong>{shortDate(life.deleteOn)}</strong>.</p>;
  }
}

export function InvitationDetailView({ d, guestBaseUrl }: { d: InvitationDetail; guestBaseUrl: string }) {
  const purged = d.life.kind === "purged";
  const repliesFull = d.replyLimit !== null && d.replies >= d.replyLimit;
  const canToggle = !purged && (d.status === "live" || Boolean(d.paidTier && d.publishedAt));

  return (
    <>
      <Link href="/invitations" className="glass flex min-h-11 w-fit items-center gap-1.5 rounded-[18px] px-4 text-sm font-medium text-muted shadow-card transition-colors hover:text-maroon">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m15 18-6-6 6-6" />
        </svg>
        All invitations
      </Link>

      <Card className="flex flex-wrap items-center gap-4 p-6">
        <div className="min-w-0 flex-[1_1_280px]">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-[26px] font-bold break-words text-maroon-dark">{coupleName(d.names)}</h1>
            <Badge tone={STATE[d.life.kind].tone}>{STATE[d.life.kind].label}</Badge>
          </div>
          <p className="mt-0.5 font-mono text-[13px] break-all text-muted">/i/{d.slug}</p>
        </div>
        {d.status === "live" && guestBaseUrl && (
          <a href={`${guestBaseUrl}/i/${d.slug}`} target="_blank" rel="noreferrer" className="flex h-11 items-center rounded-[14px] border border-line-strong bg-white px-4 font-semibold text-maroon transition-colors hover:bg-sand-light">
            Open guest page
          </a>
        )}
      </Card>

      {!purged && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat
            label="Guest replies"
            value={d.replyLimit === null ? d.replies.toLocaleString() : `${d.replies.toLocaleString()} / ${d.replyLimit.toLocaleString()}`}
            note={repliesFull ? "Full. New replies are refused." : d.replyLimit === null ? (d.paidTier ? "No limit on Premium" : "Not published yet") : `${(d.replyLimit - d.replies).toLocaleString()} left on Basic`}
            alert={repliesFull}
          />
          <Stat label="Coming" value={d.coming.toLocaleString()} note={`${(d.replies - d.coming).toLocaleString()} not coming`} />
          <Stat label="Opens" value={d.opens.toLocaleString()} note={d.lastOpenedAt ? `Last ${dateTime(d.lastOpenedAt)}` : "Never opened"} />
          <Stat label="Personal links" value={d.personalLinks.toLocaleString()} note="Guests invited by name" />
        </div>
      )}

      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_480px] flex-col gap-5">
          {d.life.kind === "draft" && (
            <Section title="Before it can be published">
              {d.missing.length === 0 ? (
                <p>Everything is filled in. The host only needs to pay.</p>
              ) : (
                <>
                  <p>The host still needs to add:</p>
                  <ul className="list-disc space-y-1.5 pl-5">
                    {d.missing.map((m) => <li key={m}>{m}</li>)}
                  </ul>
                </>
              )}
            </Section>
          )}

          <Section title="Invitation">
            <dl className="grid gap-4 sm:grid-cols-2">
              <Fact label="Event"><span className="capitalize">{d.template?.event_type ?? "—"}</span></Fact>
              <Fact label="Date and time">{d.eventDate ? shortDate(d.eventDate) : "No date yet"}{d.startTime && `, ${d.startTime}`}</Fact>
              <Fact label="Design">{d.template?.name_en ?? "—"}</Fact>
              <Fact label="Plan">
                <span className="capitalize">{d.paidTier ?? d.template?.tier ?? "—"}</span>{!d.paidTier && ", not paid"}
              </Fact>
              {!purged && (
                <>
                  <Fact label="Venue" wide>{d.venue ?? "—"}{d.address && <span className="block text-muted">{d.address}</span>}</Fact>
                  <Fact label="Photos">{d.photoCount}{d.maxPhotos !== null && ` of ${d.maxPhotos}`}</Fact>
                  <Fact label="Song">{d.song ?? "None"}</Fact>
                  <Fact label="Gift KHQR">{d.hasGiftQr ? "Added" : "Not added, so guests see no gift button"}</Fact>
                </>
              )}
              <Fact label="Host">
                <Link href={`/hosts/${d.host.id}`} className="font-semibold text-maroon underline decoration-gold underline-offset-4 hover:text-maroon-dark">
                  {d.host.name || maskEmail(d.host.email)}
                </Link>
              </Fact>
              <Fact label="Created">{shortDate(d.createdAt)}</Fact>
              <Fact label="Last changed">{dateTime(d.updatedAt)}</Fact>
              <Fact label="First published">{d.publishedAt ? dateTime(d.publishedAt) : "Never"}</Fact>
            </dl>
          </Section>
        </div>

        <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-5">
          <Section title="Online period">
            <OnlinePeriod life={d.life} />
            {canToggle && (
              <div className="flex flex-wrap gap-2">
                <LiveToggle id={d.id} live={d.status === "live"} canRepublish />
              </div>
            )}
          </Section>

          <Section title="Payments">
            {d.payments.length === 0 ? (
              <p className="text-muted">No payments. Unfinished ones are deleted after 30 days.</p>
            ) : (
              <ul className="-mx-2 divide-y divide-line">
                {d.payments.map((p) => (
                  <li key={p.id}>
                    <Link href={`/payments?id=${p.id}&q=${p.provider_ref}`} className="flex min-h-11 items-center gap-3 rounded-lg px-2 py-3 text-[13px] transition-colors hover:bg-ivory">
                      <span className="min-w-0 flex-1">
                        <span className="capitalize">{p.plan}</span>
                        {p.kind === "upgrade" && " upgrade"}
                        <span className="block text-muted">{dateTime(p.created_at)}</span>
                      </span>
                      <span className="font-semibold tabular-nums">{paidAmount(p)}</span>
                      <Badge tone={PAYMENT_STATUS[p.status].tone}>{PAYMENT_STATUS[p.status].label}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Admin history">
            {d.audit.length === 0 ? (
              <p className="text-muted">No admin changes.</p>
            ) : (
              <ul className="flex flex-col gap-3 text-[13px]">
                {d.audit.map((a) => (
                  <li key={a.id}>
                    <p className="font-semibold first-letter:uppercase">{a.action.replaceAll("_", " ")}</p>
                    {a.reason && <p className="break-words">{a.reason}</p>}
                    <p className="break-all text-muted">{dateTime(a.created_at)} · {a.admin_email}</p>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      </div>
    </>
  );
}
