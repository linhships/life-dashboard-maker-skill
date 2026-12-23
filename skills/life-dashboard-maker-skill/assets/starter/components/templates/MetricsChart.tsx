"use client";

import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fromIso } from "@/lib/dates";
import { formatNumberFor } from "@/lib/numbers";
import { CHART_COLORS } from "@/lib/theme";

export function MetricsChart({ rows, groups, locale, currency }: { rows: Record<string, number | string>[]; groups: string[]; locale: string; currency: string | null }) {
  const day = (iso: unknown, options: Intl.DateTimeFormatOptions) => fromIso(String(iso)).toLocaleDateString(locale, options);
  const axis = { fontSize: 12, fill: "var(--color-slate-500)" };
  return (
    <div className="h-72 sm:h-80">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 300 }}>
        <AreaChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--color-slate-200)" />
          <XAxis dataKey="date" tick={axis} tickLine={false} axisLine={false} minTickGap={32} tickFormatter={(d) => day(d, { month: "short", year: "2-digit" })} />
          <YAxis tick={axis} tickLine={false} axisLine={false} width={52} tickFormatter={(v) => formatNumberFor(locale, currency, Number(v), true)} />
          <Tooltip
            formatter={(v) => formatNumberFor(locale, currency, Number(v))}
            labelFormatter={(d) => day(d, { day: "numeric", month: "long", year: "numeric" })}
            contentStyle={{ background: "var(--color-white)", border: "1px solid var(--color-slate-200)", borderRadius: "var(--radius-md)", fontSize: 13 }}
          />
          <Legend wrapperStyle={{ fontSize: 13 }} />
          {groups.map((group, i) => {
            const color = CHART_COLORS[i % CHART_COLORS.length];
            return <Area key={group} dataKey={group} stackId="all" type="linear" stroke={color} fill={color} fillOpacity={0.55} isAnimationActive={false} />;
          })}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
