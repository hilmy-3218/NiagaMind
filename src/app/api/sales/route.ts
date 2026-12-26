import { requireAuthUser } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api-response";
import { createSaleSchema } from "@/lib/validations/sales.schema";
import { createSaleTransaction, listSales } from "@/services/sales.service";

export async function GET(request: Request) {
  try {
    const user = await requireAuthUser();
    if (!user) return fail("Tidak terautentikasi.", 401);

    const { searchParams } = new URL(request.url);
    const result = await listSales(
      user.id,
      Number(searchParams.get("page") ?? 1),
      Number(searchParams.get("limit") ?? 15),
      searchParams.get("startDate") ?? undefined,
      searchParams.get("endDate") ?? undefined
    );
    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuthUser();
    if (!user) return fail("Tidak terautentikasi.", 401);

    const body: unknown = await request.json();
    const parsed = createSaleSchema.parse(body);
    const sale = await createSaleTransaction(user.id, parsed);
    return ok(sale, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
