import { PERMANENT_ALGORITHM_CONFIG } from "@/algorithms/config";
import type { EOQResult } from "@/types";

function roundTo(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Economic Order Quantity (EOQ) — Permanent System Configuration
 *
 * Rumus:
 *   EOQ = √((2 × D × S) / H)
 *
 * D = Permintaan tahunan otomatis dari riwayat penjualan (unit/tahun)
 * S = Estimasi biaya pemesanan default sistem (Rp 50.000/pesan)
 * H = Estimasi biaya penyimpanan default sistem (Rp 2.500/unit/tahun)
 */
export function calculateEOQ(annualDemand: number): EOQResult {
  const orderingCost = PERMANENT_ALGORITHM_CONFIG.eoq.defaultOrderingCost;
  const holdingCostPerUnit = PERMANENT_ALGORITHM_CONFIG.eoq.defaultHoldingCostPerUnit;
  const costEstimationNotice = PERMANENT_ALGORITHM_CONFIG.eoq.costEstimationNotice;

  if (annualDemand <= 0) {
    return {
      algorithmName: PERMANENT_ALGORITHM_CONFIG.eoq.name,
      algorithmVersion: PERMANENT_ALGORITHM_CONFIG.version,
      isValid: false,
      reason: "Belum ada riwayat penjualan yang cukup untuk menghitung jumlah pemesanan optimal.",
      usesDefaultCostEstimate: true,
      costEstimationNotice,
      annualDemand: 0,
      orderingCost,
      holdingCostPerUnit,
      eoqExact: 0,
      eoqUnits: 0,
      expectedOrdersPerYear: 0,
      orderCycleDays: 0,
      annualOrderingCost: 0,
      annualHoldingCost: 0,
      totalInventoryCost: 0,
      explanation: {
        algorithmName: PERMANENT_ALGORITHM_CONFIG.eoq.name,
        algorithmVersion: PERMANENT_ALGORITHM_CONFIG.version,
        calculationResult: "Belum dapat dihitung (permintaan tahunan = 0 unit)",
        inputDataUsed: "Riwayat penjualan = 0 unit; estimasi biaya pesan & simpan default sistem",
        simpleExplanation:
          "Sistem belum dapat menentukan jumlah belanja optimal karena produk ini belum memiliki catatan penjualan.",
        rationale:
          "Perhitungan jumlah pembelian optimal membutuhkan data penjualan historis agar tidak menimbulkan penumpukan barang.",
        recommendedAction:
          "Tunggu hingga ada data penjualan aktual atau lakukan evaluasi pemasaran produk sebelum memesan ulang.",
      },
    };
  }

  const eoqExact = Math.sqrt((2 * annualDemand * orderingCost) / holdingCostPerUnit);
  const eoqUnits = Math.max(1, Math.ceil(eoqExact));
  const expectedOrdersPerYear = roundTo(annualDemand / eoqUnits, 2);
  const orderCycleDays = expectedOrdersPerYear > 0 ? roundTo(365 / expectedOrdersPerYear, 1) : 0;
  const annualOrderingCost = roundTo((annualDemand / eoqUnits) * orderingCost, 2);
  const annualHoldingCost = roundTo((eoqUnits / 2) * holdingCostPerUnit, 2);
  const totalInventoryCost = roundTo(annualOrderingCost + annualHoldingCost, 2);

  return {
    algorithmName: PERMANENT_ALGORITHM_CONFIG.eoq.name,
    algorithmVersion: PERMANENT_ALGORITHM_CONFIG.version,
    isValid: true,
    usesDefaultCostEstimate: true,
    costEstimationNotice,
    annualDemand: roundTo(annualDemand, 2),
    orderingCost,
    holdingCostPerUnit,
    eoqExact: roundTo(eoqExact, 2),
    eoqUnits,
    expectedOrdersPerYear,
    orderCycleDays,
    annualOrderingCost,
    annualHoldingCost,
    totalInventoryCost,
    explanation: {
      algorithmName: PERMANENT_ALGORITHM_CONFIG.eoq.name,
      algorithmVersion: PERMANENT_ALGORITHM_CONFIG.version,
      calculationResult: `${eoqUnits} unit per kali pesan (siklus sekitar setiap ${orderCycleDays} hari)`,
      inputDataUsed: `Estimasi permintaan tahunan ${roundTo(annualDemand, 0)} unit + estimasi biaya default sistem (S = Rp 50.000, H = Rp 2.500/unit/thn)`,
      simpleExplanation: `Jumlah belanja paling hemat setiap kali Anda memesan ke pemasok adalah sekitar ${eoqUnits} unit.`,
      rationale:
        "Membeli terlalu sedikit membuat ongkos kirim/pesan sering keluar, sedangkan membeli terlalu banyak mengendapkan modal dan ruang gudang. Estimasi ini menggunakan biaya default sistem.",
      recommendedAction: `Gunakan angka ${eoqUnits} unit sebagai acuan jumlah pembelian saat stok mendekati batas pesan ulang.`,
    },
  };
}
