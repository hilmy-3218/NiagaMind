import { requireAuthUser } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api-response";
import { computeBusinessAnalytics } from "@/services/analytics.service";

export async function GET(request: Request) {
  try {
    const user = await requireAuthUser();
    if (!user) return fail("Tidak terautentikasi.", 401);

    const { searchParams } = new URL(request.url);

    // Parameter algoritma (periode MA, biaya EOQ, ROP, threshold ABC) bersifat permanen di server
    // dan tidak dapat diubah melalui request client.
    const data = await computeBusinessAnalytics(user.id, {
      productId: searchParams.get("productId") ?? undefined,
      categoryId: searchParams.get("categoryId") ?? undefined,
      startDate: searchParams.get("startDate") ?? undefined,
      endDate: searchParams.get("endDate") ?? undefined,
    });

    return ok(data);
  } catch (error) {
    return handleApiError(error);
  }
}
