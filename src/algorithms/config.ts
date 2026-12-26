/**
 * PERMANENT ALGORITHM CONFIGURATION — NIAGAMIND
 *
 * Seluruh parameter di bawah ini ditetapkan secara permanen oleh developer
 * dan TIDAK dapat diubah melalui UI maupun API oleh pengguna.
 * Setiap perubahan rumus atau konstanta wajib menaikkan ALGORITHM_VERSION
 * dan disertai pengujian unit di tests/algorithms/.
 */
export const PERMANENT_ALGORITHM_CONFIG = Object.freeze({
  version: "2.0.0-permanent",
  analysisWindowDays: 30,
  movingAverage: Object.freeze({
    name: "Moving Average 7 Hari (Peramalan Statistik)",
    periodDays: 7 as const,
  }),
  eoq: Object.freeze({
    name: "Economic Order Quantity (EOQ)",
    defaultOrderingCost: 50_000, // Estimasi biaya pemesanan default sistem (Rp/pesan)
    defaultHoldingCostPerUnit: 2_500, // Estimasi biaya simpan default sistem (Rp/unit/tahun)
    costEstimationNotice:
      "Perhitungan menggunakan estimasi biaya pemesanan (Rp 50.000/pesan) dan biaya simpan (Rp 2.500/unit/tahun) default sistem, bukan biaya aktual perusahaan.",
  }),
  rop: Object.freeze({
    name: "Reorder Point (ROP)",
    defaultLeadTimeDays: 3, // Dipakai jika belum ada riwayat pemasok untuk produk
    safetyStockCoverageDays: 2, // Kebijakan internal: cadangan pengaman 2 hari permintaan
    minSafetyStockUnits: 5, // Batas minimum stok pengaman internal sistem
  }),
  abc: Object.freeze({
    name: "ABC Analysis (Klasifikasi Pareto)",
    thresholdA: 80 as const,
    thresholdB: 95 as const,
    thresholdC: 100 as const,
  }),
  recommendations: Object.freeze({
    name: "Rule-Based Decision Engine",
    slowMovingDays: 30,
    demandTrendThresholdPercent: 15,
  }),
});
