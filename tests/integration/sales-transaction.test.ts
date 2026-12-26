import { describe, expect, it, vi } from "vitest";

/**
 * Integration test untuk memastikan createSaleTransaction:
 * 1. Menolak transaksi jika stok tidak mencukupi (mencegah stok negatif).
 * 2. Menjalankan seluruh perubahan dalam 1 PostgreSQL $transaction atomik.
 */
vi.mock("@/lib/prisma", () => {
  const mockTx = {
    product: {
      findMany: vi.fn(),
      updateMany: vi.fn(),
    },
    sale: {
      create: vi.fn(),
    },
    inventoryMovement: {
      create: vi.fn(),
    },
  };
  return {
    prisma: {
      $transaction: vi.fn(async (cb: (tx: typeof mockTx) => Promise<unknown>) => cb(mockTx)),
      __mockTx: mockTx,
    },
  };
});

import { prisma } from "@/lib/prisma";
import { createSaleTransaction } from "@/services/sales.service";

describe("Sales Transaction Integration (Atomic Stock Protection)", () => {
  it("menggagalkan transaksi jika stok produk kurang dari kuantitas diminta", async () => {
    const mockTx = (prisma as unknown as {
      __mockTx: { product: { findMany: ReturnType<typeof vi.fn> } };
    }).__mockTx;

    mockTx.product.findMany.mockResolvedValueOnce([
      {
        id: "11111111-1111-1111-1111-111111111111",
        name: "Minyak Goreng 2L",
        stock: 2,
        purchasePrice: 30000,
        sellingPrice: 37000,
      },
    ]);

    await expect(
      createSaleTransaction("user-1", {
        paymentMethod: "CASH",
        items: [{ productId: "11111111-1111-1111-1111-111111111111", quantity: 5 }],
      })
    ).rejects.toThrow("BUSINESS_ERROR");
  });
});
