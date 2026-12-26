import { describe, expect, it } from "vitest";
import { PERMANENT_ALGORITHM_CONFIG, calculateEOQ } from "@/algorithms";

describe("Permanent EOQ Algorithm (Default System Cost Estimates)", () => {
  it("menghitung EOQ dengan estimasi biaya default sistem dan menandai usesDefaultCostEstimate", () => {
    // D = 1000, S = 50000, H = 2500 -> sqrt(2*1000*50000 / 2500) = 200
    const res = calculateEOQ(1000);
    expect(res.isValid).toBe(true);
    expect(res.algorithmVersion).toBe(PERMANENT_ALGORITHM_CONFIG.version);
    expect(res.usesDefaultCostEstimate).toBe(true);
    expect(res.costEstimationNotice.toLowerCase()).toContain("estimasi biaya");
    expect(res.eoqUnits).toBe(200);
    expect(res.explanation.recommendedAction).toContain("200");
  });

  it("menangani permintaan tahunan 0 secara aman", () => {
    const res = calculateEOQ(0);
    expect(res.isValid).toBe(false);
    expect(res.eoqUnits).toBe(0);
  });
});
