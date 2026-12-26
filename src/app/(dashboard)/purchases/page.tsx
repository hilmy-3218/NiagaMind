"use client";

import * as React from "react";
import { Plus, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ModalDialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { formatCurrency, formatDate } from "@/utils/format";

interface SupplierRow {
  id: string;
  name: string;
  contactName: string | null;
  phone: string | null;
  leadTimeDays: number;
}

interface PurchaseOrderRow {
  id: string;
  orderNumber: string;
  orderDate: string;
  status: "DRAFT" | "ORDERED" | "RECEIVED" | "CANCELLED";
  totalAmount: number;
  supplier: { name: string };
  items: Array<{ id: string; quantity: number; unitCost: number; product: { name: string } }>;
}

interface ProductOpt {
  id: string;
  name: string;
  purchasePrice: number;
}

export default function PurchasesPage() {
  const { notify } = useToast();
  const [suppliers, setSuppliers] = React.useState<SupplierRow[]>([]);
  const [orders, setOrders] = React.useState<PurchaseOrderRow[]>([]);
  const [products, setProducts] = React.useState<ProductOpt[]>([]);
  const [supOpen, setSupOpen] = React.useState(false);
  const [poOpen, setPoOpen] = React.useState(false);

  const [supForm, setSupForm] = React.useState({ name: "", contactName: "", phone: "", leadTimeDays: 3 });
  const [poForm, setPoForm] = React.useState({ supplierId: "", productId: "", quantity: 20, unitCost: 0, notes: "" });

  const load = React.useCallback(async () => {
    const [sRes, poRes, pRes] = await Promise.all([
      fetch("/api/suppliers"),
      fetch("/api/purchases"),
      fetch("/api/products?limit=100"),
    ]);
    const sJson = (await sRes.json()) as { success: boolean; data?: SupplierRow[] };
    const poJson = (await poRes.json()) as { success: boolean; data?: PurchaseOrderRow[] };
    const pJson = (await pRes.json()) as { success: boolean; data?: { items: ProductOpt[] } };

    if (sJson.success && sJson.data) setSuppliers(sJson.data);
    if (poJson.success && poJson.data) setOrders(poJson.data);
    if (pJson.success && pJson.data) setProducts(pJson.data.items);
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/suppliers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(supForm),
    });
    if (res.ok) {
      notify("Pemasok berhasil ditambahkan.");
      setSupOpen(false);
      setSupForm({ name: "", contactName: "", phone: "", leadTimeDays: 3 });
      void load();
    } else {
      notify("Gagal menambahkan pemasok.", "error");
    }
  };

  const handleCreatePO = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/purchases", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        supplierId: poForm.supplierId,
        notes: poForm.notes,
        items: [{ productId: poForm.productId, quantity: poForm.quantity, unitCost: poForm.unitCost }],
      }),
    });
    const json = (await res.json()) as { success: boolean; error?: string };
    if (!res.ok || !json.success) {
      notify(json.error ?? "Gagal membuat Purchase Order.", "error");
      return;
    }
    notify("Purchase Order berhasil dibuat.");
    setPoOpen(false);
    void load();
  };

  const handleReceive = async (poId: string) => {
    const res = await fetch(`/api/purchases/${poId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "RECEIVED" }),
    });
    const json = (await res.json()) as { success: boolean; error?: string };
    if (!res.ok || !json.success) {
      notify(json.error ?? "Gagal memperbarui status PO.", "error");
      return;
    }
    notify("Barang diterima! Stok otomatis bertambah dan tercatat di audit trail.");
    void load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Pembelian & Pemasok</h1>
          <p className="text-sm text-slate-500">Kelola Purchase Order restock berdasarkan rekomendasi EOQ & ROP.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setSupOpen(true)}>
            <Plus className="h-4 w-4" /> Tambah Pemasok
          </Button>
          <Button
            onClick={() => {
              const firstProd = products[0];
              setPoForm({
                supplierId: suppliers[0]?.id ?? "",
                productId: firstProd?.id ?? "",
                quantity: 20,
                unitCost: firstProd?.purchasePrice ?? 0,
                notes: "",
              });
              setPoOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Buat Purchase Order
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Daftar Purchase Order</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="pb-2">No. PO</th>
                <th className="pb-2">Pemasok</th>
                <th className="pb-2">Tanggal</th>
                <th className="pb-2">Status</th>
                <th className="pb-2 text-right">Total</th>
                <th className="pb-2 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((po) => (
                <tr key={po.id}>
                  <td className="py-2.5 font-semibold">{po.orderNumber}</td>
                  <td className="py-2.5">{po.supplier.name}</td>
                  <td className="py-2.5 text-xs text-slate-500">{formatDate(po.orderDate)}</td>
                  <td className="py-2.5">
                    <Badge
                      variant={
                        po.status === "RECEIVED"
                          ? "success"
                          : po.status === "CANCELLED"
                          ? "danger"
                          : "warning"
                      }
                    >
                      {po.status}
                    </Badge>
                  </td>
                  <td className="py-2.5 text-right font-semibold">{formatCurrency(po.totalAmount)}</td>
                  <td className="py-2.5 text-right">
                    {po.status === "ORDERED" && (
                      <Button size="sm" variant="outline" onClick={() => handleReceive(po.id)}>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Terima Barang
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <ModalDialog open={supOpen} onClose={() => setSupOpen(false)} title="Tambah Pemasok Baru">
        <form onSubmit={handleCreateSupplier} className="space-y-3">
          <div className="space-y-1"><Label>Nama Pemasok</Label><Input required value={supForm.name} onChange={(e) => setSupForm({ ...supForm, name: e.target.value })} /></div>
          <div className="space-y-1"><Label>Nama Kontak</Label><Input value={supForm.contactName} onChange={(e) => setSupForm({ ...supForm, contactName: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label>Telepon</Label><Input value={supForm.phone} onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })} /></div>
            <div className="space-y-1"><Label>Lead Time (Hari)</Label><Input type="number" min={1} required value={supForm.leadTimeDays} onChange={(e) => setSupForm({ ...supForm, leadTimeDays: Number(e.target.value) })} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setSupOpen(false)}>Batal</Button>
            <Button type="submit">Simpan Pemasok</Button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog open={poOpen} onClose={() => setPoOpen(false)} title="Buat Purchase Order">
        <form onSubmit={handleCreatePO} className="space-y-3">
          <div className="space-y-1">
            <Label>Pemasok</Label>
            <select required value={poForm.supplierId} onChange={(e) => setPoForm({ ...poForm, supplierId: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm">
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name} (Lead Time: {s.leadTimeDays} hr)</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <Label>Produk</Label>
            <select
              required
              value={poForm.productId}
              onChange={(e) => {
                const chosen = products.find((p) => p.id === e.target.value);
                setPoForm({ ...poForm, productId: e.target.value, unitCost: chosen?.purchasePrice ?? 0 });
              }}
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"
            >
              {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label>Kuantitas</Label><Input type="number" min={1} required value={poForm.quantity} onChange={(e) => setPoForm({ ...poForm, quantity: Number(e.target.value) })} /></div>
            <div className="space-y-1"><Label>Harga Beli Satuan (Rp)</Label><Input type="number" min={0} required value={poForm.unitCost} onChange={(e) => setPoForm({ ...poForm, unitCost: Number(e.target.value) })} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setPoOpen(false)}>Batal</Button>
            <Button type="submit">Buat PO</Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
