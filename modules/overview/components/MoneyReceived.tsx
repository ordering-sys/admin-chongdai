"use client";

import { useState } from "react";
import { Card } from "@/components/ui";
import { cn, riel, usd } from "@/lib/format";
import type { Overview } from "../server/overview";
import { RevenueChart } from "./OverviewCharts";

const RANGES = [7, 30] as const;
/** Height of the tallest bar in the 7-day chart, in pixels. */
const BAR_HEIGHT = 170;

/** Whole dollars when there are no cents: "$25", "$12.50". */
const short = (cents: number) => usd(cents).replace(/\.00$/, "");
const weekday = (key: string) => new Date(`${key}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" });

/** What came in over the last 7 or 30 days (the last day is today, Cambodia time), split by plan. */
export function MoneyReceived({ days: all, prevRevenue }: { days: Overview["days"]; prevRevenue: number }) {
  const [range, setRange] = useState<(typeof RANGES)[number]>(7);
  const days = all.slice(-range);
  const sum = (pick: (d: (typeof days)[number]) => number) => days.reduce((total, d) => total + pick(d), 0);
  const total = sum((d) => d.basic + d.premium);
  const change = range === 30 && prevRevenue ? Math.round(((total - prevRevenue) / prevRevenue) * 100) : null;

  return (
    <Card className="flex min-w-0 flex-[1.65_1_420px] flex-col gap-5 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Money received</h2>
        <div role="group" aria-label="Period" className="flex gap-1 rounded-[14px] bg-sand-light p-1">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={r === range}
              onClick={() => setRange(r)}
              className={cn("min-h-9 cursor-pointer rounded-[10px] px-3.5 font-semibold transition-colors", r === range ? "bg-maroon text-ivory" : "hover:bg-white")}
            >
              {r} days
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 tabular-nums">
        <div>
          <p className="text-[46px] leading-[1.15] font-bold tracking-[-0.02em] sm:text-[52px]">{short(total)}</p>
          <p className="text-muted">
            {riel(sum((d) => d.khr))} at plan prices
            {change !== null && ` · ${change >= 0 ? "+" : ""}${change}% on the 30 days before`}
          </p>
        </div>
        <dl className="flex gap-7">
          <Plan name="Premium" count={sum((d) => d.premiumCount)} swatch="bg-maroon" />
          <Plan name="Basic" count={sum((d) => d.basicCount)} swatch="bg-gold" />
        </dl>
      </div>
      <div role="img" className="mt-auto" aria-label={range === 7 ? `Money received per day. ${days.map((d) => `${weekday(d.key)} ${short(d.basic + d.premium)}`).join(", ")}` : `Daily money received over 30 days, ${short(total)} in total`}>
        {range === 7 ? <WeekBars days={days} /> : <RevenueChart days={days} />}
      </div>
    </Card>
  );
}

function Plan({ name, count, swatch }: { name: string; count: number; swatch: string }) {
  return (
    <div>
      <dt className="flex items-center gap-2 text-sm text-muted">
        <span aria-hidden="true" className={cn("size-3 rounded", swatch)} />
        {name}
      </dt>
      <dd className="text-2xl font-bold">{count}</dd>
    </div>
  );
}

function WeekBars({ days }: { days: Overview["days"] }) {
  const max = Math.max(...days.map((d) => d.basic + d.premium), 1);
  const height = (cents: number) => ({ height: (cents / max) * BAR_HEIGHT });
  return (
    <div className="grid h-[236px] grid-cols-7 items-end gap-2 sm:gap-3">
      {days.map((d, i) => {
        const total = d.basic + d.premium;
        return (
          <div key={d.key} className="flex min-w-0 flex-col items-center gap-[3px]">
            <span className="text-sm font-semibold tabular-nums">{short(total)}</span>
            {d.premium > 0 && <span className="w-full max-w-[54px] rounded-t-[9px] rounded-b-[3px] bg-maroon" style={height(d.premium)} />}
            {d.basic > 0 && <span className="w-full max-w-[54px] rounded-t-[3px] rounded-b-[9px] bg-gold" style={height(d.basic)} />}
            {total === 0 && <span className="h-1 w-full max-w-[54px] rounded-full bg-line-strong" />}
            <span className="mt-1 text-sm text-muted">{i === days.length - 1 ? "Today" : weekday(d.key)}</span>
          </div>
        );
      })}
    </div>
  );
}
