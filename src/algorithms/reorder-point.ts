import { PERMANENT_ALGORITHM_CONFIG } from "@/algorithms/config";
import type { ROPResult, ROPUrgency } from "@/types";

function roundTo(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Kebijakan Internal Safety Stock NiagaMind (Permanen)
 * Safety Stock = max(5 unit, ceil(dailyDemand × 2 hari))
 */
export function calculateInternalSafetyStock(dailyDemand: number): number {
  const safeDemand = Math.max(0, dailyDemand);
  return Math.max(
    PERMANENT_ALGORITHM_CONFIG.rop.minSafetyStockUnits,
    Math.ceil(safeDemand * PERMANENT_ALGORITHM_CONFIG.rop.safetyStockCoverageDays)
  );
}

export interface PermanentROPInput {
  dailyDemand: number;
  currentStock: number;
  supplierLeadTimeDays?: number | null;
  supplierName?: string | null;
}

/**
 * Reorder Point (ROP) — Permanent System Configuration
 *
 * Rumus:
 *   ROP = (Daily Demand × Lead Time) + Safety Stock
 *
 * - Lead Time: otomatis diambil dari data pemasok produk jika tersedia, atau default sistem (3 hari).
 * - Safety Stock: dihitung otomatis dengan kebijakan internal sistem (cadangan 2 hari permintaan, min. 5 unit).
 */
export function calculateROP(input: PermanentROPInput): ROPResult {
  const dailyDemand = Math.max(0, input.dailyDemand);
  const hasSupplierLeadTime =
    typeof input.supplierLeadTimeDays === "number" && input.supplierLeadTimeDays >= 1;
  const leadTimeDays = hasSupplierLeadTime
    ? Math.round(input.supplierLeadTimeDays!)
    : PERMANENT_ALGORITHM_CONFIG.rop.defaultLeadTimeDays;
  const leadTimeSource = hasSupplierLeadTime ? "SUPPLIER" : "SYSTEM_DEFAULT";
  const safetyStock = calculateInternalSafetyStock(dailyDemand);
  const currentStock = Math.max(0, Math.round(input.currentStock));

  const ropExact = roundTo(dailyDemand * leadTimeDays + safetyStock, 2);
  const ropUnits = Math.ceil(ropExact);
  const needsRestock = currentStock <= ropUnits;
  const deficitUnits = needsRestock ? Math.max(0, ropUnits - currentStock) : 0;
  const daysUntilStockout = dailyDemand > 0 ? roundTo(currentStock / dailyDemand, 1) : null;

  let urgency: ROPUrgency = "SAFE";
  if (currentStock === 0 || currentStock <= safetyStock) {
    urgency = "CRITICAL";
  } else if (needsRestock) {
    urgency = "WARNING";
  }

  const safetyStockPolicy = `Cadangan otomatis ${PERMANENT_ALGORITHM_CONFIG.rop.safetyStockCoverageDays} hari permintaan (minimal ${PERMANENT_ALGORITHM_CONFIG.rop.minSafetyStockUnits} unit)`;

  return {
    algorithmName: PERMANENT_ALGORITHM_CONFIG.rop.name,
    algorithmVersion: PERMANENT_ALGORITHM_CONFIG.version,
    dailyDemand: roundTo(dailyDemand, 2),
    leadTimeDays,
    leadTimeSource,
    supplierName: hasSupplierLeadTime ? (input.supplierName ?? null) : null,
    safetyStock,
    safetyStockPolicy,
    currentStock,
    ropExact,
    ropUnits,
    needsRestock,
    deficitUnits,
    daysUntilStockout,
    urgency,
    explanation: {
      algorithmName: PERMANENT_ALGORITHM_CONFIG.rop.name,
      algorithmVersion: PERMANENT_ALGORITHM_CONFIG.version,
      calculationResult: `Batas pesan ulang (ROP) = ${ropUnits} unit | Stok saat ini = ${currentStock} unit`,
      inputDataUsed: `Penjualan rata-rata ${roundTo(dailyDemand, 2)} unit/hari, waktu kirim ${leadTimeDays} hari (${leadTimeSource === "SUPPLIER" ? `data pemasok ${input.supplierName ?? ""}` : "default sistem"}), stok pengaman otomatis ${safetyStock} unit`,
      simpleExplanation: needsRestock
        ? `Stok saat ini (${currentStock} unit) sudah menyentuh atau di bawah batas aman pemesanan ulang (${ropUnits} unit).`
        : `Stok saat ini (${currentStock} unit) masih aman di atas batas pemesanan ulang (${ropUnits} unit).`,
      rationale:
        daysUntilStockout !== null
          ? `Dengan laju penjualan saat ini, stok diperkirakan cukup untuk ${daysUntilStockout} hari, sementara pengiriman pemasok membutuhkan ${leadTimeDays} hari.`
          : "Stok dibandingkan terhadap cadangan pengaman internal agar toko tidak kehabisan barang saat menunggu pengiriman.",
      recommendedAction: needsRestock
        ? "Segera lakukan pemesanan ulang ke pemasok agar barang tiba sebelum stok habis."
        : `Pantau stok secara berkala; lakukan pemesanan ulang ketika stok turun hingga ${ropUnits} unit.`,
    },
  };
}
