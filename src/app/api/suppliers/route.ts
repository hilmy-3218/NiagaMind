import { requireAuthUser } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api-response";
import { supplierSchema } from "@/lib/validations/purchase.schema";
import { createSupplier, listSuppliers } from "@/services/purchase.service";

export async function GET() {
  try {
    const user = await requireAuthUser();
    if (!user) return fail("Tidak terautentikasi.", 401);
    const suppliers = await listSuppliers(user.id);
    return ok(suppliers);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuthUser();
    if (!user) return fail("Tidak terautentikasi.", 401);
    const body: unknown = await request.json();
    const parsed = supplierSchema.parse(body);
    const supplier = await createSupplier(user.id, parsed);
    return ok(supplier, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
