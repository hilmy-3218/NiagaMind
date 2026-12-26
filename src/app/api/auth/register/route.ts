import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validations/auth.schema";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { fail, handleApiError, ok } from "@/lib/api-response";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit(`register:${ip}`, 10, 60_000);
    if (!rate.allowed) {
      return fail(`Terlalu banyak percobaan. Coba lagi dalam ${rate.retryAfterSeconds} detik.`, 429);
    }

    const body: unknown = await request.json();
    const parsed = registerSchema.parse(body);
    const email = parsed.email.toLowerCase().trim();

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return fail("Email sudah terdaftar. Silakan gunakan email lain atau masuk.", 409);
    }

    const passwordHash = await bcrypt.hash(parsed.password, 12);

    const user = await prisma.user.create({
      data: {
        name: parsed.name.trim(),
        email,
        passwordHash,
        businessName: parsed.businessName.trim(),
        phone: parsed.phone?.trim() || null,
        role: "OWNER",
      },
      select: {
        id: true,
        name: true,
        email: true,
        businessName: true,
        role: true,
        createdAt: true,
      },
    });

    return ok(user, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
