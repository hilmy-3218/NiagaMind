import { AlgorithmType, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  PERMANENT_ALGORITHM_CONFIG,
  calculateABCAnalysis,
  calculateDemandTrendPercentage,
  calculateEOQ,
  calculateMovingAverage,
  calculateROP,
  generateRecommendations,
  type ProductAlgorithmSnapshot,
} from "@/algorithms";
import type { DailyDemandPoint } from "@/types";
import { toISODate } from "@/utils/format";

export interface AnalyticsFilterOptions {
  productId?: string;
  categoryId?: string;
  startDate?: string;
  endDate?: string;
  persistSnapshot?: boolean;
}

/**
 * Menjalankan seluruh algoritma permanen NiagaMind di sisi server
 * secara otomatis berdasarkan data bisnis aktual di PostgreSQL.
 */
export async function computeBusinessAnalytics(userId: string, filters: AnalyticsFilterOptions = {}) {
  const end = filters.endDate ? new Date(`${filters.endDate}T23:59:59.999Z`) : new Date();
  const start = filters.startDate
    ? new Date(`${filters.startDate}T00:00:00.000Z`)
    : new Date(end.getTime() - (PERMANENT_ALGORITHM_CONFIG.analysisWindowDays - 1) * 86400000);

  const [products, sales, recentPurchaseItems] = await Promise.all([
    prisma.product.findMany({
      where: {
        userId,
        deletedAt: null,
        ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
      },
      include: { category: { select: { id: true, name: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.sale.findMany({
      where: {
        userId,
        status: "COMPLETED",
        saleDate: { gte: start, lte: end },
      },
      include: { items: true },
      orderBy: { saleDate: "asc" },
    }),
    prisma.purchaseOrderItem.findMany({
      where: {
        purchaseOrder: {
          userId,
          status: { in: ["ORDERED", "RECEIVED"] },
        },
      },
      include: {
        purchaseOrder: {
          select: {
            orderDate: true,
            supplier: { select: { name: true, leadTimeDays: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  // Pemetaan lead time pemasok terbaru per produk (jika tersedia)
  const supplierLeadTimeByProduct = new Map<string, { leadTimeDays: number; supplierName: string }>();
  for (const poItem of recentPurchaseItems) {
    if (!supplierLeadTimeByProduct.has(poItem.productId)) {
      supplierLeadTimeByProduct.set(poItem.productId, {
        leadTimeDays: poItem.purchaseOrder.supplier.leadTimeDays,
        supplierName: poItem.purchaseOrder.supplier.name,
      });
    }
  }

  // Deret tanggal kontinu dari start s.d. end
  const dateKeys: string[] = [];
  const cursor = new Date(start);
  cursor.setUTCHours(0, 0, 0, 0);
  const endDay = new Date(end);
  endDay.setUTCHours(0, 0, 0, 0);
  while (cursor <= endDay) {
    dateKeys.push(toISODate(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  const windowDays = Math.max(1, dateKeys.length);

  const dailyByProduct = new Map<string, Map<string, number>>();
  const totalQtyByProduct = new Map<string, number>();
  const totalRevenueByProduct = new Map<string, number>();
  const lastSaleDateByProduct = new Map<string, Date>();

  const dailyRevenueMap = new Map<
    string,
    { revenue: number; profit: number; transactions: number; units: number }
  >();
  for (const d of dateKeys) {
    dailyRevenueMap.set(d, { revenue: 0, profit: 0, transactions: 0, units: 0 });
  }

  for (const sale of sales) {
    const dayKey = toISODate(sale.saleDate);
    const dayEntry = dailyRevenueMap.get(dayKey);
    if (dayEntry) {
      dayEntry.transactions += 1;
    }

    for (const item of sale.items) {
      const qty = item.quantity;
      const rev = Number(item.subtotal);
      const prof = Number(item.profit);

      if (dayEntry) {
        dayEntry.revenue += rev;
        dayEntry.profit += prof;
        dayEntry.units += qty;
      }

      if (!dailyByProduct.has(item.productId)) {
        dailyByProduct.set(item.productId, new Map<string, number>());
      }
      const pMap = dailyByProduct.get(item.productId)!;
      pMap.set(dayKey, (pMap.get(dayKey) ?? 0) + qty);

      totalQtyByProduct.set(item.productId, (totalQtyByProduct.get(item.productId) ?? 0) + qty);
      totalRevenueByProduct.set(item.productId, (totalRevenueByProduct.get(item.productId) ?? 0) + rev);

      const prevLast = lastSaleDateByProduct.get(item.productId);
      if (!prevLast || sale.saleDate > prevLast) {
        lastSaleDateByProduct.set(item.productId, sale.saleDate);
      }
    }
  }

  // 1. ABC Analysis (Permanen 80% / 95% / 100%)
  const abcInput = products.map((p) => ({
    productId: p.id,
    productName: p.name,
    sku: p.sku,
    categoryName: p.category.name,
    totalUnitsSold: totalQtyByProduct.get(p.id) ?? 0,
    totalValue: totalRevenueByProduct.get(p.id) ?? 0,
  }));

  const abcAnalysis = calculateABCAnalysis(abcInput);
  const abcLookup = new Map(abcAnalysis.items.map((item) => [item.productId, item]));

  // 2. Per-product Moving Average (7 hari permanen), EOQ (default biaya sistem), ROP (lead time pemasok/default + safety stock internal)
  const productMetrics = products.map((product) => {
    const pDayMap = dailyByProduct.get(product.id) ?? new Map<string, number>();
    const demandSeries: DailyDemandPoint[] = dateKeys.map((date) => ({
      date,
      quantity: pDayMap.get(date) ?? 0,
    }));

    const movingAverage = calculateMovingAverage(demandSeries);
    const trend = calculateDemandTrendPercentage(demandSeries);

    const totalSoldInWindow = totalQtyByProduct.get(product.id) ?? 0;
    const totalRevenueInWindow = totalRevenueByProduct.get(product.id) ?? 0;
    const dailyDemand = totalSoldInWindow / windowDays;
    const annualizedDemand = dailyDemand * 365;

    const eoq = calculateEOQ(annualizedDemand);
    const supplierInfo = supplierLeadTimeByProduct.get(product.id);

    const rop = calculateROP({
      dailyDemand,
      currentStock: product.stock,
      supplierLeadTimeDays: supplierInfo?.leadTimeDays ?? null,
      supplierName: supplierInfo?.supplierName ?? null,
    });

    const lastSale = lastSaleDateByProduct.get(product.id) ?? null;
    const daysSinceLastSale = lastSale
      ? Math.floor((end.getTime() - lastSale.getTime()) / 86400000)
      : null;

    const abcItem = abcLookup.get(product.id) ?? null;

    const snapshot: ProductAlgorithmSnapshot = {
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      currentStock: product.stock,
      minStock: product.minStock,
      totalSoldInWindow,
      daysSinceLastSale,
      movingAverage,
      demandTrendPercentage: trend.trendPercentage,
      eoq,
      rop,
      abcClass: abcItem?.classification ?? null,
      abcContributionPercentage: abcItem?.contributionPercentage ?? null,
    };

    return {
      productId: product.id,
      name: product.name,
      sku: product.sku,
      categoryName: product.category.name,
      stock: product.stock,
      minStock: product.minStock,
      purchasePrice: Number(product.purchasePrice),
      sellingPrice: Number(product.sellingPrice),
      totalSold: totalSoldInWindow,
      totalRevenue: totalRevenueInWindow,
      movingAverage,
      demandTrendPercentage: trend.trendPercentage,
      eoq,
      rop,
      abcClass: abcItem?.classification ?? "C",
      abcContributionPercentage: abcItem?.contributionPercentage ?? 0,
      snapshot,
    };
  });

  // 3. Rule-Based Recommendation Engine (Permanen)
  const recommendations = generateRecommendations(productMetrics.map((m) => m.snapshot));

  // Optional snapshot persistence into AlgorithmResult with version & inputData
  if (filters.persistSnapshot && productMetrics.length > 0) {
    const calculatedAt = new Date();
    const version = PERMANENT_ALGORITHM_CONFIG.version;
    const rows: Prisma.AlgorithmResultCreateManyInput[] = [];

    for (const m of productMetrics) {
      rows.push(
        {
          userId,
          productId: m.productId,
          algorithmType: AlgorithmType.MOVING_AVERAGE,
          algorithmVersion: version,
          calculatedValue: m.movingAverage.nextPeriodForecast,
          inputData: {
            windowDays,
            periodDays: PERMANENT_ALGORITHM_CONFIG.movingAverage.periodDays,
            totalSoldInWindow: m.totalSold,
          },
          metadata: { mae: m.movingAverage.mae, explanation: m.movingAverage.explanation },
          calculatedAt,
        },
        {
          userId,
          productId: m.productId,
          algorithmType: AlgorithmType.EOQ,
          algorithmVersion: version,
          calculatedValue: m.eoq.eoqUnits,
          inputData: {
            annualDemand: m.eoq.annualDemand,
            orderingCost: m.eoq.orderingCost,
            holdingCostPerUnit: m.eoq.holdingCostPerUnit,
            usesDefaultCostEstimate: true,
          },
          metadata: { orderCycleDays: m.eoq.orderCycleDays, explanation: m.eoq.explanation },
          calculatedAt,
        },
        {
          userId,
          productId: m.productId,
          algorithmType: AlgorithmType.ROP,
          algorithmVersion: version,
          calculatedValue: m.rop.ropUnits,
          categoryLabel: m.rop.urgency,
          inputData: {
            dailyDemand: m.rop.dailyDemand,
            leadTimeDays: m.rop.leadTimeDays,
            leadTimeSource: m.rop.leadTimeSource,
            safetyStock: m.rop.safetyStock,
            currentStock: m.stock,
          },
          metadata: { needsRestock: m.rop.needsRestock, explanation: m.rop.explanation },
          calculatedAt,
        },
        {
          userId,
          productId: m.productId,
          algorithmType: AlgorithmType.ABC,
          algorithmVersion: version,
          calculatedValue: m.abcContributionPercentage,
          categoryLabel: m.abcClass,
          inputData: {
            totalRevenue: m.totalRevenue,
            thresholdA: PERMANENT_ALGORITHM_CONFIG.abc.thresholdA,
            thresholdB: PERMANENT_ALGORITHM_CONFIG.abc.thresholdB,
          },
          metadata: { classification: m.abcClass },
          calculatedAt,
        }
      );
    }

    await prisma.algorithmResult.createMany({ data: rows });
  }

  const focusedProduct =
    (filters.productId
      ? productMetrics.find((m) => m.productId === filters.productId)
      : undefined) ??
    [...productMetrics].sort((a, b) => b.totalSold - a.totalSold)[0] ??
    null;

  const dailyTrend = dateKeys.map((date) => {
    const row = dailyRevenueMap.get(date) ?? { revenue: 0, profit: 0, transactions: 0, units: 0 };
    return {
      date,
      revenue: Math.round(row.revenue),
      profit: Math.round(row.profit),
      transactions: row.transactions,
      units: row.units,
    };
  });

  const bestSellers = [...productMetrics]
    .filter((p) => p.totalSold > 0)
    .sort((a, b) => b.totalSold - a.totalSold)
    .slice(0, 10)
    .map(({ snapshot: _s, ...rest }) => rest);

  const slowMovingProducts = productMetrics
    .filter((p) => p.totalSold === 0 && p.stock > 0)
    .map(({ snapshot: _s, ...rest }) => rest);

  return {
    algorithmMeta: {
      version: PERMANENT_ALGORITHM_CONFIG.version,
      movingAveragePeriodDays: PERMANENT_ALGORITHM_CONFIG.movingAverage.periodDays,
      eoqCostNotice: PERMANENT_ALGORITHM_CONFIG.eoq.costEstimationNotice,
      abcThresholds: {
        A: PERMANENT_ALGORITHM_CONFIG.abc.thresholdA,
        B: PERMANENT_ALGORITHM_CONFIG.abc.thresholdB,
        C: PERMANENT_ALGORITHM_CONFIG.abc.thresholdC,
      },
      calculatedAt: new Date().toISOString(),
    },
    dateRange: {
      startDate: toISODate(start),
      endDate: toISODate(end),
      days: windowDays,
    },
    dailyTrend,
    abcAnalysis,
    focusedMovingAverage: focusedProduct
      ? {
          productId: focusedProduct.productId,
          productName: focusedProduct.name,
          sku: focusedProduct.sku,
          result: focusedProduct.movingAverage,
        }
      : null,
    productMetrics: productMetrics.map(({ snapshot: _s, ...rest }) => rest),
    bestSellers,
    slowMovingProducts,
    recommendations,
  };
}
