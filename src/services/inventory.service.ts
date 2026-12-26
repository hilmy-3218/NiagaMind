import { InventoryMovementType } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function getInventoryOverview(userId: string, productId?: string, type?: InventoryMovementType) {
  const [products, movements] = await Promise.all([
    prisma.product.findMany({
      where: { userId, deletedAt: null },
      include: { category: { select: { id: true, name: true } } },
      orderBy: { stock: "asc" },
    }),
    prisma.inventoryMovement.findMany({
      where: {
        userId,
        ...(productId ? { productId } : {}),
        ...(type ? { type } : {}),
      },
      include: {
        product: { select: { id: true, name: true, sku: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);

  const lowStockProducts = products.filter((p) => p.stock <= p.minStock);
  const outOfStockCount = products.filter((p) => p.stock === 0).length;
  const totalInventoryValue = products.reduce(
    (sum, p) => sum + p.stock * Number(p.purchasePrice),
    0
  );

  return {
    summary: {
      totalSkus: products.length,
      totalUnits: products.reduce((sum, p) => sum + p.stock, 0),
      lowStockCount: lowStockProducts.length,
      outOfStockCount,
      totalInventoryValue,
    },
    products: products.map((p) => ({
      ...p,
      purchasePrice: Number(p.purchasePrice),
      sellingPrice: Number(p.sellingPrice),
      isLowStock: p.stock <= p.minStock,
    })),
    movements,
  };
}

export async function adjustInventoryStock(
  userId: string,
  input: {
    productId: string;
    type: "IN" | "OUT" | "ADJUSTMENT" | "RETURN";
    quantity: number;
    reason: string;
  }
) {
  return prisma.$transaction(async (tx) => {
    const product = await tx.product.findFirst({
      where: { id: input.productId, userId, deletedAt: null },
    });

    if (!product) {
      throw new Error("NOT_FOUND: Produk tidak ditemukan.");
    }

    const stockBefore = product.stock;
    let stockAfter = stockBefore;

    if (input.type === "IN" || input.type === "RETURN") {
      stockAfter = stockBefore + input.quantity;
    } else if (input.type === "OUT") {
      stockAfter = stockBefore - input.quantity;
      if (stockAfter < 0) {
        throw new Error(
          `BUSINESS_ERROR: Stok tidak mencukupi. Stok tersedia saat ini ${stockBefore} unit.`
        );
      }
    } else if (input.type === "ADJUSTMENT") {
      // ADJUSTMENT sets exact audited stock count
      stockAfter = input.quantity;
    }

    const updatedProduct = await tx.product.update({
      where: { id: product.id },
      data: { stock: stockAfter },
    });

    const movement = await tx.inventoryMovement.create({
      data: {
        userId,
        productId: product.id,
        type: input.type as InventoryMovementType,
        quantity: input.type === "ADJUSTMENT" ? Math.abs(stockAfter - stockBefore) : input.quantity,
        stockBefore,
        stockAfter,
        referenceType: "MANUAL_ADJUSTMENT",
        reason: input.reason.trim(),
      },
      include: {
        product: { select: { id: true, name: true, sku: true } },
      },
    });

    return { product: updatedProduct, movement };
  });
}
