import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";

export function ok<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ success: true, data }, { status });
}

export function fail(message: string, status = 400, details?: unknown): NextResponse {
  return NextResponse.json(
    {
      success: false,
      error: message,
      ...(details !== undefined ? { details } : {}),
    },
    { status }
  );
}

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof ZodError) {
    return fail("Validasi data gagal.", 422, error.flatten().fieldErrors);
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return fail("Data duplikat terdeteksi. Pastikan kode unik (seperti SKU atau email) belum digunakan.", 409);
    }
    if (error.code === "P2025") {
      return fail("Data yang diminta tidak ditemukan.", 404);
    }
    if (error.code === "P2003") {
      return fail("Data tidak dapat dihapus atau diubah karena masih berelasi dengan transaksi lain.", 409);
    }
  }

  if (error instanceof Error) {
    if (error.message.startsWith("BUSINESS_ERROR:")) {
      return fail(error.message.replace("BUSINESS_ERROR:", "").trim(), 400);
    }
    if (error.message.startsWith("NOT_FOUND:")) {
      return fail(error.message.replace("NOT_FOUND:", "").trim(), 404);
    }
  }

  console.error("[NiagaMind API Error]", error);
  return fail("Terjadi kesalahan internal pada server.", 500);
}
