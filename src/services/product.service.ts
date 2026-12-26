import { Prisma, InventoryMovementType } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface ProductQueryParams {
  search?: string;
  categoryId?: string;
  sortBy?: "name" | "sku" | "sellingPrice" | "stock" | "createdAt";
  sortOrder?: "asc" | "desc";
  page?: number;
  limit?: number;
  lowStockOnly?: boolean;
}

export async function listProducts(userId: string, params: ProductQueryParams = {}) {
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(100, Math.max(1, params.limit ?? 10));
  const skip = (page - 1) * limit;

  const where: Prisma.ProductWhereInput = {
    userId,
    deletedAt: null,
    ...(params.categoryId ? { categoryId: params.categoryId } : {}),
    ...(params.search
      ? {
          OR: [
            { name: { contains: params.search, mode: "insensitive" } },
            { sku: { contains: params.search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const sortField = params.sortBy ?? "createdAt";
  const sortDirection = params.sortOrder ?? "desc";

  const [allMatched, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: { category: { select: { id: true, name: true } } },
      orderBy: { [sortField]: sortDirection },
      skip: params.lowStockOnly ? undefined : skip,
      take: params.lowStockOnly ? undefined : limit,
    }),
    prisma.product.count({ where }),
  ]);

  const filtered = params.lowStockOnly
    ? allMatched.filter((p) => p.stock <= p.minStock)
    : allMatched;

  const finalTotal = params.lowStockOnly ? filtered.length : total;
  const paginated = params.lowStockOnly ? filtered.slice(skip, skip + limit) : filtered;

  return {
    items: paginated.map((p) => ({
      ...p,
      purchasePrice: Number(p.purchasePrice),
      sellingPrice: Number(p.sellingPrice),
    })),
    pagination: {
      page,
      limit,
      total: finalTotal,
      totalPages: Math.max(1, Math.ceil(finalTotal / limit)),
    },
  };
}

export async function createProduct(
  userId: string,
  data: {
    name: string;
    sku: string;
    categoryId: string;
    purchasePrice: number;
    sellingPrice: number;
    stock: number;
    minStock: number;
    description?: string | null;
  }
) {
  const category = await prisma.category.findFirst({
    where: { id: data.categoryId, userId, deletedAt: null },
  });
  if (!category) throw new Error("NOT_FOUND: Kategori tidak ditemukan.");

  return prisma.$transaction(async (tx) => {
    const product = await tx.product.create({
      data: {
        userId,
        categoryId: data.categoryId,
        name: data.name.trim(),
        sku: data.sku.trim().toUpperCase(),
        purchasePrice: data.purchasePrice,
        sellingPrice: data.sellingPrice,
        stock: data.stock,
        minStock: data.minStock,
        description: data.description?.trim() || null,
      },
      include: { category: { select: { id: true, name: true } } },
    });

    if (data.stock > 0) {
      await tx.inventoryMovement.create({
        data: {
          userId,
          productId: product.id,
          type: InventoryMovementType.IN,
          quantity: data.stock,
          stockBefore: 0,
          stockAfter: data.stock,
          referenceType: "INITIAL_STOCK",
          reason: "Stok awal saat penambahan produk baru",
        },
      });
    }

    return {
      ...product,
      purchasePrice: Number(product.purchasePrice),
      sellingPrice: Number(product.sellingPrice),
    };
  });
}

export async function updateProduct(
  userId: string,
  id: string,
  data: Partial<{
    name: string;
    sku: string;
    categoryId: string;
    purchasePrice: number;
    sellingPrice: number;
    minStock: number;
    description: string | null;
  }>
) {
  const existing = await prisma.product.findFirst({
    where: { id, userId, deletedAt: null },
  });
  if (!existing) throw new Error("NOT_FOUND: Produk tidak ditemukan.");

  if (data.categoryId) {
    const category = await prisma.category.findFirst({
      where: { id: data.categoryId, userId, deletedAt: null },
    });
    if (!category) throw new Error("NOT_FOUND: Kategori tidak ditemukan.");
  }

  const updated = await prisma.product.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name.trim() } : {}),
      ...(data.sku !== undefined ? { sku: data.sku.trim().toUpperCase() } : {}),
      ...(data.categoryId !== undefined ? { categoryId: data.categoryId } : {}),
      ...(data.purchasePrice !== undefined ? { purchasePrice: data.purchasePrice } : {}),
      ...(data.sellingPrice !== undefined ? { sellingPrice: data.sellingPrice } : {}),
      ...(data.minStock !== undefined ? { minStock: data.minStock } : {}),
      ...(data.description !== undefined ? { description: data.description?.trim() || null } : {}),
    },
    include: { category: { select: { id: true, name: true } } },
  });

  return {
    ...updated,
    purchasePrice: Number(updated.purchasePrice),
    sellingPrice: Number(updated.sellingPrice),
  };
}

export async function deleteProduct(userId: string, id: string) {
  const existing = await prisma.product.findFirst({
    where: { id, userId, deletedAt: null },
  });
  if (!existing) throw new Error("NOT_FOUND: Produk tidak ditemukan.");

  return prisma.product.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
}
