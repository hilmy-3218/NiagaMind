import { prisma } from "@/lib/prisma";
import { requireAuthUser } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api-response";

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireAuthUser();
    if (!user) return fail("Tidak terautentikasi.", 401);

    const sale = await prisma.sale.findFirst({
      where: { id: params.id, userId: user.id },
      include: {
        items: {
          include: {
            product: { select: { id: true, name: true, sku: true } },
          },
        },
      },
    });

    if (!sale) return fail("Transaksi penjualan tidak ditemukan.", 404);
    return ok({
      ...sale,
      totalAmount: Number(sale.totalAmount),
      totalCost: Number(sale.totalCost),
      grossProfit: Number(sale.grossProfit),
      items: sale.items.map((i) => ({
        ...i,
        unitPrice: Number(i.unitPrice),
        unitCost: Number(i.unitCost),
        subtotal: Number(i.subtotal),
        profit: Number(i.profit),
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
