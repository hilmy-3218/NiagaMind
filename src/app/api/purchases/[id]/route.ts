import { requireAuthUser } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api-response";
import { updatePurchaseStatusSchema } from "@/lib/validations/purchase.schema";
import { updatePurchaseOrderStatus } from "@/services/purchase.service";

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireAuthUser();
    if (!user) return fail("Tidak terautentikasi.", 401);
    const body: unknown = await request.json();
    const parsed = updatePurchaseStatusSchema.parse(body);
    const updated = await updatePurchaseOrderStatus(user.id, params.id, parsed.status);
    return ok(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
