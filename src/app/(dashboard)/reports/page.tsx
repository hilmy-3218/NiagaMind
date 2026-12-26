"use client";

import * as React from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SalesTrendChart } from "@/components/charts/sales-trend-chart";
import { formatCurrency } from "@/utils/format";

interface ReportPayload {
  dateRange: { startDate: string; endDate: string };
  dailyTrend: Array<{ date: string; revenue: number; profit: number; transactions: number; units: number }>;
  bestSellers: Array<{ productId: string; name: string; sku: string; totalSold: number; totalRevenue: number }>;
  slowMovingProducts: Array<{ productId: string; name: string; sku: string; stock: number }>;
}

export default function ReportsPage() {
  const [startDate, setStartDate] = React.useState("");
  const [endDate, setEndDate] = React.useState("");
  const [data, setData] = React.useState<ReportPayload | null>(null);

  const load = React.useCallback(async () => {
    const params = new URLSearchParams({
      ...(startDate ? { startDate } : {}),
      ...(endDate ? { endDate } : {}),
    });
    const res = await fetch(`/api/analytics?${params.toString()}`);
    const json = (await res.json()) as { success: boolean; data?: ReportPayload };
    if (json.success && json.data) setData(json.data);
  }, [startDate, endDate]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const exportUrl = (type: "sales" | "inventory" | "abc") => {
    const params = new URLSearchParams({
      type,
      ...(startDate ? { startDate } : {}),
      ...(endDate ? { endDate } : {}),
    });
    return `/api/reports/export?${params.toString()}`;
  };

  const totalRevenue = data?.dailyTrend.reduce((s, d) => s + d.revenue, 0) ?? 0;
  const totalProfit = data?.dailyTrend.reduce((s, d) => s + d.profit, 0) ?? 0;
  const totalTx = data?.dailyTrend.reduce((s, d) => s + d.transactions, 0) ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Laporan & Export CSV</h1>
          <p className="text-sm text-slate-500">Filter periode laporan penjualan, laba kotor, persediaan, dan ABC.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={exportUrl("sales")}><Button size="sm" variant="outline"><Download className="h-4 w-4" /> CSV Penjualan</Button></a>
          <a href={exportUrl("inventory")}><Button size="sm" variant="outline"><Download className="h-4 w-4" /> CSV Persediaan</Button></a>
          <a href={exportUrl("abc")}><Button size="sm"><Download className="h-4 w-4" /> CSV ABC Analysis</Button></a>
        </div>
      </div>

      <Card>
        <CardContent className="grid gap-4 p-4 sm:grid-cols-3">
          <div className="space-y-1">
            <Label>Tanggal Mulai</Label>
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label>Tanggal Akhir</Label>
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          <div className="flex items-end">
            <Button onClick={load} className="w-full">Terapkan Filter</Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card><CardContent className="p-5"><p className="text-xs text-slate-500">Omzet Periode</p><p className="mt-1 text-xl font-bold text-emerald-700">{formatCurrency(totalRevenue)}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-xs text-slate-500">Laba Kotor Periode</p><p className="mt-1 text-xl font-bold text-teal-700">{formatCurrency(totalProfit)}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-xs text-slate-500">Jumlah Transaksi</p><p className="mt-1 text-xl font-bold">{totalTx}</p></CardContent></Card>
      </div>

      {data && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Grafik Omzet & Laba Kotor</CardTitle>
              <CardDescription>Periode {data.dateRange.startDate} s.d. {data.dateRange.endDate}</CardDescription>
            </CardHeader>
            <CardContent>
              <SalesTrendChart data={data.dailyTrend} />
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>Produk Terlaris</CardTitle></CardHeader>
              <CardContent>
                {data.bestSellers.length === 0 ? (
                  <p className="text-sm text-slate-400">Belum ada penjualan pada periode ini.</p>
                ) : (
                  <ul className="divide-y divide-slate-100 text-sm">
                    {data.bestSellers.map((b) => (
                      <li key={b.productId} className="flex justify-between py-2.5">
                        <span>{b.name}</span>
                        <span className="font-semibold">{b.totalSold} unit ({formatCurrency(b.totalRevenue)})</span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Slow-Moving Products (0 Terjual)</CardTitle></CardHeader>
              <CardContent>
                {data.slowMovingProducts.length === 0 ? (
                  <p className="text-sm text-emerald-700">Tidak ada produk slow-moving yang mengendap.</p>
                ) : (
                  <ul className="divide-y divide-slate-100 text-sm">
                    {data.slowMovingProducts.map((s) => (
                      <li key={s.productId} className="flex justify-between py-2.5">
                        <span>{s.name} ({s.sku})</span>
                        <span className="font-semibold text-amber-700">Stok mengendap: {s.stock}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
