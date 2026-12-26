import { PERMANENT_ALGORITHM_CONFIG } from "@/algorithms/config";
import type { ABCAnalysisResult, ABCClass, ABCClassifiedItem, ABCInputItem } from "@/types";

function roundTo(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

const MANAGEMENT_PRIORITY: Record<ABCClass, string> = {
  A: "Prioritas Utama — Penyumbang omzet terbesar (hingga 80% kumulatif).",
  B: "Prioritas Menengah — Kontribusi omzet stabil (80%–95% kumulatif).",
  C: "Prioritas Dasar — Kontribusi omzet terkecil (di atas 95% kumulatif).",
};

const SIMPLE_EXPLANATION: Record<ABCClass, string> = {
  A: "Produk andalan utama yang paling besar menyumbang pemasukan toko Anda.",
  B: "Produk pendukung dengan kontribusi penjualan menengah dan cukup stabil.",
  C: "Produk pelengkap dengan porsi penjualan paling kecil dibanding produk lain.",
};

const RECOMMENDED_ACTION: Record<ABCClass, string> = {
  A: "Jaga ketersediaan stok setiap hari dan pastikan tidak pernah kehabisan barang.",
  B: "Lakukan pengecekan stok rutin mingguan dan pesan ulang saat menyentuh batas ROP.",
  C: "Hindari menyimpan stok terlalu banyak; evaluasi paket bundling bila perputaran lambat.",
};

/**
 * ABC Analysis (Prinsip Pareto) — Ambang Permanen 80% / 95% / 100%
 */
export function calculateABCAnalysis(items: ABCInputItem[]): ABCAnalysisResult {
  const thresholdA = PERMANENT_ALGORITHM_CONFIG.abc.thresholdA;
  const thresholdB = PERMANENT_ALGORITHM_CONFIG.abc.thresholdB;
  const thresholdC = PERMANENT_ALGORITHM_CONFIG.abc.thresholdC;

  const positiveItems = items.filter((item) => item.totalValue > 0);
  const zeroItems = items.filter((item) => item.totalValue <= 0);
  const sorted = [...positiveItems].sort((a, b) => b.totalValue - a.totalValue);
  const totalValue = sorted.reduce((acc, item) => acc + item.totalValue, 0);

  const classified: ABCClassifiedItem[] = [];
  let runningCumulative = 0;

  const summary = {
    A: { count: 0, valueShare: 0 },
    B: { count: 0, valueShare: 0 },
    C: { count: 0, valueShare: 0 },
  };

  for (let i = 0; i < sorted.length; i++) {
    const item = sorted[i];
    if (!item) continue;

    const share = totalValue > 0 ? (item.totalValue / totalValue) * 100 : 0;
    const prevCumulative = runningCumulative;
    runningCumulative = Math.min(100, runningCumulative + share);

    let classification: ABCClass = "C";
    if (i === 0 || prevCumulative < thresholdA) {
      classification = "A";
    } else if (prevCumulative < thresholdB) {
      classification = "B";
    } else {
      classification = "C";
    }

    summary[classification].count += 1;
    summary[classification].valueShare = roundTo(summary[classification].valueShare + share, 2);

    classified.push({
      ...item,
      contributionPercentage: roundTo(share, 2),
      cumulativePercentage: roundTo(runningCumulative, 2),
      classification,
      managementPriority: MANAGEMENT_PRIORITY[classification],
      simpleExplanation: SIMPLE_EXPLANATION[classification],
      recommendedAction: RECOMMENDED_ACTION[classification],
    });
  }

  for (const item of zeroItems) {
    summary.C.count += 1;
    classified.push({
      ...item,
      contributionPercentage: 0,
      cumulativePercentage: totalValue > 0 ? 100 : 0,
      classification: "C",
      managementPriority: MANAGEMENT_PRIORITY.C,
      simpleExplanation: SIMPLE_EXPLANATION.C,
      recommendedAction: RECOMMENDED_ACTION.C,
    });
  }

  return {
    algorithmName: PERMANENT_ALGORITHM_CONFIG.abc.name,
    algorithmVersion: PERMANENT_ALGORITHM_CONFIG.version,
    totalValue: roundTo(totalValue, 2),
    thresholdA,
    thresholdB,
    thresholdC,
    items: classified,
    summary,
    explanation: {
      algorithmName: PERMANENT_ALGORITHM_CONFIG.abc.name,
      algorithmVersion: PERMANENT_ALGORITHM_CONFIG.version,
      calculationResult: `Kelas A: ${summary.A.count} produk (${summary.A.valueShare}% omzet) · Kelas B: ${summary.B.count} produk · Kelas C: ${summary.C.count} produk`,
      inputDataUsed: `${items.length} produk aktif dengan total nilai penjualan Rp ${Math.round(totalValue).toLocaleString("id-ID")} (batas tetap 80% / 95% / 100%)`,
      simpleExplanation:
        "Klasifikasi ABC membantu Anda melihat produk mana yang paling besar menghasilkan uang agar waktu dan modal belanja lebih tepat sasaran.",
      rationale:
        "Sebagian kecil produk (Kelas A) biasanya menghasilkan porsi omzet terbesar sehingga harus diprioritaskan pengawasannya.",
      recommendedAction:
        "Fokuskan modal restock terlebih dahulu pada produk Kelas A, kelola Kelas B secara berkala, dan jaga stok Kelas C tetap ramping.",
    },
  };
}
