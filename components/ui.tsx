import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/format";

export const inputClass =
  "h-11 rounded-[14px] border border-line-strong bg-white px-3 font-[inherit] text-charcoal";

type Variant = "primary" | "secondary" | "danger";

const variants: Record<Variant, string> = {
  primary: "bg-maroon text-ivory hover:bg-maroon-dark",
  secondary: "border border-line-strong bg-white text-charcoal hover:bg-sand-light",
  danger: "border border-line-strong bg-white text-alert hover:bg-alert-soft",
};

export function Button({
  variant = "primary",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...props}
      className={cn(
        "inline-flex h-11 cursor-pointer items-center justify-center rounded-[14px] px-4 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60",
        variants[variant],
        className,
      )}
    />
  );
}

/** A frosted panel. `flat` is for lists of many cards, where a blur on each would slow scrolling. */
export function Card({ className, flat, children }: { className?: string; flat?: boolean; children: ReactNode }) {
  return <section className={cn("rounded-card shadow-card", flat ? "glass-flat" : "glass", className)}>{children}</section>;
}

export type Tone = "jade" | "gold" | "sand" | "rose" | "alert";

const tones: Record<Tone, string> = {
  jade: "bg-jade-soft text-jade-ink",
  gold: "bg-gold-soft text-gold-ink",
  sand: "bg-sand text-muted",
  rose: "bg-rose-soft text-maroon",
  alert: "bg-alert-soft text-alert",
};

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className={cn("inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap", tones[tone])}>
      {children}
    </span>
  );
}

/** A filter link in a row of them; `on` is the chosen one. */
export function Chip({ to, on, children }: { to: string; on: boolean; children: ReactNode }) {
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

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <header className="glass flex flex-wrap items-center gap-3 rounded-card px-6 py-4 shadow-card">
      <div className="min-w-[220px] flex-1">
        <h1 className="text-[26px] font-bold text-maroon-dark">{title}</h1>
        {subtitle && <p className="text-muted">{subtitle}</p>}
      </div>
      {children}
    </header>
  );
}

export function Spinner({ className, label = "Loading" }: { className?: string; label?: string }) {
  return (
    <span role="status" className={cn("inline-block size-8 animate-spin rounded-full border-[3px] border-line border-t-gold", className)}>
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function Loading({ className, label = "Loading…" }: { className?: string; label?: string }) {
  return (
    <div className={cn("glass flex min-h-[320px] flex-col items-center justify-center gap-3 rounded-card text-[13px] text-muted shadow-card", className)}>
      <Spinner label={label} />
      <span aria-hidden="true">{label}</span>
    </div>
  );
}
