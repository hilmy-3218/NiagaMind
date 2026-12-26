import { InventoryMovementType, PurchaseOrderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function listSuppliers(userId: string) {
  return prisma.supplier.findMany({
    where: { userId, deletedAt: null },
    orderBy: { name: "asc" },
  });
}

export async function createSupplier(
  userId: string,
  data: {
    name: string;
    contactName?: string | null;
    phone?: string | null;
    email?: string | null;
    address?: string | null;
    leadTimeDays: number;
  }
) {
  return prisma.supplier.create({
    data: {
      userId,
      name: data.name.trim(),
      contactName: data.contactName?.trim() || null,
      phone: data.phone?.trim() || null,
      email: data.email?.trim() || null,
      address: data.address?.trim() || null,
      leadTimeDays: data.leadTimeDays,
    },
  });
}

export async function listPurchaseOrders(userId: string) {
  const orders = await prisma.purchaseOrder.findMany({
    where: { userId },
    include: {
      supplier: { select: { id: true, name: true, leadTimeDays: true } },
      items: {
        include: {
          product: { select: { id: true, name: true, sku: true } },
        },
      },
    },
    orderBy: { orderDate: "desc" },
    take: 50,
  });

  return orders.map((po) => ({
    ...po,
    totalAmount: Number(po.totalAmount),
    items: po.items.map((i) => ({
      ...i,
      unitCost: Number(i.unitCost),
      subtotal: Number(i.subtotal),
    })),
  }));
}

export async function createPurchaseOrder(
  userId: string,
  input: {
    supplierId: string;
    expectedDate?: string | null;
    notes?: string | null;
    items: Array<{ productId: string; quantity: number; unitCost: number }>;
  }
) {
  const supplier = await prisma.supplier.findFirst({
    where: { id: input.supplierId, userId, deletedAt: null },
  });
  if (!supplier) throw new Error("NOT_FOUND: Pemasok tidak ditemukan.");

  const productIds = input.items.map((i) => i.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, userId, deletedAt: null },
  });
  if (products.length !== new Set(productIds).size) {
    throw new Error("NOT_FOUND: Produk pada pesanan pembelian tidak valid.");
  }

  const itemsData = input.items.map((item) => ({
    productId: item.productId,
    quantity: item.quantity,
    unitCost: item.unitCost,
    subtotal: item.quantity * item.unitCost,
  }));
  const totalAmount = itemsData.reduce((sum, i) => sum + i.subtotal, 0);
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const orderNumber = `PO-${datePart}-${Math.floor(1000 + Math.random() * 9000)}`;

  const po = await prisma.purchaseOrder.create({
    data: {
      userId,
      supplierId: input.supplierId,
      orderNumber,
      expectedDate: input.expectedDate ? new Date(input.expectedDate) : null,
      totalAmount,
      status: PurchaseOrderStatus.ORDERED,
      notes: input.notes?.trim() || null,
      items: { create: itemsData },
    },
    include: {
      supplier: { select: { id: true, name: true } },
      items: { include: { product: { select: { id: true, name: true, sku: true } } } },
    },
  });

  return { ...po, totalAmount: Number(po.totalAmount) };
}

/**
 * Mengubah status Purchase Order. Jika menjadi RECEIVED, stok seluruh item
 * ditambahkan secara atomik dan dicatat di InventoryMovement.
 */
export async function updatePurchaseOrderStatus(
  userId: string,
  poId: string,
  nextStatus: "ORDERED" | "RECEIVED" | "CANCELLED"
) {
  return prisma.$transaction(async (tx) => {
    const po = await tx.purchaseOrder.findFirst({
      where: { id: poId, userId },
      include: { items: true },
    });

    if (!po) throw new Error("NOT_FOUND: Purchase Order tidak ditemukan.");
    if (po.status === PurchaseOrderStatus.RECEIVED) {
      throw new Error("BUSINESS_ERROR: Purchase Order yang sudah diterima tidak dapat diubah statusnya.");
    }
    if (po.status === PurchaseOrderStatus.CANCELLED) {
      throw new Error("BUSINESS_ERROR: Purchase Order yang sudah dibatalkan tidak dapat diubah.");
    }

    const updated = await tx.purchaseOrder.update({
      where: { id: po.id },
      data: {
        status: nextStatus as PurchaseOrderStatus,
        ...(nextStatus === "RECEIVED" ? { receivedDate: new Date() } : {}),
      },
    });

    if (nextStatus === "RECEIVED") {
      for (const item of po.items) {
        const prod = await tx.product.findUnique({ where: { id: item.productId } });
        if (!prod) continue;
        const stockBefore = prod.stock;
        const stockAfter = stockBefore + item.quantity;

        await tx.product.update({
          where: { id: prod.id },
          data: { stock: stockAfter },
        });

        await tx.inventoryMovement.create({
          data: {
            userId,
            productId: prod.id,
            type: InventoryMovementType.PURCHASE,
            quantity: item.quantity,
            stockBefore,
            stockAfter,
            referenceType: "PURCHASE_ORDER",
            referenceId: po.id,
            reason: `Penerimaan restock ${po.orderNumber}`,
          },
        });
      }
    }

    return { ...updated, totalAmount: Number(updated.totalAmount) };
  });
}
