import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Format email tidak valid."),
  password: z.string().min(6, "Password minimal 6 karakter."),
});

export const registerSchema = z.object({
  name: z.string().min(2, "Nama lengkap minimal 2 karakter.").max(120),
  email: z.string().email("Format email tidak valid.").max(180),
  password: z
    .string()
    .min(8, "Password minimal 8 karakter.")
    .regex(/[A-Z]/, "Password harus mengandung minimal 1 huruf besar.")
    .regex(/[0-9]/, "Password harus mengandung minimal 1 angka."),
  businessName: z.string().min(2, "Nama usaha minimal 2 karakter.").max(160),
  phone: z.string().max(30).optional().or(z.literal("")),
});

export const updateProfileSchema = z.object({
  name: z.string().min(2, "Nama minimal 2 karakter.").max(120),
  businessName: z.string().min(2, "Nama usaha minimal 2 karakter.").max(160),
  phone: z.string().max(30).optional().or(z.literal("")),
  currentPassword: z.string().optional(),
  newPassword: z
    .string()
    .min(8, "Password baru minimal 8 karakter.")
    .optional()
    .or(z.literal("")),
});
