"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export interface TrendChartPoint {
  period: string;
  value: number | null;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: { value: number }[];
  label?: string;
  valueFormatter: (v: number) => string;
}

function CustomTooltip({ active, payload, label, valueFormatter }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border border-border-strong bg-surface-raised px-2.5 py-1.5 text-xs shadow-lg">
      <div className="font-medium text-ink-primary">{label}</div>
      <div className="text-ink-secondary tabular-nums">{valueFormatter(payload[0].value)}</div>
    </div>
  );
}

export function TrendChart({
  data,
  valueFormatter = (v: number) => String(v),
  color = "var(--series-1)",
}: {
  data: TrendChartPoint[];
  valueFormatter?: (v: number) => string;
  color?: string;
}) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <LineChart data={data} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="var(--gridline)" vertical={false} />
        <XAxis
          dataKey="period"
          tick={{ fontSize: 11, fill: "var(--ink-muted)" }}
          axisLine={{ stroke: "var(--baseline)" }}
          tickLine={false}
          minTickGap={24}
        />
        <YAxis
          tick={{ fontSize: 11, fill: "var(--ink-muted)" }}
          axisLine={false}
          tickLine={false}
          width={44}
          tickFormatter={(v) => valueFormatter(v)}
        />
        <Tooltip content={<CustomTooltip valueFormatter={valueFormatter} />} cursor={{ stroke: "var(--baseline)", strokeWidth: 1 }} />
        <Line type="monotone" dataKey="value" stroke={color} strokeWidth={2} dot={false} activeDot={{ r: 4 }} connectNulls />
      </LineChart>
    </ResponsiveContainer>
  );
}
