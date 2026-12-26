import { requireAuthUser } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api-response";
import { inventoryAdjustSchema } from "@/lib/validations/inventory.schema";
import { adjustInventoryStock } from "@/services/inventory.service";

export async function POST(request: Request) {
  try {
    const user = await requireAuthUser();
    if (!user) return fail("Tidak terautentikasi.", 401);
    const body: unknown = await request.json();
    const parsed = inventoryAdjustSchema.parse(body);
    const result = await adjustInventoryStock(user.id, parsed);
    return ok(result, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
