import { z } from "zod";

export const inventoryAdjustSchema = z.object({
  productId: z.string().uuid("Produk tidak valid."),
  type: z.enum(["IN", "OUT", "ADJUSTMENT", "RETURN"]),
  quantity: z.coerce.number().int("Jumlah harus bilangan bulat.").positive("Jumlah harus lebih besar dari 0."),
  reason: z.string().min(3, "Alasan perubahan stok wajib diisi minimal 3 karakter.").max(500),
});
