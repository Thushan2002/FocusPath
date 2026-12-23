"use client";

import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { formatMinutes } from "@focuspath/shared";

const DAY = ["S", "M", "T", "W", "T", "F", "S"];

export function WeekChart({ week }: { week: { date: string; minutes: number; isToday: boolean }[] }) {
  const data = week.map((d, i) => ({ ...d, label: DAY[i], value: Math.max(d.minutes, 3) }));
  const summary = week.map((d) => `${new Date(`${d.date}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" })} ${d.minutes}`).join(", ");
  return (
    <div className="h-[130px]" role="img" aria-label={`Study minutes per day: ${summary}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }} barCategoryGap="22%">
          <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "var(--color-muted)" }} interval={0} />
          <Tooltip
            cursor={{ fill: "var(--color-bg)" }}
            formatter={(_v, _n, item) => [formatMinutes((item.payload as { minutes: number }).minutes), "Studied"]}
            labelFormatter={(_l, p) => (p[0]?.payload as { date?: string } | undefined)?.date ?? ""}
            contentStyle={{
              borderRadius: 10,
              border: "1px solid var(--color-line)",
              background: "var(--color-surface)",
              color: "var(--color-ink)",
              fontSize: 13,
            }}
            labelStyle={{ color: "var(--color-ink)" }}
            itemStyle={{ color: "var(--color-ink-2)" }}
          />
          <Bar dataKey="value" radius={[6, 6, 2, 2]} maxBarSize={28} isAnimationActive={false}>
            {data.map((d) => (
              <Cell key={d.date} fill={d.isToday ? "var(--color-accent)" : d.minutes ? "var(--color-primary)" : "var(--color-line)"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
