import { prisma } from "@/lib/prisma";

export async function listCategories(userId: string) {
  return prisma.category.findMany({
    where: { userId, deletedAt: null },
    include: {
      _count: {
        select: { products: { where: { deletedAt: null } } },
      },
    },
    orderBy: { name: "asc" },
  });
}

export async function createCategory(userId: string, data: { name: string; description?: string | null }) {
  return prisma.category.create({
    data: {
      userId,
      name: data.name.trim(),
      description: data.description?.trim() || null,
    },
  });
}

export async function updateCategory(
  userId: string,
  id: string,
  data: { name: string; description?: string | null }
) {
  const existing = await prisma.category.findFirst({
    where: { id, userId, deletedAt: null },
  });
  if (!existing) throw new Error("NOT_FOUND: Kategori tidak ditemukan.");

  return prisma.category.update({
    where: { id },
    data: {
      name: data.name.trim(),
      description: data.description?.trim() || null,
    },
  });
}

export async function deleteCategory(userId: string, id: string) {
  const existing = await prisma.category.findFirst({
    where: { id, userId, deletedAt: null },
    include: { _count: { select: { products: { where: { deletedAt: null } } } } },
  });
  if (!existing) throw new Error("NOT_FOUND: Kategori tidak ditemukan.");
  if (existing._count.products > 0) {
    throw new Error("BUSINESS_ERROR: Kategori masih memiliki produk aktif. Pindahkan atau hapus produk terlebih dahulu.");
  }

  return prisma.category.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
}
