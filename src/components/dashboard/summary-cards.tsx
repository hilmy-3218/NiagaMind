import { AlertTriangle, DollarSign, Package, ShoppingBag, TrendingUp } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency, formatNumber } from "@/utils/format";

interface SummaryCardsProps {
  kpis: {
    totalProducts: number;
    totalTransactions: number;
    totalRevenue: number;
    estimatedGrossProfit: number;
    lowStockCount: number;
  };
}

export function SummaryCards({ kpis }: SummaryCardsProps) {
  const cards = [
    {
      label: "Total Omzet",
      value: formatCurrency(kpis.totalRevenue),
      icon: DollarSign,
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Estimasi Laba Kotor",
      value: formatCurrency(kpis.estimatedGrossProfit),
      icon: TrendingUp,
      color: "bg-teal-50 text-teal-600",
    },
    {
      label: "Total Transaksi",
      value: formatNumber(kpis.totalTransactions),
      icon: ShoppingBag,
      color: "bg-sky-50 text-sky-600",
    },
    {
      label: "Total Produk Aktif",
      value: formatNumber(kpis.totalProducts),
      icon: Package,
      color: "bg-indigo-50 text-indigo-600",
    },
    {
      label: "Stok Rendah",
      value: formatNumber(kpis.lowStockCount),
      icon: AlertTriangle,
      color: kpis.lowStockCount > 0 ? "bg-amber-50 text-amber-600" : "bg-slate-100 text-slate-500",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <Card key={c.label}>
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-xs font-medium text-slate-500">{c.label}</p>
                <p className="mt-1.5 text-xl font-bold text-slate-900">{c.value}</p>
              </div>
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${c.color}`}>
                <Icon className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
