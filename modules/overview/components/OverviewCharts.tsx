"use client";

import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { usd } from "@/lib/format";

// CSS variables, so the charts follow dark mode.
const MAROON = "var(--color-maroon)";
const GOLD = "var(--color-gold)";
const LINE = "var(--color-line)";
const MUTED = "var(--color-muted)";

type Day = { key: string; basic: number; premium: number };

const shortDate = (key: string) =>
  new Date(`${key}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  const total = payload.reduce((s, p) => s + p.value, 0);
  return (
    <div className="rounded-xl bg-solid px-3 py-2 text-xs shadow-lift">
      <div className="mb-1 font-semibold">{label ? shortDate(label) : ""}</div>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 capitalize text-muted">
            <span className="size-2 rounded-sm" style={{ background: p.color }} />
            {p.name}
          </span>
          <span className="tabular-nums">{usd(p.value)}</span>
        </div>
      ))}
      <div className="mt-1 flex justify-between gap-4 border-t border-line pt-1 font-semibold">
        <span>Total</span>
        <span className="tabular-nums">{usd(total)}</span>
      </div>
    </div>
  );
}

export function RevenueChart({ days }: { days: Day[] }) {
  return (
    <div className="h-[236px] w-full">
      <ResponsiveContainer>
        <BarChart data={days} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barCategoryGap="22%">
          <CartesianGrid vertical={false} stroke={LINE} strokeDasharray="3 3" />
          <XAxis dataKey="key" tickFormatter={shortDate} tick={{ fill: MUTED, fontSize: 13 }} tickLine={false} axisLine={{ stroke: LINE }} interval="preserveStartEnd" minTickGap={24} />
          <YAxis tickFormatter={(v: number) => `$${v / 100}`} tick={{ fill: MUTED, fontSize: 13 }} tickLine={false} axisLine={false} allowDecimals={false} width={48} />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--color-sand-light)" }} />
          <Bar dataKey="basic" name="basic" stackId="r" fill={GOLD} maxBarSize={18} />
          <Bar dataKey="premium" name="premium" stackId="r" fill={MAROON} radius={[4, 4, 0, 0]} maxBarSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ConversionRing({ value }: { value: number }) {
  const pct = Math.round(value * 100);
  return (
    <div className="relative size-14 shrink-0">
      <ResponsiveContainer>
        <PieChart>
          <Pie data={[{ v: pct }, { v: 100 - pct }]} dataKey="v" innerRadius={20} outerRadius={27} stroke="none" startAngle={90} endAngle={-270} isAnimationActive={false}>
            <Cell fill={MAROON} />
            <Cell fill={LINE} />
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <span className="absolute inset-0 flex items-center justify-center text-[11px] font-semibold">{pct}%</span>
    </div>
  );
}
