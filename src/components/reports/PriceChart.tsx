"use client";

import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { price } from "@/lib/format";

export default function PriceChart({ data }: { data: { t: number; price: number }[] }) {
  if (data.length < 2) return <p className="text-sm text-faint">Not enough price history yet.</p>;
  const up = data[data.length - 1].price >= data[0].price;
  const color = up ? "#22c55e" : "#ef4444";
  return (
    <div className="h-44 -mx-2">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 5, right: 8, bottom: 0, left: 8 }}>
          <defs>
            <linearGradient id="pc" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={color} stopOpacity={0.35} />
              <stop offset="1" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis dataKey="t" hide />
          <YAxis domain={["auto", "auto"]} hide />
          <Tooltip
            contentStyle={{ background: "var(--c-surface)", border: "1px solid var(--c-line)", borderRadius: 12, fontSize: 12, color: "var(--c-ink)" }}
            labelFormatter={(t) => new Date(Number(t)).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit" })}
            formatter={(v) => [price(Number(v)), "Price"]}
          />
          <Area type="monotone" dataKey="price" stroke={color} strokeWidth={2} fill="url(#pc)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
