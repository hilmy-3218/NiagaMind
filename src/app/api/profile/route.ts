import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireAuthUser } from "@/lib/auth";
import { updateProfileSchema } from "@/lib/validations/auth.schema";
import { fail, handleApiError, ok } from "@/lib/api-response";

export async function GET() {
  try {
    const authUser = await requireAuthUser();
    if (!authUser) return fail("Tidak terautentikasi.", 401);

    const user = await prisma.user.findUnique({
      where: { id: authUser.id },
      select: { id: true, name: true, email: true, businessName: true, phone: true, role: true, createdAt: true },
    });
    if (!user) return fail("Pengguna tidak ditemukan.", 404);
    return ok(user);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const authUser = await requireAuthUser();
    if (!authUser) return fail("Tidak terautentikasi.", 401);

    const body: unknown = await request.json();
    const parsed = updateProfileSchema.parse(body);

    const user = await prisma.user.findUnique({ where: { id: authUser.id } });
    if (!user) return fail("Pengguna tidak ditemukan.", 404);

    let passwordHash: string | undefined;
    if (parsed.newPassword && parsed.newPassword.length > 0) {
      if (!parsed.currentPassword) {
        return fail("Password saat ini wajib diisi untuk mengubah password.", 400);
      }
      const valid = await bcrypt.compare(parsed.currentPassword, user.passwordHash);
      if (!valid) {
        return fail("Password saat ini tidak sesuai.", 400);
      }
      passwordHash = await bcrypt.hash(parsed.newPassword, 12);
    }

    const updated = await prisma.user.update({
      where: { id: authUser.id },
      data: {
        name: parsed.name.trim(),
        businessName: parsed.businessName.trim(),
        phone: parsed.phone?.trim() || null,
        ...(passwordHash ? { passwordHash } : {}),
      },
      select: { id: true, name: true, email: true, businessName: true, phone: true, role: true },
    });

    return ok(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
