import { NextResponse } from "next/server";
import { requireAuthUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { fail, handleApiError } from "@/lib/api-response";
import { computeBusinessAnalytics } from "@/services/analytics.service";
import { buildCsv } from "@/utils/csv";

export async function GET(request: Request) {
  try {
    const user = await requireAuthUser();
    if (!user) return fail("Tidak terautentikasi.", 401);

    const rate = checkRateLimit(`export:${user.id}`, 15, 60_000);
    if (!rate.allowed) {
      return fail(`Batas unduhan tercapai. Coba lagi dalam ${rate.retryAfterSeconds} detik.`, 429);
    }

    const { searchParams } = new URL(request.url);
    const reportType = searchParams.get("type") ?? "inventory";
    const startDate = searchParams.get("startDate") ?? undefined;
    const endDate = searchParams.get("endDate") ?? undefined;
    const categoryId = searchParams.get("categoryId") ?? undefined;

    const analytics = await computeBusinessAnalytics(user.id, {
      startDate,
      endDate,
      categoryId,
    });

    let csvContent = "";
    let filename = `niagamind-${reportType}.csv`;

    if (reportType === "sales") {
      csvContent = buildCsv(
        ["Tanggal", "Jumlah Transaksi", "Unit Terjual", "Omzet (Rp)", "Laba Kotor (Rp)"],
        analytics.dailyTrend.map((d) => [d.date, d.transactions, d.units, d.revenue, d.profit])
      );
      filename = `niagamind-laporan-penjualan-${analytics.dateRange.startDate}.csv`;
    } else if (reportType === "abc") {
      csvContent = buildCsv(
        ["SKU", "Nama Produk", "Kategori", "Unit Terjual", "Nilai Penjualan (Rp)", "Kontribusi (%)", "Kumulatif (%)", "Kelas ABC", "Prioritas"],
        analytics.abcAnalysis.items.map((i) => [
          i.sku,
          i.productName,
          i.categoryName,
          i.totalUnitsSold,
          i.totalValue,
          i.contributionPercentage,
          i.cumulativePercentage,
          i.classification,
          i.managementPriority,
        ])
      );
      filename = `niagamind-abc-analysis-${analytics.dateRange.startDate}.csv`;
    } else {
      csvContent = buildCsv(
        ["SKU", "Nama Produk", "Kategori", "Stok", "Stok Min", "ROP", "EOQ Optimal", "Forecast Harian", "Kelas ABC", "Status Restock"],
        analytics.productMetrics.map((m) => [
          m.sku,
          m.name,
          m.categoryName,
          m.stock,
          m.minStock,
          m.rop.ropUnits,
          m.eoq.isValid ? m.eoq.eoqUnits : 0,
          m.movingAverage.nextPeriodForecast,
          m.abcClass,
          m.rop.needsRestock ? "PERLU RESTOCK" : "AMAN",
        ])
      );
      filename = `niagamind-laporan-persediaan-${analytics.dateRange.startDate}.csv`;
    }

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
