import { requireAuthUser } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api-response";
import { categorySchema } from "@/lib/validations/product.schema";
import { createCategory, listCategories } from "@/services/category.service";

export async function GET() {
  try {
    const user = await requireAuthUser();
    if (!user) return fail("Tidak terautentikasi.", 401);
    const categories = await listCategories(user.id);
    return ok(categories);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuthUser();
    if (!user) return fail("Tidak terautentikasi.", 401);
    const body: unknown = await request.json();
    const parsed = categorySchema.parse(body);
    const category = await createCategory(user.id, parsed);
    return ok(category, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
