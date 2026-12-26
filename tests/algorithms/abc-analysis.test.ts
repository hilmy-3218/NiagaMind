import { describe, expect, it } from "vitest";
import { calculateABCAnalysis } from "@/algorithms";

describe("Permanent ABC Analysis (80% / 95% / 100%)", () => {
  it("mengelompokkan produk secara otomatis dengan ambang permanen 80/95/100", () => {
    const res = calculateABCAnalysis([
      { productId: "1", productName: "Beras", sku: "A1", categoryName: "Pokok", totalUnitsSold: 100, totalValue: 7500000 },
      { productId: "2", productName: "Minyak", sku: "A2", categoryName: "Pokok", totalUnitsSold: 50, totalValue: 1800000 },
      { productId: "3", productName: "Gula", sku: "B1", categoryName: "Pokok", totalUnitsSold: 20, totalValue: 500000 },
      { productId: "4", productName: "Garam", sku: "C1", categoryName: "Bumbu", totalUnitsSold: 10, totalValue: 200000 },
    ]);

    expect(res.thresholdA).toBe(80);
    expect(res.thresholdB).toBe(95);
    expect(res.thresholdC).toBe(100);
    expect(res.items[0]?.classification).toBe("A");
    expect(res.items[1]?.classification).toBe("A");
    expect(res.items[2]?.classification).toBe("B");
    expect(res.items[3]?.classification).toBe("C");
  });
});
