import { requireAuthUser } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api-response";
import { getDashboardData } from "@/services/dashboard.service";

export async function GET() {
  try {
    const user = await requireAuthUser();
    if (!user) return fail("Tidak terautentikasi.", 401);

    const data = await getDashboardData(user.id);
    return ok(data);
  } catch (error) {
    return handleApiError(error);
  }
}
