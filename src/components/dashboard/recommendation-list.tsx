import type { BusinessRecommendation } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Calculator } from "lucide-react";

export function RecommendationList({ items }: { items: BusinessRecommendation[] }) {
  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
        Belum ada rekomendasi baru. Sistem akan otomatis menampilkan saran bisnis setelah data penjualan dan stok mencukupi.
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      {items.map((rec) => (
        <div
          key={rec.id}
          className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 transition-colors hover:bg-white"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-900">{rec.productName}</span>
              <span className="text-xs text-slate-400">({rec.sku})</span>
            </div>
            <Badge
              variant={
                rec.severity === "HIGH"
                  ? "danger"
                  : rec.severity === "MEDIUM"
                  ? "warning"
                  : "default"
              }
            >
              {rec.severity === "HIGH"
                ? "Segera Ditindaklanjuti"
                : rec.severity === "MEDIUM"
                ? "Perlu Perhatian"
                : "Prioritas Usaha"}
            </Badge>
          </div>

          <div className="mt-3 grid gap-2 text-xs text-slate-600 sm:grid-cols-2">
            <div className="rounded-lg bg-white p-2.5 border border-slate-100">
              <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                <Calculator className="h-3.5 w-3.5 text-emerald-600" />
                1. Nama Algoritma
              </p>
              <p className="mt-1">{rec.algorithmName} <span className="text-slate-400">(v{rec.algorithmVersion})</span></p>
            </div>
            <div className="rounded-lg bg-white p-2.5 border border-slate-100">
              <p className="font-semibold text-slate-800">2. Hasil Perhitungan</p>
              <p className="mt-1 font-medium text-emerald-700">{rec.calculationResult}</p>
            </div>
            <div className="rounded-lg bg-white p-2.5 border border-slate-100">
              <p className="font-semibold text-slate-800">3. Data yang Digunakan</p>
              <p className="mt-1">{rec.inputDataUsed}</p>
            </div>
            <div className="rounded-lg bg-white p-2.5 border border-slate-100">
              <p className="font-semibold text-slate-800">4. Penjelasan Sederhana</p>
              <p className="mt-1">{rec.simpleExplanation}</p>
            </div>
          </div>

          <div className="mt-2 space-y-1.5 text-xs">
            <p className="text-slate-600">
              <strong className="text-slate-800">5. Alasan Rekomendasi:</strong> {rec.rationale}
            </p>
            <p className="rounded-lg bg-emerald-50 px-3 py-2 font-medium text-emerald-900">
              <strong>6. Tindakan yang Disarankan:</strong> {rec.recommendedAction}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
