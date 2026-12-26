import { PERMANENT_ALGORITHM_CONFIG } from "@/algorithms/config";
import type {
  DailyDemandPoint,
  MovingAveragePoint,
  MovingAverageResult,
} from "@/types";

function roundTo(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Simple Moving Average (SMA) — Permanen 7 Hari
 *
 * Rumus:
 *   Forecast_t = (D_{t-1} + D_{t-2} + ... + D_{t-7}) / 7
 *
 * Evaluasi akurasi (jika data historis > 7 hari):
 *   MAE = (1 / k) * Σ |Actual_i - Forecast_i|
 *
 * Metode statistik deterministik (BUKAN AI / Machine Learning).
 */
export function calculateMovingAverage(dailyDemand: DailyDemandPoint[]): MovingAverageResult {
  const period = PERMANENT_ALGORITHM_CONFIG.movingAverage.periodDays;
  const sorted = [...dailyDemand].sort((a, b) => a.date.localeCompare(b.date));
  const series: MovingAveragePoint[] = [];

  let totalAbsoluteError = 0;
  let evaluatedPoints = 0;

  for (let i = 0; i < sorted.length; i++) {
    const current = sorted[i];
    if (!current) continue;

    if (i < period) {
      series.push({
        date: current.date,
        actual: current.quantity,
        forecast: null,
        absoluteError: null,
      });
      continue;
    }

    let windowSum = 0;
    for (let j = i - period; j < i; j++) {
      windowSum += sorted[j]?.quantity ?? 0;
    }

    const forecast = roundTo(windowSum / period, 2);
    const absError = roundTo(Math.abs(current.quantity - forecast), 2);
    totalAbsoluteError += absError;
    evaluatedPoints += 1;

    series.push({
      date: current.date,
      actual: current.quantity,
      forecast,
      absoluteError: absError,
    });
  }

  const totalQty = sorted.reduce((acc, item) => acc + item.quantity, 0);
  const averageDailyDemand = sorted.length > 0 ? roundTo(totalQty / sorted.length, 2) : 0;

  let nextPeriodForecast = 0;
  if (sorted.length >= period) {
    const recentWindow = sorted.slice(sorted.length - period);
    const recentSum = recentWindow.reduce((acc, item) => acc + item.quantity, 0);
    nextPeriodForecast = roundTo(recentSum / period, 2);
  } else if (sorted.length > 0) {
    nextPeriodForecast = averageDailyDemand;
  }

  const mae = evaluatedPoints > 0 ? roundTo(totalAbsoluteError / evaluatedPoints, 2) : null;
  const hasSufficientData = sorted.length > period;

  return {
    algorithmName: PERMANENT_ALGORITHM_CONFIG.movingAverage.name,
    algorithmVersion: PERMANENT_ALGORITHM_CONFIG.version,
    period,
    methodNote:
      "Simple Moving Average 7 hari adalah metode statistik rata-rata bergerak dari data penjualan historis, bukan Artificial Intelligence (AI).",
    series,
    nextPeriodForecast,
    averageDailyDemand,
    mae,
    evaluatedPoints,
    hasSufficientData,
    explanation: {
      algorithmName: PERMANENT_ALGORITHM_CONFIG.movingAverage.name,
      algorithmVersion: PERMANENT_ALGORITHM_CONFIG.version,
      calculationResult: `Perkiraan permintaan: ${nextPeriodForecast} unit/hari${mae !== null ? ` (selisih rata-rata / MAE: ${mae} unit)` : ""}`,
      inputDataUsed: `${sorted.length} hari riwayat penjualan (total ${totalQty} unit terjual, jendela permanen 7 hari)`,
      simpleExplanation:
        nextPeriodForecast > 0
          ? `Berdasarkan penjualan 7 hari terakhir, rata-rata kebutuhan pelanggan diperkirakan sekitar ${nextPeriodForecast} unit per hari.`
          : "Belum ada cukup penjualan dalam 7 hari terakhir untuk memperkirakan permintaan harian.",
      rationale:
        "Rata-rata 7 hari meredam lonjakan sesaat harian sehingga membantu melihat pola kebutuhan mingguan usaha Anda secara objektif.",
      recommendedAction:
        nextPeriodForecast > 0
          ? `Siapkan ketersediaan barang minimal untuk menutup perkiraan penjualan ${Math.ceil(nextPeriodForecast * 7)} unit dalam seminggu ke depan.`
          : "Catat transaksi penjualan secara rutin agar sistem dapat memperkirakan kebutuhan stok harian.",
    },
  };
}

/**
 * Menghitung persentase perubahan tren permintaan antara 7 hari terakhir
 * dibandingkan 7 hari sebelumnya.
 */
export function calculateDemandTrendPercentage(
  dailyDemand: DailyDemandPoint[]
): { trendPercentage: number | null; recentAverage: number; previousAverage: number } {
  const period = PERMANENT_ALGORITHM_CONFIG.movingAverage.periodDays;
  const sorted = [...dailyDemand].sort((a, b) => a.date.localeCompare(b.date));
  if (sorted.length < period * 2) {
    return { trendPercentage: null, recentAverage: 0, previousAverage: 0 };
  }

  const recentSlice = sorted.slice(sorted.length - period);
  const prevSlice = sorted.slice(sorted.length - period * 2, sorted.length - period);

  const recentAverage = roundTo(
    recentSlice.reduce((sum, p) => sum + p.quantity, 0) / period,
    2
  );
  const previousAverage = roundTo(
    prevSlice.reduce((sum, p) => sum + p.quantity, 0) / period,
    2
  );

  if (previousAverage <= 0) {
    return {
      trendPercentage: recentAverage > 0 ? 100 : 0,
      recentAverage,
      previousAverage,
    };
  }

  const trendPercentage = roundTo(((recentAverage - previousAverage) / previousAverage) * 100, 2);
  return { trendPercentage, recentAverage, previousAverage };
}
