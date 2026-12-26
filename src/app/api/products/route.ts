import { requireAuthUser } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api-response";
import { productSchema } from "@/lib/validations/product.schema";
import { createProduct, listProducts } from "@/services/product.service";

export async function GET(request: Request) {
  try {
    const user = await requireAuthUser();
    if (!user) return fail("Tidak terautentikasi.", 401);

    const { searchParams } = new URL(request.url);
    const sortByRaw = searchParams.get("sortBy");
    const sortBy =
      sortByRaw === "name" ||
      sortByRaw === "sku" ||
      sortByRaw === "sellingPrice" ||
      sortByRaw === "stock" ||
      sortByRaw === "createdAt"
        ? sortByRaw
        : "createdAt";

    const result = await listProducts(user.id, {
      search: searchParams.get("search") ?? undefined,
      categoryId: searchParams.get("categoryId") ?? undefined,
      sortBy,
      sortOrder: searchParams.get("sortOrder") === "asc" ? "asc" : "desc",
      page: Number(searchParams.get("page") ?? 1),
      limit: Number(searchParams.get("limit") ?? 10),
      lowStockOnly: searchParams.get("lowStockOnly") === "true",
    });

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
    const parsed = productSchema.parse(body);
    const product = await createProduct(user.id, parsed);
    return ok(product, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
