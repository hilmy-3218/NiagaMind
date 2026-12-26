import { InventoryMovementType } from "@prisma/client";
import { requireAuthUser } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api-response";
import { getInventoryOverview } from "@/services/inventory.service";

export async function GET(request: Request) {
  try {
    const user = await requireAuthUser();
    if (!user) return fail("Tidak terautentikasi.", 401);

    const { searchParams } = new URL(request.url);
    const productId = searchParams.get("productId") ?? undefined;
    const typeRaw = searchParams.get("type");
    const validTypes: InventoryMovementType[] = ["IN", "OUT", "ADJUSTMENT", "SALE", "PURCHASE", "RETURN"];
    const type = validTypes.includes(typeRaw as InventoryMovementType)
      ? (typeRaw as InventoryMovementType)
      : undefined;

    const overview = await getInventoryOverview(user.id, productId, type);
    return ok(overview);
  } catch (error) {
    return handleApiError(error);
  }
}
