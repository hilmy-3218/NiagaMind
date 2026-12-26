"use client";

import * as React from "react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SummaryCards } from "@/components/dashboard/summary-cards";
import { RecommendationList } from "@/components/dashboard/recommendation-list";
import { SalesTrendChart } from "@/components/charts/sales-trend-chart";
import { formatCurrency, formatDateTime } from "@/utils/format";
import type { BusinessRecommendation } from "@/types";

interface DashboardPayload {
  kpis: {
    totalProducts: number;
    totalTransactions: number;
    totalRevenue: number;
    estimatedGrossProfit: number;
    lowStockCount: number;
  };
  inventorySummary: { healthy: number; lowStock: number; outOfStock: number };
  lowStockProducts: Array<{
    id: string;
    name: string;
    sku: string;
    categoryName: string;
    stock: number;
    minStock: number;
  }>;
  bestSellers: Array<{
    productId: string;
    name: string;
    sku: string;
    totalSold: number;
    totalRevenue: number;
    abcClass: string;
  }>;
  charts: {
    daily: Array<{ date: string; revenue: number; profit: number; transactions: number }>;
    weekly: Array<{ label: string; revenue: number; profit: number; transactions: number }>;
    monthly: Array<{ label: string; revenue: number; profit: number; transactions: number }>;
  };
  recentTransactions: Array<{
    id: string;
    invoiceNumber: string;
    saleDate: string;
    totalAmount: number;
    grossProfit: number;
    status: string;
    paymentMethod: string;
    itemCount: number;
  }>;
  recommendations: BusinessRecommendation[];
}

export default function DashboardPage() {
  const [data, setData] = React.useState<DashboardPayload | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [rangeTab, setRangeTab] = React.useState<"daily" | "weekly" | "monthly">("daily");

  React.useEffect(() => {
    fetch("/api/dashboard")
      .then((res) => res.json())
      .then((json: { success: boolean; data?: DashboardPayload; error?: string }) => {
        if (!json.success || !json.data) {
          setError(json.error ?? "Gagal memuat dashboard.");
        } else {
          setData(json.data);
        }
      })
      .catch(() => setError("Gagal menghubungi server."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card>
        <CardContent className="p-6 text-center text-sm text-red-600">
          {error ?? "Data tidak tersedia."}
        </CardContent>
      </Card>
    );
  }

  const activeChartData =
    rangeTab === "daily"
      ? data.charts.daily
      : rangeTab === "weekly"
      ? data.charts.weekly
      : data.charts.monthly;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard Bisnis</h1>
          <p className="text-sm text-slate-500">
            Ringkasan performa dinamis & rekomendasi algoritma matematis dari PostgreSQL.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/sales">
            <Button size="sm">+ Transaksi Baru</Button>
          </Link>
          <Link href="/analytics">
            <Button size="sm" variant="outline">
              Buka Analisis Algoritma
            </Button>
          </Link>
        </div>
      </div>

      <SummaryCards kpis={data.kpis} />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Grafik Penjualan & Laba Kotor</CardTitle>
              <CardDescription>Perbandingan omzet dan estimasi laba kotor aktual</CardDescription>
            </div>
            <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
              {(["daily", "weekly", "monthly"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setRangeTab(tab)}
                  className={`rounded-md px-3 py-1 font-medium transition-colors ${
                    rangeTab === tab
                      ? "bg-white text-emerald-700 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {tab === "daily" ? "Harian" : tab === "weekly" ? "Mingguan" : "Bulanan"}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent>
            <SalesTrendChart data={activeChartData} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Ringkasan Kondisi Persediaan</CardTitle>
            <CardDescription>Status kesehatan stok seluruh SKU aktif</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-emerald-50 p-3">
                <p className="text-xs text-emerald-700">Aman</p>
                <p className="mt-1 text-xl font-bold text-emerald-800">{data.inventorySummary.healthy}</p>
              </div>
              <div className="rounded-xl bg-amber-50 p-3">
                <p className="text-xs text-amber-700">Rendah</p>
                <p className="mt-1 text-xl font-bold text-amber-800">{data.inventorySummary.lowStock}</p>
              </div>
              <div className="rounded-xl bg-red-50 p-3">
                <p className="text-xs text-red-700">Habis</p>
                <p className="mt-1 text-xl font-bold text-red-800">{data.inventorySummary.outOfStock}</p>
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Produk Stok Rendah
              </h4>
              {data.lowStockProducts.length === 0 ? (
                <p className="text-xs text-slate-400">Semua produk berada di atas stok minimum.</p>
              ) : (
                <div className="space-y-2">
                  {data.lowStockProducts.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-800">{p.name}</p>
                        <p className="text-slate-400">{p.sku}</p>
                      </div>
                      <Badge variant={p.stock === 0 ? "danger" : "warning"}>
                        {p.stock} / min {p.minStock}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Produk Terlaris</CardTitle>
            <CardDescription>Berdasarkan volume penjualan aktual dalam periode aktif</CardDescription>
          </CardHeader>
          <CardContent>
            {data.bestSellers.length === 0 ? (
              <p className="text-sm text-slate-400">Belum ada data penjualan produk.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs text-slate-500">
                    <tr>
                      <th className="pb-2">Produk</th>
                      <th className="pb-2 text-right">Terjual</th>
                      <th className="pb-2 text-right">Omzet</th>
                      <th className="pb-2 text-right">ABC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.bestSellers.map((item) => (
                      <tr key={item.productId}>
                        <td className="py-2.5">
                          <p className="font-medium text-slate-800">{item.name}</p>
                          <p className="text-xs text-slate-400">{item.sku}</p>
                        </td>
                        <td className="py-2.5 text-right font-medium">{item.totalSold}</td>
                        <td className="py-2.5 text-right">{formatCurrency(item.totalRevenue)}</td>
                        <td className="py-2.5 text-right">
                          <Badge
                            variant={
                              item.abcClass === "A"
                                ? "success"
                                : item.abcClass === "B"
                                ? "warning"
                                : "neutral"
                            }
                          >
                            {item.abcClass}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Transaksi Terbaru</CardTitle>
            <CardDescription>Riwayat penjualan terbaru yang tercatat</CardDescription>
          </CardHeader>
          <CardContent>
            {data.recentTransactions.length === 0 ? (
              <p className="text-sm text-slate-400">Belum ada transaksi tercatat.</p>
            ) : (
              <div className="space-y-2.5">
                {data.recentTransactions.map((trx) => (
                  <div
                    key={trx.id}
                    className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2.5 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-slate-800">{trx.invoiceNumber}</p>
                      <p className="text-xs text-slate-400">
                        {formatDateTime(trx.saleDate)} · {trx.itemCount} item · {trx.paymentMethod}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-emerald-700">{formatCurrency(trx.totalAmount)}</p>
                      <p className="text-xs text-slate-500">Laba {formatCurrency(trx.grossProfit)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Rekomendasi Hasil Algoritma (Rule-Based DSS)</CardTitle>
          <CardDescription>
            Dihasilkan secara transparan dari perhitungan ROP, EOQ, Moving Average, dan ABC Analysis — tanpa AI.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RecommendationList items={data.recommendations} />
        </CardContent>
      </Card>
    </div>
  );
}
