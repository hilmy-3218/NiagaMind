import { InventoryMovementType, SaleStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface CreateSaleInput {
  saleDate?: string;
  paymentMethod: string;
  notes?: string | null;
  items: Array<{ productId: string; quantity: number }>;
}

/**
 * Membuat transaksi penjualan secara ATOMIK menggunakan PostgreSQL transaction.
 * - Memvalidasi kepemilikan produk & ketersediaan stok (mencegah stok negatif).
 * - Menghitung subtotal, total omzet, HPP (cost), dan laba kotor otomatis.
 * - Mengurangi stok produk dan mencatat audit trail InventoryMovement.
 */
export async function createSaleTransaction(userId: string, input: CreateSaleInput) {
  // Gabungkan duplikat productId jika ada dalam 1 keranjang
  const mergedItems = new Map<string, number>();
  for (const item of input.items) {
    mergedItems.set(item.productId, (mergedItems.get(item.productId) ?? 0) + item.quantity);
  }

  return prisma.$transaction(async (tx) => {
    const productIds = Array.from(mergedItems.keys());
    const products = await tx.product.findMany({
      where: {
        id: { in: productIds },
        userId,
        deletedAt: null,
      },
    });

    if (products.length !== productIds.length) {
      throw new Error("NOT_FOUND: Satu atau lebih produk tidak ditemukan atau bukan milik akun Anda.");
    }

    const productMap = new Map(products.map((p) => [p.id, p]));

    let totalAmount = 0;
    let totalCost = 0;

    const saleItemsData: Array<{
      productId: string;
      quantity: number;
      unitPrice: number;
      unitCost: number;
      subtotal: number;
      profit: number;
    }> = [];

    for (const [productId, quantity] of mergedItems.entries()) {
      const product = productMap.get(productId);
      if (!product) {
        throw new Error("NOT_FOUND: Produk tidak ditemukan.");
      }
      if (product.stock < quantity) {
        throw new Error(
          `BUSINESS_ERROR: Stok produk "${product.name}" tidak mencukupi (tersedia: ${product.stock}, diminta: ${quantity}).`
        );
      }

      const unitPrice = Number(product.sellingPrice);
      const unitCost = Number(product.purchasePrice);
      const subtotal = unitPrice * quantity;
      const itemCost = unitCost * quantity;
      const profit = subtotal - itemCost;

      totalAmount += subtotal;
      totalCost += itemCost;

      saleItemsData.push({
        productId,
        quantity,
        unitPrice,
        unitCost,
        subtotal,
        profit,
      });
    }

    const grossProfit = totalAmount - totalCost;
    const saleDate = input.saleDate ? new Date(input.saleDate) : new Date();
    const datePart = saleDate.toISOString().slice(0, 10).replace(/-/g, "");
    const randomPart = Math.floor(1000 + Math.random() * 9000);
    const invoiceNumber = `INV-${datePart}-${randomPart}`;

    const sale = await tx.sale.create({
      data: {
        userId,
        invoiceNumber,
        saleDate,
        totalAmount,
        totalCost,
        grossProfit,
        status: SaleStatus.COMPLETED,
        paymentMethod: input.paymentMethod,
        notes: input.notes?.trim() || null,
        items: {
          create: saleItemsData,
        },
      },
      include: {
        items: {
          include: {
            product: { select: { id: true, name: true, sku: true } },
          },
        },
      },
    });

    // Kurangi stok secara atomik + catat audit trail
    for (const item of saleItemsData) {
      const product = productMap.get(item.productId)!;
      const stockBefore = product.stock;
      const stockAfter = stockBefore - item.quantity;

      const updated = await tx.product.updateMany({
        where: {
          id: item.productId,
          userId,
          stock: { gte: item.quantity },
        },
        data: {
          stock: { decrement: item.quantity },
        },
      });

      if (updated.count === 0) {
        throw new Error(`BUSINESS_ERROR: Stok produk "${product.name}" berubah bersamaan. Silakan ulangi transaksi.`);
      }

      await tx.inventoryMovement.create({
        data: {
          userId,
          productId: item.productId,
          type: InventoryMovementType.SALE,
          quantity: item.quantity,
          stockBefore,
          stockAfter,
          referenceType: "SALE",
          referenceId: sale.id,
          reason: `Penjualan ${invoiceNumber}`,
        },
      });
    }

    return {
      ...sale,
      totalAmount: Number(sale.totalAmount),
      totalCost: Number(sale.totalCost),
      grossProfit: Number(sale.grossProfit),
      items: sale.items.map((it) => ({
        ...it,
        unitPrice: Number(it.unitPrice),
        unitCost: Number(it.unitCost),
        subtotal: Number(it.subtotal),
        profit: Number(it.profit),
      })),
    };
  });
}

export async function listSales(userId: string, page = 1, limit = 15, startDate?: string, endDate?: string) {
  const skip = (Math.max(1, page) - 1) * limit;
  const where = {
    userId,
    ...(startDate || endDate
      ? {
          saleDate: {
            ...(startDate ? { gte: new Date(startDate) } : {}),
            ...(endDate ? { lte: new Date(`${endDate}T23:59:59.999Z`) } : {}),
          },
        }
      : {}),
  };

  const [sales, total] = await Promise.all([
    prisma.sale.findMany({
      where,
      include: {
        items: {
          include: {
            product: { select: { id: true, name: true, sku: true } },
          },
        },
      },
      orderBy: { saleDate: "desc" },
      skip,
      take: limit,
    }),
    prisma.sale.count({ where }),
  ]);

  return {
    items: sales.map((s) => ({
      ...s,
      totalAmount: Number(s.totalAmount),
      totalCost: Number(s.totalCost),
      grossProfit: Number(s.grossProfit),
      items: s.items.map((i) => ({
        ...i,
        unitPrice: Number(i.unitPrice),
        unitCost: Number(i.unitCost),
        subtotal: Number(i.subtotal),
        profit: Number(i.profit),
      })),
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}
