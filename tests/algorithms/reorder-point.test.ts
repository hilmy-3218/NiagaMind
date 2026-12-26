import { describe, expect, it } from "vitest";
import { calculateInternalSafetyStock, calculateROP } from "@/algorithms";

describe("Permanent Reorder Point (ROP) & Internal Safety Stock Policy", () => {
  it("menghitung safety stock internal otomatis dan menggunakan lead time pemasok jika tersedia", () => {
    // dailyDemand = 8 -> safetyStock = max(5, ceil(8 * 2)) = 16
    // leadTimeDays = 4 (from supplier) -> ROP = 8 * 4 + 16 = 48
    expect(calculateInternalSafetyStock(8)).toBe(16);

    const res = calculateROP({
      dailyDemand: 8,
      currentStock: 30,
      supplierLeadTimeDays: 4,
      supplierName: "PT Distribusi Pangan Jaya",
    });

    expect(res.leadTimeSource).toBe("SUPPLIER");
    expect(res.safetyStock).toBe(16);
    expect(res.ropUnits).toBe(48);
    expect(res.needsRestock).toBe(true);
  });

  it("menggunakan default lead time 3 hari jika belum ada data pemasok", () => {
    // dailyDemand = 2 -> safetyStock = max(5, ceil(4)) = 5
    // leadTimeDays = 3 -> ROP = 2 * 3 + 5 = 11
    const res = calculateROP({ dailyDemand: 2, currentStock: 25 });
    expect(res.leadTimeSource).toBe("SYSTEM_DEFAULT");
    expect(res.leadTimeDays).toBe(3);
    expect(res.safetyStock).toBe(5);
    expect(res.ropUnits).toBe(11);
    expect(res.needsRestock).toBe(false);
  });
});
