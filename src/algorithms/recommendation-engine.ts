import { PERMANENT_ALGORITHM_CONFIG } from "@/algorithms/config";
import type {
  ABCClass,
  BusinessRecommendation,
  EOQResult,
  MovingAverageResult,
  ROPResult,
} from "@/types";

export interface ProductAlgorithmSnapshot {
  productId: string;
  productName: string;
  sku: string;
  currentStock: number;
  minStock: number;
  totalSoldInWindow: number;
  daysSinceLastSale: number | null;
  movingAverage: MovingAverageResult;
  demandTrendPercentage: number | null;
  eoq: EOQResult;
  rop: ROPResult;
  abcClass: ABCClass | null;
  abcContributionPercentage: number | null;
}

/**
 * Rule-Based Recommendation Engine — Permanent Developer Rules (Zero AI)
 *
 * Seluruh aturan dan ambang batas ditetapkan permanen di PERMANENT_ALGORITHM_CONFIG.
 * Tidak menghasilkan rekomendasi jika data pendukung tidak mencukupi.
 */
export function generateRecommendations(
  snapshots: ProductAlgorithmSnapshot[]
): BusinessRecommendation[] {
  const { slowMovingDays, demandTrendThresholdPercent } = PERMANENT_ALGORITHM_CONFIG.recommendations;
  const version = PERMANENT_ALGORITHM_CONFIG.version;
  const recommendations: BusinessRecommendation[] = [];

  for (const snap of snapshots) {
    // Aturan 1: Rekomendasi Restock ketika stok <= ROP (dan ada data permintaan atau stok <= minStock)
    if (snap.rop.needsRestock && (snap.rop.dailyDemand > 0 || snap.currentStock <= snap.minStock)) {
      const suggestedOrderQty = snap.eoq.isValid
        ? Math.max(snap.eoq.eoqUnits, snap.rop.deficitUnits)
        : Math.max(snap.rop.ropUnits - snap.currentStock + snap.minStock, 1);

      recommendations.push({
        id: `restock-${snap.productId}`,
        productId: snap.productId,
        productName: snap.productName,
        sku: snap.sku,
        severity: snap.rop.urgency === "CRITICAL" ? "HIGH" : "MEDIUM",
        ruleCode: "RESTOCK_ROP",
        algorithmName: "Reorder Point (ROP) + Economic Order Quantity (EOQ)",
        algorithmVersion: version,
        conditionDetected: `Stok saat ini (${snap.currentStock} unit) berada di bawah atau sama dengan batas pesan ulang (${snap.rop.ropUnits} unit).`,
        calculationResult: `Batas ROP = ${snap.rop.ropUnits} unit${snap.eoq.isValid ? ` | Jumlah belanja optimal (EOQ) = ${snap.eoq.eoqUnits} unit` : ""}`,
        inputDataUsed: `Stok ${snap.currentStock} unit, penjualan rata-rata ${snap.rop.dailyDemand} unit/hari, waktu kirim ${snap.rop.leadTimeDays} hari, stok pengaman ${snap.rop.safetyStock} unit`,
        simpleExplanation: `Persediaan ${snap.productName} mulai menipis dan berisiko habis sebelum pengiriman berikutnya datang.`,
        rationale:
          snap.rop.daysUntilStockout !== null
            ? `Sisa stok diperkirakan hanya cukup untuk ${snap.rop.daysUntilStockout} hari, sementara pengiriman membutuhkan sekitar ${snap.rop.leadTimeDays} hari.`
            : `Stok sudah berada di bawah batas aman internal sistem (${snap.rop.safetyStock} unit).`,
        recommendedAction: `Segera lakukan pemesanan ulang sekitar ${suggestedOrderQty} unit ke pemasok (mengacu estimasi biaya default sistem).`,
      });
    }

    // Aturan 2: Lonjakan Permintaan (Moving Average 7 hari naik >= 15%)
    if (
      snap.demandTrendPercentage !== null &&
      snap.demandTrendPercentage >= demandTrendThresholdPercent &&
      snap.totalSoldInWindow > 0
    ) {
      recommendations.push({
        id: `surge-${snap.productId}`,
        productId: snap.productId,
        productName: snap.productName,
        sku: snap.sku,
        severity: "MEDIUM",
        ruleCode: "DEMAND_SURGE",
        algorithmName: PERMANENT_ALGORITHM_CONFIG.movingAverage.name,
        algorithmVersion: version,
        conditionDetected: `Penjualan meningkat +${snap.demandTrendPercentage}% dalam 7 hari terakhir dibanding minggu sebelumnya.`,
        calculationResult: `Perkiraan permintaan naik menjadi ${snap.movingAverage.nextPeriodForecast} unit/hari`,
        inputDataUsed: `Perbandingan rata-rata penjualan 7 hari terakhir vs 7 hari sebelumnya (total ${snap.totalSoldInWindow} unit terjual)`,
        simpleExplanation: `Minat pembeli terhadap ${snap.productName} sedang naik cukup kuat minggu ini.`,
        rationale: `Kenaikan penjualan melampaui batas wajar +${demandTrendThresholdPercent}% sehingga stok bisa lebih cepat habis dari biasanya.`,
        recommendedAction: `Siapkan rencana pembelian lebih awal dan pastikan pemasok siap mengirim barang jika tren kenaikan berlanjut.`,
      });
    }

    // Aturan 3: Penurunan Penjualan (Moving Average 7 hari turun >= 15%)
    if (
      snap.demandTrendPercentage !== null &&
      snap.demandTrendPercentage <= -demandTrendThresholdPercent &&
      snap.totalSoldInWindow > 0
    ) {
      recommendations.push({
        id: `decline-${snap.productId}`,
        productId: snap.productId,
        productName: snap.productName,
        sku: snap.sku,
        severity: "MEDIUM",
        ruleCode: "DEMAND_DECLINE",
        algorithmName: PERMANENT_ALGORITHM_CONFIG.movingAverage.name,
        algorithmVersion: version,
        conditionDetected: `Penjualan menurun ${snap.demandTrendPercentage}% dalam 7 hari terakhir dibanding minggu sebelumnya.`,
        calculationResult: `Perkiraan permintaan turun menjadi ${snap.movingAverage.nextPeriodForecast} unit/hari`,
        inputDataUsed: `Perbandingan rata-rata penjualan 7 hari terakhir vs 7 hari sebelumnya (total ${snap.totalSoldInWindow} unit terjual)`,
        simpleExplanation: `Penjualan ${snap.productName} melambat dibanding minggu sebelumnya.`,
        rationale: `Penurunan melebihi -${demandTrendThresholdPercent}% berisiko membuat barang menumpuk di gudang bila Anda tetap belanja dalam jumlah biasa.`,
        recommendedAction: `Tahan dulu penambahan stok berlebih, lalu evaluasi harga jual, pajangan toko, atau buat promo singkat.`,
      });
    }

    // Aturan 4: Produk Kategori A (Prioritas Pengawasan)
    if (snap.abcClass === "A" && snap.abcContributionPercentage !== null && snap.totalSoldInWindow > 0) {
      recommendations.push({
        id: `abc-a-${snap.productId}`,
        productId: snap.productId,
        productName: snap.productName,
        sku: snap.sku,
        severity: "LOW",
        ruleCode: "ABC_CLASS_A",
        algorithmName: PERMANENT_ALGORITHM_CONFIG.abc.name,
        algorithmVersion: version,
        conditionDetected: `Produk masuk Kategori A dengan kontribusi ${snap.abcContributionPercentage}% dari total omzet.`,
        calculationResult: `Klasifikasi = A | Kontribusi Omzet = ${snap.abcContributionPercentage}%`,
        inputDataUsed: `Total penjualan ${snap.totalSoldInWindow} unit pada periode 30 hari terakhir (batas Pareto permanen 80%/95%/100%)`,
        simpleExplanation: `${snap.productName} adalah salah satu penyumbang pemasukan terbesar bagi usaha Anda.`,
        rationale: `Jika produk Kategori A sampai kosong, omzet harian toko akan langsung terasa turun.`,
        recommendedAction: `Prioritaskan pengecekan fisik stok produk ini setiap hari dan jaga hubungan baik dengan pemasok utamanya.`,
      });
    }

    // Aturan 5: Slow-Moving Product (0 terjual dalam 30 hari namun stok masih mengendap)
    const isSlowMoving =
      snap.currentStock > 0 &&
      (snap.totalSoldInWindow === 0 ||
        (snap.daysSinceLastSale !== null && snap.daysSinceLastSale >= slowMovingDays));

    if (isSlowMoving) {
      recommendations.push({
        id: `slow-${snap.productId}`,
        productId: snap.productId,
        productName: snap.productName,
        sku: snap.sku,
        severity: "MEDIUM",
        ruleCode: "SLOW_MOVING",
        algorithmName: "Deteksi Produk Lambat Terjual (Slow-Moving)",
        algorithmVersion: version,
        conditionDetected: `Tidak ada penjualan dalam ${slowMovingDays} hari terakhir dengan sisa stok ${snap.currentStock} unit.`,
        calculationResult: `Penjualan ${slowMovingDays} hari = 0 unit | Stok mengendap = ${snap.currentStock} unit`,
        inputDataUsed: `Riwayat transaksi 30 hari terakhir dan saldo stok aktual (${snap.currentStock} unit)`,
        simpleExplanation: `Barang ${snap.productName} belum bergerak selama sebulan terakhir sehingga modal usaha tertahan di stok ini.`,
        rationale: `Stok yang mengendap lebih dari ${slowMovingDays} hari memperlambat perputaran uang kas UMKM.`,
        recommendedAction: `Hentikan sementara pemesanan produk ini dan tawarkan diskon atau paket bundling bersama produk terlaris.`,
      });
    }
  }

  const severityRank = { HIGH: 0, MEDIUM: 1, LOW: 2 };
  return recommendations.sort((a, b) => severityRank[a.severity] - severityRank[b.severity]);
}
