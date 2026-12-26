import { z } from "zod";

export const supplierSchema = z.object({
  name: z.string().min(2, "Nama pemasok minimal 2 karakter.").max(160),
  contactName: z.string().max(120).optional().nullable(),
  phone: z.string().max(30).optional().nullable(),
  email: z.string().email("Email pemasok tidak valid.").optional().nullable().or(z.literal("")),
  address: z.string().max(500).optional().nullable(),
  leadTimeDays: z.coerce.number().int().min(1).max(365).default(3),
});

export const purchaseOrderItemSchema = z.object({
  productId: z.string().uuid("ID produk tidak valid."),
  quantity: z.coerce.number().int().positive("Kuantitas minimal 1."),
  unitCost: z.coerce.number().nonnegative("Biaya satuan tidak boleh negatif."),
});

export const createPurchaseOrderSchema = z.object({
  supplierId: z.string().uuid("Pemasok tidak valid."),
  expectedDate: z.string().optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
  items: z.array(purchaseOrderItemSchema).min(1, "Minimal 1 item pembelian diperlukan."),
});

export const updatePurchaseStatusSchema = z.object({
  status: z.enum(["ORDERED", "RECEIVED", "CANCELLED"]),
});
