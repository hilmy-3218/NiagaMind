import { describe, expect, it } from "vitest";
import { calculateEOQ, calculateMovingAverage, calculateROP, generateRecommendations } from "@/algorithms";

describe("Permanent Rule-Based Recommendation Engine", () => {
  it("menghasilkan rekomendasi lengkap dengan 6 informasi wajib dan versi algoritma", () => {
    const ma = calculateMovingAverage(
      Array.from({ length: 14 }, (_, idx) => ({
        date: `2026-12-${String(idx + 1).padStart(2, "0")}`,
        quantity: idx < 7 ? 8 : 12,
      }))
    );
    const eoq = calculateEOQ(3650);
    const rop = calculateROP({ dailyDemand: 10, currentStock: 15, supplierLeadTimeDays: 3 });

    const recs = generateRecommendations([
      {
        productId: "p-1",
        productName: "Beras Premium 5kg",
        sku: "NM-BP-001",
        currentStock: 15,
        minStock: 15,
        totalSoldInWindow: 140,
        daysSinceLastSale: 0,
        movingAverage: ma,
        demandTrendPercentage: 50,
        eoq,
        rop,
        abcClass: "A",
        abcContributionPercentage: 62.5,
      },
    ]);

    const codes = recs.map((r) => r.ruleCode);
    expect(codes).toContain("RESTOCK_ROP");
    expect(codes).toContain("DEMAND_SURGE");
    expect(codes).toContain("ABC_CLASS_A");
    for (const r of recs) {
      expect(r.algorithmName.length).toBeGreaterThan(0);
      expect(r.algorithmVersion.length).toBeGreaterThan(0);
      expect(r.calculationResult.length).toBeGreaterThan(0);
      expect(r.inputDataUsed.length).toBeGreaterThan(0);
      expect(r.simpleExplanation.length).toBeGreaterThan(0);
      expect(r.rationale.length).toBeGreaterThan(0);
      expect(r.recommendedAction.length).toBeGreaterThan(0);
    }
  });
});
