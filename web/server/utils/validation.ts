import { z } from "zod";

/**
 * Strips ASCII control characters and angle brackets to prevent stored HTML/script injection.
 */
export function sanitizeText(value: string, maxLen: number): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, maxLen);
}

export function isSafeClickUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return false;
  return /^(https?:\/\/|tel:|mailto:)/i.test(trimmed);
}

export function isSafeHttpImageUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("data:")) return false;
  return /^https?:\/\//i.test(trimmed);
}

export function detectImageFormat(bytes: Uint8Array): {
  ext: "jpg" | "png" | "webp";
  contentType: "image/jpeg" | "image/png" | "image/webp";
} | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: "jpg", contentType: "image/jpeg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { ext: "png", contentType: "image/png" };
  }

  // WEBP: "RIFF" .... "WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { ext: "webp", contentType: "image/webp" };
  }

  return null;
}

export const registerSchema = z.object({
  email: z.string().trim().email().max(120),
  password: z.string().min(6).max(128),
  name: z.string().trim().min(1).max(80),
  designation: z.string().trim().max(60).optional(),
  phone: z.string().trim().max(20).optional(),
  district: z.string().trim().min(1).max(80),
  mandal: z.string().trim().min(1).max(80),
  photoUrl: z.string().trim().max(500).optional(),
  aadharFrontUrl: z.string().trim().max(500).optional(),
  aadharBackUrl: z.string().trim().max(500).optional(),
  paymentOrderId: z.string().trim().min(4).max(100),
  paymentPlan: z.enum(["monthly", "yearly"]).optional(),
  termsAccepted: z.boolean().optional(),
  privacyAccepted: z.boolean().optional(),
  termsVersion: z.string().trim().max(20).optional(),
  accountType: z.enum(["reporter", "poster_maker"]).optional(),
  customBrandName: z.string().trim().max(80).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(120),
  password: z.string().min(1).max(128),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(1).max(80),
  designation: z.string().trim().min(1).max(60),
  phone: z.string().trim().max(20),
  photoUrl: z.string().trim().max(500).optional(),
  customBrandName: z.string().trim().max(80).optional(),
});

export const createNewsSchema = z.object({
  headline: z.string().trim().min(1).max(240),
  subHeading: z.string().trim().max(240).optional(),
  bodyText: z.string().trim().max(5000).optional(),
  imageUrl: z
    .string()
    .trim()
    .max(600)
    .refine(isSafeHttpImageUrl, "Invalid image URL")
    .optional(),
  district: z.string().trim().min(1).max(80),
  mandal: z.string().trim().min(1).max(80),
  reporterName: z.string().trim().min(1).max(80),
  reporterPhone: z.string().trim().max(20).optional(),
  template: z.string().trim().max(40).optional(),
  brandName: z.string().trim().max(80).optional(),
});

export const createAdSchema = z.object({
  imageUrl: z
    .string()
    .trim()
    .min(1)
    .max(600)
    .refine(isSafeHttpImageUrl, "Invalid image URL"),
  title: z.string().trim().max(120).optional(),
  clickUrl: z
    .string()
    .trim()
    .max(500)
    .refine(isSafeClickUrl, "Unsupported click URL protocol")
    .optional(),
  targetMandal: z.string().trim().max(80).optional(),
  adType: z
    .enum([
      "fullpage",
      "birthday",
      "anniversary",
      "condolence",
      "special",
      "popup_daily",
      "popup_always",
      "standard",
      "slider",
      "detail",
    ])
    .optional(),
  showAfterNews: z.number().int().min(0).max(50).optional(),
  extraImages: z
    .array(
      z.string().trim().max(600).refine(isSafeHttpImageUrl, "Invalid extra image URL")
    )
    .max(9)
    .optional(),
  extraLinks: z
    .array(
      z.string().trim().max(500).refine(isSafeClickUrl, "Unsupported click URL protocol")
    )
    .max(9)
    .optional(),
  isActive: z.boolean().optional(),
  durationDays: z.number().int().min(1).max(3650).nullable().optional(),
  expireAt: z.string().trim().max(40).nullable().optional(),
});
