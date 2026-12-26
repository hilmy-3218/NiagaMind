import { requireAuthUser } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api-response";
import { productUpdateSchema } from "@/lib/validations/product.schema";
import { deleteProduct, updateProduct } from "@/services/product.service";

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireAuthUser();
    if (!user) return fail("Tidak terautentikasi.", 401);
    const body: unknown = await request.json();
    const parsed = productUpdateSchema.parse(body);
    const updated = await updateProduct(user.id, params.id, parsed);
    return ok(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireAuthUser();
    if (!user) return fail("Tidak terautentikasi.", 401);
    await deleteProduct(user.id, params.id);
    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
