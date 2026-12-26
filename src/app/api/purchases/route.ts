import { requireAuthUser } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api-response";
import { createPurchaseOrderSchema } from "@/lib/validations/purchase.schema";
import { createPurchaseOrder, listPurchaseOrders } from "@/services/purchase.service";

export async function GET() {
  try {
    const user = await requireAuthUser();
    if (!user) return fail("Tidak terautentikasi.", 401);
    const orders = await listPurchaseOrders(user.id);
    return ok(orders);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuthUser();
    if (!user) return fail("Tidak terautentikasi.", 401);
    const body: unknown = await request.json();
    const parsed = createPurchaseOrderSchema.parse(body);
    const po = await createPurchaseOrder(user.id, parsed);
    return ok(po, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
