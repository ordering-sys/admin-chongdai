"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { usd } from "@/lib/format";

const MAROON = "#7a1f2b";
const GOLD = "#c9a24b";
const LINE = "#eadfcb";
const MUTED = "#5c5c5c";

type Day = { key: string; basic: number; premium: number };

const shortDate = (key: string) =>
  new Date(`${key}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  const total = payload.reduce((s, p) => s + p.value, 0);
  return (
    <div className="rounded-lg bg-white px-3 py-2 text-xs shadow-lift">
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
    <div className="h-[240px] w-full">
      <ResponsiveContainer>
        <BarChart data={days} margin={{ top: 8, right: 4, left: -12, bottom: 0 }} barCategoryGap="22%">
          <CartesianGrid vertical={false} stroke={LINE} strokeDasharray="3 3" />
          <XAxis dataKey="key" tickFormatter={shortDate} tick={{ fill: MUTED, fontSize: 11 }} tickLine={false} axisLine={{ stroke: LINE }} interval="preserveStartEnd" minTickGap={24} />
          <YAxis tickFormatter={(v: number) => `$${v}`} tick={{ fill: MUTED, fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} width={48} />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(122,31,43,0.06)" }} />
          <Bar dataKey="basic" name="basic" stackId="r" fill={GOLD} maxBarSize={18} />
          <Bar dataKey="premium" name="premium" stackId="r" fill={MAROON} radius={[4, 4, 0, 0]} maxBarSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function RevenueSparkline({ days }: { days: Day[] }) {
  const data = days.reduce<{ key: string; v: number }[]>(
    (acc, d) => [...acc, { key: d.key, v: (acc.at(-1)?.v ?? 0) + d.basic + d.premium }],
    [],
  );
  return (
    <div className="h-10 w-full">
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="spark" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={MAROON} stopOpacity={0.25} />
              <stop offset="100%" stopColor={MAROON} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area type="monotone" dataKey="v" stroke={MAROON} strokeWidth={1.75} fill="url(#spark)" isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PlanDonut({ basic, premium }: { basic: number; premium: number }) {
  const total = basic + premium;
  const data = total
    ? [{ name: "Premium", value: premium, color: MAROON }, { name: "Basic", value: basic, color: GOLD }]
    : [{ name: "None", value: 1, color: LINE }];
  return (
    <div className="flex items-center gap-5">
      <div className="relative size-[132px] shrink-0">
        <ResponsiveContainer>
          <PieChart>
            <Pie data={data} dataKey="value" innerRadius={44} outerRadius={64} paddingAngle={total && basic && premium ? 3 : 0} stroke="none" startAngle={90} endAngle={-270}>
              {data.map((d) => <Cell key={d.name} fill={d.color} />)}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold leading-none">{total}</span>
          <span className="text-[11px] text-muted">live</span>
        </div>
      </div>
      <ul className="flex flex-1 flex-col gap-2 text-[13px]">
        {[{ n: "Premium", v: premium, c: MAROON }, { n: "Basic", v: basic, c: GOLD }].map((r) => (
          <li key={r.n} className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2"><span className="size-2.5 rounded-sm" style={{ background: r.c }} />{r.n}</span>
            <span className="tabular-nums font-semibold">{r.v}<span className="ml-1 font-normal text-muted">{total ? `${Math.round((r.v / total) * 100)}%` : "–"}</span></span>
          </li>
        ))}
      </ul>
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
