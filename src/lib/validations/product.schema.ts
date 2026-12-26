import { z } from "zod";

export const categorySchema = z.object({
  name: z.string().min(2, "Nama kategori minimal 2 karakter.").max(100),
  description: z.string().max(500).optional().nullable(),
});

export const productSchema = z.object({
  name: z.string().min(2, "Nama produk minimal 2 karakter.").max(180),
  sku: z
    .string()
    .min(2, "SKU minimal 2 karakter.")
    .max(64)
    .regex(/^[A-Za-z0-9._-]+$/, "SKU hanya boleh berisi huruf, angka, titik, strip, atau garis bawah."),
  categoryId: z.string().uuid("Kategori tidak valid."),
  purchasePrice: z.coerce.number().nonnegative("Harga beli tidak boleh negatif."),
  sellingPrice: z.coerce.number().positive("Harga jual harus lebih besar dari 0."),
  stock: z.coerce.number().int("Stok harus bilangan bulat.").min(0, "Stok tidak boleh negatif."),
  minStock: z.coerce.number().int("Stok minimum harus bilangan bulat.").min(0, "Stok minimum tidak boleh negatif."),
  description: z.string().max(1000).optional().nullable(),
});

export const productUpdateSchema = productSchema.partial().omit({ stock: true });
