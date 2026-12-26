"use client";

import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ABCClassifiedItem } from "@/types";
import { formatCurrency } from "@/utils/format";

export function ABCParetoChart({ items }: { items: ABCClassifiedItem[] }) {
  if (items.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-400">
        Belum ada data penjualan produk untuk grafik Pareto ABC.
      </div>
    );
  }

  const data = items.slice(0, 12).map((item) => ({
    name: item.sku,
    fullName: item.productName,
    Nilai: item.totalValue,
    Kumulatif: item.cumulativePercentage,
    Kelas: item.classification,
  }));

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} />
          <YAxis
            yAxisId="left"
            tick={{ fontSize: 11, fill: "#64748b" }}
            tickFormatter={(v: number) => `${Math.round(v / 1000)}rb`}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            domain={[0, 100]}
            tick={{ fontSize: 11, fill: "#059669" }}
            tickFormatter={(v: number) => `${v}%`}
          />
          <Tooltip
            formatter={(value: number, name: string) =>
              name === "Nilai" ? formatCurrency(value) : `${value}%`
            }
            contentStyle={{
              borderRadius: "10px",
              border: "1px solid #e2e8f0",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
          <Bar yAxisId="left" dataKey="Nilai" fill="#10b981" radius={[6, 6, 0, 0]} />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="Kumulatif"
            stroke="#0f172a"
            strokeWidth={2}
            dot={{ r: 3 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
