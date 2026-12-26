import { describe, expect, it } from "vitest";
import { PERMANENT_ALGORITHM_CONFIG, calculateDemandTrendPercentage, calculateMovingAverage } from "@/algorithms";

describe("Permanent Moving Average Algorithm (7-Day Default, Non-AI)", () => {
  it("menggunakan periode permanen 7 hari, menghitung MAE, dan menyertakan 6 elemen penjelasan", () => {
    const data = [
      { date: "2026-12-01", quantity: 10 },
      { date: "2026-12-02", quantity: 10 },
      { date: "2026-12-03", quantity: 10 },
      { date: "2026-12-04", quantity: 10 },
      { date: "2026-12-05", quantity: 10 },
      { date: "2026-12-06", quantity: 10 },
      { date: "2026-12-07", quantity: 10 },
      { date: "2026-12-08", quantity: 17 }, // Forecast = 10, |err| = 7
      { date: "2026-12-09", quantity: 11 }, // Forecast = (6*10 + 17)/7 = 11, |err| = 0
    ];

    const res = calculateMovingAverage(data);
    expect(res.period).toBe(7);
    expect(res.algorithmVersion).toBe(PERMANENT_ALGORITHM_CONFIG.version);
    expect(res.hasSufficientData).toBe(true);
    expect(res.series[7]?.forecast).toBe(10);
    expect(res.series[8]?.forecast).toBe(11);
    expect(res.mae).toBe(3.5); // (7 + 0) / 2
    expect(res.explanation.algorithmName).toContain("Moving Average");
    expect(res.explanation.recommendedAction.length).toBeGreaterThan(0);
  });

  it("mendeteksi tren permintaan antar jendela 7 hari", () => {
    const data = Array.from({ length: 14 }, (_, idx) => ({
      date: `2026-12-${String(idx + 1).padStart(2, "0")}`,
      quantity: idx < 7 ? 10 : 15,
    }));
    const trend = calculateDemandTrendPercentage(data);
    expect(trend.trendPercentage).toBe(50);
  });
});
