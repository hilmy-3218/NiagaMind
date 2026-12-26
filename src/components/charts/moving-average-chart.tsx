"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MovingAveragePoint } from "@/types";

export function MovingAverageChart({ series }: { series: MovingAveragePoint[] }) {
  if (series.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-400">
        Data historis belum tersedia untuk grafik Moving Average.
      </div>
    );
  }

  const data = series.map((pt) => ({
    date: pt.date.slice(5),
    Aktual: pt.actual,
    Peramalan: pt.forecast,
  }));

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#64748b" }} />
          <YAxis tick={{ fontSize: 11, fill: "#64748b" }} />
          <Tooltip
            contentStyle={{
              borderRadius: "10px",
              border: "1px solid #e2e8f0",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
          <Line
            type="monotone"
            dataKey="Aktual"
            stroke="#334155"
            strokeWidth={2}
            dot={{ r: 2.5 }}
          />
          <Line
            type="monotone"
            dataKey="Peramalan"
            stroke="#059669"
            strokeWidth={2.5}
            strokeDasharray="5 3"
            connectNulls
            dot={{ r: 2.5 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
