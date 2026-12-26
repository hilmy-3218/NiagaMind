import { prisma } from "@/lib/prisma";
import { computeBusinessAnalytics } from "@/services/analytics.service";

export async function getDashboardData(userId: string) {
  const [
    totalProducts,
    salesAgg,
    lowStockProducts,
    recentSales,
    analytics,
  ] = await Promise.all([
    prisma.product.count({ where: { userId, deletedAt: null } }),
    prisma.sale.aggregate({
      where: { userId, status: "COMPLETED" },
      _count: { id: true },
      _sum: { totalAmount: true, grossProfit: true },
    }),
    prisma.product.findMany({
      where: { userId, deletedAt: null },
      include: { category: { select: { name: true } } },
      orderBy: { stock: "asc" },
    }),
    prisma.sale.findMany({
      where: { userId },
      include: {
        items: {
          include: { product: { select: { name: true, sku: true } } },
        },
      },
      orderBy: { saleDate: "desc" },
      take: 8,
    }),
    computeBusinessAnalytics(userId),
  ]);

  const lowStockList = lowStockProducts
    .filter((p) => p.stock <= p.minStock)
    .map((p) => ({
      id: p.id,
      name: p.name,
      sku: p.sku,
      categoryName: p.category.name,
      stock: p.stock,
      minStock: p.minStock,
    }));

  const healthyCount = lowStockProducts.filter((p) => p.stock > p.minStock).length;
  const outOfStockCount = lowStockProducts.filter((p) => p.stock === 0).length;

  // Weekly & Monthly aggregation from dailyTrend
  const weeklyMap = new Map<string, { label: string; revenue: number; profit: number; transactions: number }>();
  const monthlyMap = new Map<string, { label: string; revenue: number; profit: number; transactions: number }>();

  for (const d of analytics.dailyTrend) {
    const dt = new Date(`${d.date}T00:00:00Z`);
    const weekStart = new Date(dt);
    weekStart.setUTCDate(dt.getUTCDate() - dt.getUTCDay());
    const weekKey = weekStart.toISOString().slice(0, 10);
    const w = weeklyMap.get(weekKey) ?? { label: `Minggu ${weekKey}`, revenue: 0, profit: 0, transactions: 0 };
    w.revenue += d.revenue;
    w.profit += d.profit;
    w.transactions += d.transactions;
    weeklyMap.set(weekKey, w);

    const monthKey = d.date.slice(0, 7);
    const m = monthlyMap.get(monthKey) ?? { label: monthKey, revenue: 0, profit: 0, transactions: 0 };
    m.revenue += d.revenue;
    m.profit += d.profit;
    m.transactions += d.transactions;
    monthlyMap.set(monthKey, m);
  }

  return {
    kpis: {
      totalProducts,
      totalTransactions: salesAgg._count.id,
      totalRevenue: Number(salesAgg._sum.totalAmount ?? 0),
      estimatedGrossProfit: Number(salesAgg._sum.grossProfit ?? 0),
      lowStockCount: lowStockList.length,
    },
    inventorySummary: {
      healthy: healthyCount,
      lowStock: lowStockList.length - outOfStockCount,
      outOfStock: outOfStockCount,
    },
    lowStockProducts: lowStockList.slice(0, 8),
    bestSellers: analytics.bestSellers.slice(0, 5),
    charts: {
      daily: analytics.dailyTrend,
      weekly: Array.from(weeklyMap.values()),
      monthly: Array.from(monthlyMap.values()),
    },
    recentTransactions: recentSales.map((s) => ({
      id: s.id,
      invoiceNumber: s.invoiceNumber,
      saleDate: s.saleDate,
      totalAmount: Number(s.totalAmount),
      grossProfit: Number(s.grossProfit),
      status: s.status,
      paymentMethod: s.paymentMethod,
      itemCount: s.items.reduce((acc, i) => acc + i.quantity, 0),
    })),
    recommendations: analytics.recommendations.slice(0, 10),
  };
}
