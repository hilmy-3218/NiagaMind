"use client";

import * as React from "react";
import { ArrowDownUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ModalDialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { formatCurrency, formatDateTime } from "@/utils/format";

interface InventoryPayload {
  summary: {
    totalSkus: number;
    totalUnits: number;
    lowStockCount: number;
    outOfStockCount: number;
    totalInventoryValue: number;
  };
  products: Array<{
    id: string;
    name: string;
    sku: string;
    stock: number;
    minStock: number;
    isLowStock: boolean;
    category: { name: string };
  }>;
  movements: Array<{
    id: string;
    type: string;
    quantity: number;
    stockBefore: number;
    stockAfter: number;
    reason: string | null;
    createdAt: string;
    product: { name: string; sku: string };
  }>;
}

export default function InventoryPage() {
  const { notify } = useToast();
  const [data, setData] = React.useState<InventoryPayload | null>(null);
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState({
    productId: "",
    type: "IN" as "IN" | "OUT" | "ADJUSTMENT" | "RETURN",
    quantity: 1,
    reason: "",
  });

  const load = React.useCallback(async () => {
    const res = await fetch("/api/inventory");
    const json = (await res.json()) as { success: boolean; data?: InventoryPayload };
    if (json.success && json.data) {
      setData(json.data);
      if (!form.productId && json.data.products[0]) {
        setForm((prev) => ({ ...prev, productId: json.data!.products[0]!.id }));
      }
    }
  }, [form.productId]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/inventory/adjust", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const json = (await res.json()) as { success: boolean; error?: string };
    if (!res.ok || !json.success) {
      notify(json.error ?? "Gagal memproses perubahan stok.", "error");
      return;
    }
    notify("Pergerakan stok berhasil dicatat dalam audit trail.");
    setOpen(false);
    setForm((prev) => ({ ...prev, quantity: 1, reason: "" }));
    void load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manajemen Persediaan</h1>
          <p className="text-sm text-slate-500">Monitoring stok real-time, penyesuaian stok, dan audit trail.</p>
        </div>
        <Button onClick={() => setOpen(true)}>
          <ArrowDownUp className="h-4 w-4" /> Catat Stok Masuk / Keluar
        </Button>
      </div>

      {data && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card><CardContent className="p-5"><p className="text-xs text-slate-500">Total SKU</p><p className="mt-1 text-2xl font-bold">{data.summary.totalSkus}</p></CardContent></Card>
            <Card><CardContent className="p-5"><p className="text-xs text-slate-500">Total Unit Tersedia</p><p className="mt-1 text-2xl font-bold">{data.summary.totalUnits}</p></CardContent></Card>
            <Card><CardContent className="p-5"><p className="text-xs text-slate-500">Peringatan Stok Minimum</p><p className="mt-1 text-2xl font-bold text-amber-600">{data.summary.lowStockCount}</p></CardContent></Card>
            <Card><CardContent className="p-5"><p className="text-xs text-slate-500">Nilai Persediaan (HPP)</p><p className="mt-1 text-2xl font-bold text-emerald-700">{formatCurrency(data.summary.totalInventoryValue)}</p></CardContent></Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Audit Trail Pergerakan Stok</CardTitle>
              <CardDescription>Setiap perubahan stok tercatat secara konsisten dengan saldo sebelum & sesudah</CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs text-slate-500">
                  <tr>
                    <th className="pb-2">Waktu</th>
                    <th className="pb-2">Produk</th>
                    <th className="pb-2">Tipe</th>
                    <th className="pb-2 text-right">Jumlah</th>
                    <th className="pb-2 text-right">Sebelum → Sesudah</th>
                    <th className="pb-2">Keterangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.movements.map((m) => (
                    <tr key={m.id}>
                      <td className="py-2.5 text-xs text-slate-500">{formatDateTime(m.createdAt)}</td>
                      <td className="py-2.5 font-medium">{m.product.name}</td>
                      <td className="py-2.5">
                        <Badge variant={m.type === "IN" || m.type === "PURCHASE" ? "success" : m.type === "SALE" || m.type === "OUT" ? "warning" : "neutral"}>
                          {m.type}
                        </Badge>
                      </td>
                      <td className="py-2.5 text-right font-semibold">{m.quantity}</td>
                      <td className="py-2.5 text-right text-xs text-slate-600">
                        {m.stockBefore} → <strong>{m.stockAfter}</strong>
                      </td>
                      <td className="py-2.5 text-xs text-slate-500">{m.reason ?? "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </>
      )}

      <ModalDialog open={open} onClose={() => setOpen(false)} title="Penyesuaian & Pergerakan Stok">
        <form onSubmit={handleAdjust} className="space-y-4">
          <div className="space-y-1">
            <Label>Produk</Label>
            <select
              required
              value={form.productId}
              onChange={(e) => setForm({ ...form, productId: e.target.value })}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
            >
              {data?.products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (Stok: {p.stock})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Jenis Pergerakan</Label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as typeof form.type })}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
              >
                <option value="IN">Stok Masuk (IN)</option>
                <option value="OUT">Stok Keluar (OUT)</option>
                <option value="ADJUSTMENT">Stock Opname (Set Nilai)</option>
                <option value="RETURN">Retur Pelanggan (RETURN)</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label>{form.type === "ADJUSTMENT" ? "Stok Fisik Baru" : "Jumlah Unit"}</Label>
              <Input
                type="number"
                min={1}
                required
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label>Alasan / Catatan Audit</Label>
            <Input
              required
              placeholder="Contoh: Restock dari pemasok / barang rusak / hasil opname"
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Batal</Button>
            <Button type="submit">Simpan Pergerakan</Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
