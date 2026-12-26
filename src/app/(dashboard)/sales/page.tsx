"use client";

import * as React from "react";
import { Plus, Trash2, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ModalDialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { formatCurrency, formatDateTime } from "@/utils/format";

interface ProductOpt {
  id: string;
  name: string;
  sku: string;
  sellingPrice: number;
  purchasePrice: number;
  stock: number;
}

interface SaleRow {
  id: string;
  invoiceNumber: string;
  saleDate: string;
  totalAmount: number;
  totalCost: number;
  grossProfit: number;
  status: string;
  paymentMethod: string;
  notes: string | null;
  items: Array<{
    id: string;
    quantity: number;
    unitPrice: number;
    subtotal: number;
    profit: number;
    product: { name: string; sku: string };
  }>;
}

export default function SalesPage() {
  const { notify } = useToast();
  const [sales, setSales] = React.useState<SaleRow[]>([]);
  const [products, setProducts] = React.useState<ProductOpt[]>([]);
  const [cart, setCart] = React.useState<Array<{ productId: string; quantity: number }>>([]);
  const [paymentMethod, setPaymentMethod] = React.useState<"CASH" | "TRANSFER" | "QRIS" | "DEBIT">("CASH");
  const [notes, setNotes] = React.useState("");
  const [selectedSale, setSelectedSale] = React.useState<SaleRow | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const load = React.useCallback(async () => {
    const [sRes, pRes] = await Promise.all([
      fetch("/api/sales?limit=25"),
      fetch("/api/products?limit=100"),
    ]);
    const sJson = (await sRes.json()) as { success: boolean; data?: { items: SaleRow[] } };
    const pJson = (await pRes.json()) as { success: boolean; data?: { items: ProductOpt[] } };
    if (sJson.success && sJson.data) setSales(sJson.data.items);
    if (pJson.success && pJson.data) setProducts(pJson.data.items);
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const addCartLine = () => {
    const firstAvailable = products.find((p) => p.stock > 0);
    if (!firstAvailable) {
      notify("Tidak ada produk dengan stok tersedia.", "error");
      return;
    }
    setCart((prev) => [...prev, { productId: firstAvailable.id, quantity: 1 }]);
  };

  const productMap = React.useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  const totals = cart.reduce(
    (acc, line) => {
      const p = productMap.get(line.productId);
      if (!p) return acc;
      const sub = p.sellingPrice * line.quantity;
      const cost = p.purchasePrice * line.quantity;
      return {
        revenue: acc.revenue + sub,
        profit: acc.profit + (sub - cost),
      };
    },
    { revenue: 0, profit: 0 }
  );

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      notify("Tambahkan minimal 1 produk ke transaksi.", "error");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentMethod, notes, items: cart }),
      });
      const json = (await res.json()) as { success: boolean; error?: string };
      if (!res.ok || !json.success) {
        notify(json.error ?? "Transaksi penjualan gagal.", "error");
        return;
      }
      notify("Transaksi penjualan berhasil dicatat & stok berkurang secara atomik.");
      setCart([]);
      setNotes("");
      void load();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Manajemen Penjualan</h1>
        <p className="text-sm text-slate-500">
          Catat transaksi multi-produk dengan pengurangan stok atomik (PostgreSQL Transaction).
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Buat Transaksi Penjualan Baru</CardTitle>
            <CardDescription>Subtotal, total omzet, dan estimasi laba kotor dihitung otomatis</CardDescription>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={addCartLine}>
            <Plus className="h-4 w-4" /> Tambah Item
          </Button>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCheckout} className="space-y-4">
            {cart.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-400">
                Klik &quot;Tambah Item&quot; untuk menambahkan produk ke transaksi penjualan.
              </p>
            ) : (
              <div className="space-y-2.5">
                {cart.map((line, idx) => {
                  const prod = productMap.get(line.productId);
                  return (
                    <div key={idx} className="grid items-center gap-3 rounded-lg bg-slate-50 p-3 sm:grid-cols-12">
                      <div className="sm:col-span-6">
                        <select
                          value={line.productId}
                          onChange={(e) => {
                            const next = [...cart];
                            next[idx] = { ...line, productId: e.target.value };
                            setCart(next);
                          }}
                          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm"
                        >
                          {products.map((p) => (
                            <option key={p.id} value={p.id} disabled={p.stock <= 0}>
                              {p.name} — {formatCurrency(p.sellingPrice)} (Stok: {p.stock})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <Input
                          type="number"
                          min={1}
                          max={prod?.stock ?? 9999}
                          value={line.quantity}
                          onChange={(e) => {
                            const next = [...cart];
                            next[idx] = { ...line, quantity: Math.max(1, Number(e.target.value)) };
                            setCart(next);
                          }}
                        />
                      </div>
                      <div className="text-right text-sm font-semibold text-slate-800 sm:col-span-3">
                        {formatCurrency((prod?.sellingPrice ?? 0) * line.quantity)}
                      </div>
                      <div className="text-right sm:col-span-1">
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() => setCart(cart.filter((_, i) => i !== idx))}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="grid gap-3 border-t border-slate-200 pt-4 sm:grid-cols-3">
              <div className="space-y-1">
                <Label>Metode Pembayaran</Label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as typeof paymentMethod)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                >
                  <option value="CASH">Tunai (CASH)</option>
                  <option value="QRIS">QRIS</option>
                  <option value="TRANSFER">Transfer Bank</option>
                  <option value="DEBIT">Kartu Debit</option>
                </select>
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label>Catatan Transaksi (Opsional)</Label>
                <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Contoh: Pembeli grosir" />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-emerald-50 p-4">
              <div className="flex gap-6">
                <div>
                  <p className="text-xs text-emerald-700">Total Omzet</p>
                  <p className="text-lg font-bold text-emerald-900">{formatCurrency(totals.revenue)}</p>
                </div>
                <div>
                  <p className="text-xs text-emerald-700">Estimasi Laba Kotor</p>
                  <p className="text-lg font-bold text-teal-800">{formatCurrency(totals.profit)}</p>
                </div>
              </div>
              <Button type="submit" disabled={submitting || cart.length === 0}>
                {submitting ? "Menyimpan..." : "Simpan Transaksi"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Riwayat Transaksi Penjualan</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="pb-2">No. Invoice</th>
                <th className="pb-2">Tanggal</th>
                <th className="pb-2">Pembayaran</th>
                <th className="pb-2 text-right">Omzet</th>
                <th className="pb-2 text-right">Laba Kotor</th>
                <th className="pb-2 text-right">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sales.map((s) => (
                <tr key={s.id}>
                  <td className="py-2.5 font-semibold text-slate-800">{s.invoiceNumber}</td>
                  <td className="py-2.5 text-xs text-slate-500">{formatDateTime(s.saleDate)}</td>
                  <td className="py-2.5"><Badge variant="neutral">{s.paymentMethod}</Badge></td>
                  <td className="py-2.5 text-right font-semibold">{formatCurrency(s.totalAmount)}</td>
                  <td className="py-2.5 text-right text-emerald-700">{formatCurrency(s.grossProfit)}</td>
                  <td className="py-2.5 text-right">
                    <Button size="icon" variant="ghost" onClick={() => setSelectedSale(s)}>
                      <Eye className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <ModalDialog
        open={Boolean(selectedSale)}
        onClose={() => setSelectedSale(null)}
        title={`Detail Transaksi ${selectedSale?.invoiceNumber ?? ""}`}
        description={selectedSale ? formatDateTime(selectedSale.saleDate) : undefined}
      >
        {selectedSale && (
          <div className="space-y-3 text-sm">
            <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
              {selectedSale.items.map((it) => (
                <div key={it.id} className="flex justify-between p-3">
                  <div>
                    <p className="font-medium text-slate-800">{it.product.name}</p>
                    <p className="text-xs text-slate-400">
                      {it.quantity} × {formatCurrency(it.unitPrice)}
                    </p>
                  </div>
                  <p className="font-semibold">{formatCurrency(it.subtotal)}</p>
                </div>
              ))}
            </div>
            <div className="flex justify-between font-bold text-slate-900">
              <span>Total Omzet</span>
              <span>{formatCurrency(selectedSale.totalAmount)}</span>
            </div>
            <div className="flex justify-between text-emerald-700">
              <span>Laba Kotor</span>
              <span>{formatCurrency(selectedSale.grossProfit)}</span>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
