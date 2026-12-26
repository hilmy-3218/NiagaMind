import { z } from "zod";

export const saleItemInputSchema = z.object({
  productId: z.string().uuid("ID produk tidak valid."),
  quantity: z.coerce.number().int("Kuantitas harus bilangan bulat.").positive("Kuantitas minimal 1."),
});

export const createSaleSchema = z.object({
  saleDate: z.string().datetime().optional(),
  paymentMethod: z.enum(["CASH", "TRANSFER", "QRIS", "DEBIT", "CREDIT"]).default("CASH"),
  notes: z.string().max(500).optional().nullable(),
  items: z.array(saleItemInputSchema).min(1, "Minimal 1 produk diperlukan dalam transaksi."),
});
