import { Badge } from "@/components/ui";
import { cn } from "@/lib/format";
import { setTemplateActive } from "../server/actions";
import type { Catalog } from "../server/catalog";
import { HomeDesigns } from "./HomeDesigns";
import { PlanForm } from "./PlanForm";

/** Swatch colours per layout, matching the host app's template thumbnails closely enough to tell them apart. */
const SWATCH: Record<string, string> = {
  classic: "bg-rose-soft text-maroon",
  pavilion: "bg-rose-soft text-maroon",
  "royal-frame": "bg-maroon text-gold-light",
  "palm-scroll": "bg-jade-soft text-jade-ink",
  "gilded-card": "bg-gold-soft text-gold-ink",
  "photo-story": "bg-charcoal text-ivory",
  "modern-minimal": "bg-ivory text-charcoal",
};

function SectionTitle({ title, count, note }: { title: string; count?: number; note?: string }) {
  return (
    <div className="glass flex flex-wrap items-center gap-3 rounded-[18px] px-5 py-3 shadow-card">
      <h2 className="text-base font-semibold text-maroon-dark">{title}</h2>
      {count !== undefined && <span className="rounded-full bg-sand px-2 text-xs font-semibold leading-5 text-muted">{count}</span>}
      {note && <span className="text-[13px] text-muted">{note}</span>}
    </div>
  );
}

export function CatalogView({ data }: { data: Catalog }) {
  const visible = data.templates.filter((t) => t.active).length;
  return (
    <>
      <section className="flex flex-col gap-4">
        <SectionTitle title="Plans" />
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,340px),1fr))] gap-5">
          {data.plans.map((p) => <PlanForm key={p.tier} plan={p} />)}
        </div>
        <div role="note" className="flex gap-2.5 rounded-2xl bg-gold-soft px-4 py-3 text-[13px] text-gold-ink">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" className="mt-px shrink-0">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8h.01M11 12h1v4h1" />
          </svg>
          <p>
            New prices apply to new payments only; invitations already paid keep their plan. Saving a price updates the public site at once: the landing page, template picker, pay screen and terms.
          </p>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <SectionTitle title="Home page" note="Which designs visitors see on the public site, before they sign in" />
        {data.homeDesigns ? (
          <HomeDesigns designs={data.homeDesigns} />
        ) : (
          <p role="note" className="rounded-2xl bg-gold-soft px-4 py-3 text-[13px] text-gold-ink">
            To choose designs here, first apply the database migration <code>20261228100000_template_home_place.sql</code> from the host app.
          </p>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <SectionTitle title="Templates" count={data.templates.length} note={`${visible} of ${data.templates.length} visible to hosts`} />
        <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-5">
          {data.templates.map((t) => (
            <article
              key={t.id}
              className={cn(
                "group flex flex-col overflow-hidden glass-flat rounded-card shadow-card transition-shadow hover:shadow-lift",
                !t.active && "opacity-70",
              )}
            >
              <div className={cn("relative flex h-36 items-center justify-center p-3", SWATCH[t.layout] ?? SWATCH.classic, !t.active && "grayscale")}>
                <div className="flex size-full flex-col items-center justify-center gap-1 rounded-lg border border-current/25 text-center">
                  <span className="font-serif text-xl">{t.name_en}</span>
                  <span lang="km" className="font-khmer text-sm opacity-80">{t.name_km}</span>
                </div>
                <span className="absolute top-2 right-2">
                  <Badge tone={t.tier === "premium" ? "gold" : "sand"}>{t.tier}</Badge>
                </span>
              </div>

              <div className="flex flex-1 flex-col gap-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{t.name_en}</p>
                    <p className="text-[13px] text-muted capitalize">{t.event_type} · {t.layout.replace(/-/g, " ")}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-lg leading-none font-bold tabular-nums text-maroon-dark">{t.used}</p>
                    <p className="text-[11px] text-muted">uses</p>
                  </div>
                </div>

                <form action={setTemplateActive} className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-3">
                  <input type="hidden" name="id" value={t.id} />
                  <input type="hidden" name="active" value={t.active ? "0" : "1"} />
                  <span className={cn("flex items-center gap-1.5 text-[13px] font-medium", t.active ? "text-jade-ink" : "text-muted")}>
                    <span className={cn("size-1.5 rounded-full", t.active ? "bg-jade" : "bg-line-strong")} />
                    {t.active ? "Visible to hosts" : "Hidden from hosts"}
                  </span>
                  <button
                    type="submit"
                    role="switch"
                    aria-checked={t.active}
                    aria-label={`${t.active ? "Hide" : "Show"} ${t.name_en}`}
                    className={cn(
                      "relative h-6 w-11 cursor-pointer rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-maroon/30 focus-visible:outline-none",
                      t.active ? "bg-maroon" : "bg-line-strong",
                    )}
                  >
                    <span className={cn("absolute top-0.5 size-5 rounded-full bg-[white] shadow transition-all", t.active ? "left-5.5" : "left-0.5")} />
                  </button>
                </form>
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
