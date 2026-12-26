"use client";

import * as React from "react";
import { Info, AlertCircle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { MovingAverageChart } from "@/components/charts/moving-average-chart";
import { ABCParetoChart } from "@/components/charts/abc-pareto-chart";
import { RecommendationList } from "@/components/dashboard/recommendation-list";
import { formatCurrency } from "@/utils/format";
import type {
  ABCAnalysisResult,
  AlgorithmExplanationBlock,
  BusinessRecommendation,
  EOQResult,
  MovingAverageResult,
  ROPResult,
} from "@/types";

interface AnalyticsPayload {
  algorithmMeta: {
    version: string;
    movingAveragePeriodDays: number;
    eoqCostNotice: string;
    abcThresholds: { A: number; B: number; C: number };
    calculatedAt: string;
  };
  focusedMovingAverage: {
    productId: string;
    productName: string;
    sku: string;
    result: MovingAverageResult;
  } | null;
  abcAnalysis: ABCAnalysisResult;
  productMetrics: Array<{
    productId: string;
    name: string;
    sku: string;
    stock: number;
    totalSold: number;
    demandTrendPercentage: number | null;
    eoq: EOQResult;
    rop: ROPResult;
    abcClass: string;
    movingAverage: MovingAverageResult;
  }>;
  recommendations: BusinessRecommendation[];
}

function SixPointExplanation({ block }: { block: AlgorithmExplanationBlock }) {
  return (
    <div className="grid gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs sm:grid-cols-2 lg:grid-cols-3">
      <div>
        <p className="font-semibold text-slate-800">1. Nama Algoritma</p>
        <p className="mt-0.5 text-slate-600">{block.algorithmName}</p>
      </div>
      <div>
        <p className="font-semibold text-slate-800">2. Hasil Perhitungan</p>
        <p className="mt-0.5 font-medium text-emerald-700">{block.calculationResult}</p>
      </div>
      <div>
        <p className="font-semibold text-slate-800">3. Data yang Digunakan</p>
        <p className="mt-0.5 text-slate-600">{block.inputDataUsed}</p>
      </div>
      <div>
        <p className="font-semibold text-slate-800">4. Penjelasan Sederhana</p>
        <p className="mt-0.5 text-slate-600">{block.simpleExplanation}</p>
      </div>
      <div>
        <p className="font-semibold text-slate-800">5. Alasan Rekomendasi</p>
        <p className="mt-0.5 text-slate-600">{block.rationale}</p>
      </div>
      <div className="rounded-lg bg-emerald-50 p-2">
        <p className="font-semibold text-emerald-900">6. Tindakan Disarankan</p>
        <p className="mt-0.5 text-emerald-800">{block.recommendedAction}</p>
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  const [selectedProductId, setSelectedProductId] = React.useState("");
  const [data, setData] = React.useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = React.useState(true);

  const load = React.useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams(selectedProductId ? { productId: selectedProductId } : {});
    const res = await fetch(`/api/analytics?${params.toString()}`);
    const json = (await res.json()) as { success: boolean; data?: AnalyticsPayload };
    if (json.success && json.data) {
      setData(json.data);
      if (!selectedProductId && json.data.focusedMovingAverage) {
        setSelectedProductId(json.data.focusedMovingAverage.productId);
      }
    }
    setLoading(false);
  }, [selectedProductId]);

  React.useEffect(() => {
    void load();
  }, [load]);

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-80 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  const focusedMetric = data?.productMetrics.find((m) => m.productId === selectedProductId) ?? data?.productMetrics[0] ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Pusat Analisis & Rekomendasi Otomatis</h1>
          <p className="text-sm text-slate-500">
            Hasil analisis otomatis dari data penjualan & stok usaha Anda — siap pakai tanpa pengaturan rumus.
          </p>
        </div>
        {data && (
          <Badge variant="neutral">Versi Algoritma: {data.algorithmMeta.version}</Badge>
        )}
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
        <p>
          <strong>Sistem Pendukung Keputusan Otomatis (Non-AI):</strong> Seluruh perhitungan dilakukan otomatis
          di server menggunakan metode statistik dan rumus manajemen persediaan permanen (Moving Average 7 Hari,
          EOQ, Reorder Point, ABC Analysis 80%/95%/100%, dan aturan bisnis). Hasil selalu diperbarui mengikuti
          transaksi terbaru Anda.
        </p>
      </div>

      {data && (
        <>
          {/* 1. Forecast Permintaan Produk (Moving Average 7 Hari Permanen) */}
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4">
              <div>
                <CardTitle>Perkiraan Permintaan Produk (Moving Average 7 Hari)</CardTitle>
                <CardDescription>
                  Menghitung rata-rata penjualan 7 hari terakhir secara otomatis untuk memperkirakan kebutuhan harian.
                </CardDescription>
              </div>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
                aria-label="Pilih produk untuk melihat detail analisis"
              >
                {data.productMetrics.map((m) => (
                  <option key={m.productId} value={m.productId}>
                    {m.name} ({m.sku})
                  </option>
                ))}
              </select>
            </CardHeader>
            <CardContent className="space-y-4">
              {data.focusedMovingAverage && (
                <>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-xl bg-slate-50 p-3.5">
                      <p className="text-xs text-slate-500">Perkiraan Kebutuhan Harian</p>
                      <p className="mt-1 text-xl font-bold text-emerald-700">
                        {data.focusedMovingAverage.result.nextPeriodForecast} unit/hari
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3.5">
                      <p className="text-xs text-slate-500">Rata-rata Penjualan 30 Hari</p>
                      <p className="mt-1 text-xl font-bold text-slate-900">
                        {data.focusedMovingAverage.result.averageDailyDemand} unit/hari
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3.5">
                      <p className="text-xs text-slate-500">Tingkat Selisih Rata-rata (MAE)</p>
                      <p className="mt-1 text-xl font-bold text-slate-900">
                        {data.focusedMovingAverage.result.mae !== null
                          ? `${data.focusedMovingAverage.result.mae} unit`
                          : "Menunggu data > 7 hari"}
                      </p>
                    </div>
                  </div>
                  <MovingAverageChart series={data.focusedMovingAverage.result.series} />
                  <SixPointExplanation block={data.focusedMovingAverage.result.explanation} />
                </>
              )}
            </CardContent>
          </Card>

          {/* 2. Rekomendasi Jumlah Pemesanan Optimal (EOQ) & Waktu Restock (ROP) */}
          <Card>
            <CardHeader>
              <CardTitle>Rekomendasi Jumlah Belanja Optimal (EOQ) & Waktu Restock (ROP)</CardTitle>
              <CardDescription>
                Dihitung otomatis dari riwayat penjualan, waktu kirim pemasok (atau default 3 hari), dan cadangan pengaman internal.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <p>{data.algorithmMeta.eoqCostNotice}</p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs text-slate-500">
                    <tr>
                      <th className="pb-2">Produk</th>
                      <th className="pb-2 text-right">Stok Saat Ini</th>
                      <th className="pb-2 text-right">Batas Restock (ROP)</th>
                      <th className="pb-2 text-right">Saran Belanja (EOQ)</th>
                      <th className="pb-2 text-right">Tren 7 Hari</th>
                      <th className="pb-2 text-right">Status Stok</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.productMetrics.map((m) => (
                      <tr key={m.productId}>
                        <td className="py-2.5">
                          <p className="font-medium text-slate-900">{m.name}</p>
                          <p className="text-xs text-slate-400">
                            {m.sku} · Waktu kirim {m.rop.leadTimeDays} hr ({m.rop.leadTimeSource === "SUPPLIER" ? "pemasok" : "default"})
                          </p>
                        </td>
                        <td className="py-2.5 text-right font-semibold">{m.stock}</td>
                        <td className="py-2.5 text-right font-semibold text-slate-800">{m.rop.ropUnits} unit</td>
                        <td className="py-2.5 text-right font-semibold text-emerald-700">
                          {m.eoq.isValid ? `${m.eoq.eoqUnits} unit` : "Belum cukup data"}
                        </td>
                        <td className="py-2.5 text-right text-xs">
                          {m.demandTrendPercentage !== null ? (
                            <span className={m.demandTrendPercentage >= 0 ? "text-emerald-700 font-medium" : "text-red-600 font-medium"}>
                              {m.demandTrendPercentage >= 0 ? "+" : ""}{m.demandTrendPercentage}%
                            </span>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        <td className="py-2.5 text-right">
                          <Badge
                            variant={
                              m.rop.urgency === "CRITICAL"
                                ? "danger"
                                : m.rop.urgency === "WARNING"
                                ? "warning"
                                : "success"
                            }
                          >
                            {m.rop.needsRestock ? "Waktunya Restock" : "Stok Aman"}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {focusedMetric && (
                <div className="space-y-3 pt-2">
                  <SixPointExplanation block={focusedMetric.eoq.explanation} />
                  <SixPointExplanation block={focusedMetric.rop.explanation} />
                </div>
              )}
            </CardContent>
          </Card>

          {/* 3. Klasifikasi Produk ABC (Permanen 80% / 95% / 100%) */}
          <Card>
            <CardHeader>
              <CardTitle>Klasifikasi Produk ABC (Prioritas Kontribusi Omzet)</CardTitle>
              <CardDescription>
                Pengelompokan otomatis dengan standar permanen: Kelas A (≤ 80%), Kelas B (80%–95%), dan Kelas C (&gt; 95%).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <ABCParetoChart items={data.abcAnalysis.items} />
              <SixPointExplanation block={data.abcAnalysis.explanation} />
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs text-slate-500">
                    <tr>
                      <th className="pb-2">Produk</th>
                      <th className="pb-2 text-right">Nilai Penjualan</th>
                      <th className="pb-2 text-right">Kontribusi</th>
                      <th className="pb-2 text-right">Kumulatif</th>
                      <th className="pb-2 text-center">Kelas</th>
                      <th className="pb-2">Saran Pengelolaan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.abcAnalysis.items.map((item) => (
                      <tr key={item.productId}>
                        <td className="py-2.5 font-medium">{item.productName}</td>
                        <td className="py-2.5 text-right">{formatCurrency(item.totalValue)}</td>
                        <td className="py-2.5 text-right">{item.contributionPercentage}%</td>
                        <td className="py-2.5 text-right">{item.cumulativePercentage}%</td>
                        <td className="py-2.5 text-center">
                          <Badge
                            variant={
                              item.classification === "A"
                                ? "success"
                                : item.classification === "B"
                                ? "warning"
                                : "neutral"
                            }
                          >
                            {item.classification}
                          </Badge>
                        </td>
                        <td className="py-2.5 text-xs text-slate-600">{item.recommendedAction}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* 4. Rekomendasi Tindakan Bisnis */}
          <Card>
            <CardHeader>
              <CardTitle>Rekomendasi Tindakan Bisnis Otomatis</CardTitle>
              <CardDescription>
                Setiap saran dilengkapi nama algoritma, hasil hitung, data yang dipakai, penjelasan sederhana, alasan, dan langkah tindakan.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <RecommendationList items={data.recommendations} />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
