import { z } from "zod";

/**
 * Normalizes a phone number to E.164 format.
 * 10-digit numbers are assumed to be Indian (+91).
 */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) {
    return digits;
  }
  if (digits.length === 10) {
    return `+91${digits}`;
  }
  if (digits.length === 12 && digits.startsWith("91")) {
    return `+${digits}`;
  }
  return `+${digits}`;
}

/**
 * Normalizes a vehicle plate number (uppercase, no spaces or hyphens).
 */
export function normalizeVehicleNumber(raw: string): string {
  return raw.replace(/[\s-]+/g, "").toUpperCase();
}

export const phoneSchema = z
  .string()
  .trim()
  .transform(normalizePhone)
  .refine((val) => /^\+[1-9]\d{9,14}$/.test(val), {
    message: "Enter a valid 10-digit or international phone number",
  });

export const sendOtpSchema = z.object({
  phone: phoneSchema,
});

export const verifyOtpSchema = z.object({
  phone: phoneSchema,
  otp: z
    .string()
    .trim()
    .regex(/^\d{4,8}$/, "OTP must be 4 to 8 digits"),
});

export const createRecordSchema = z.object({
  personName: z
    .string()
    .trim()
    .min(2, "Person name must be at least 2 characters")
    .max(120, "Person name is too long"),
  phone: phoneSchema,
  vehicleType: z.enum(["car", "bike"]),
  vehicleNumber: z
    .string()
    .trim()
    .transform(normalizeVehicleNumber)
    .refine((val) => /^[A-Z0-9]{4,15}$/.test(val), {
      message: "Enter a valid car or bike registration number",
    }),
  photoPath: z.string().trim().max(500).nullable().optional(),
  details: z.string().trim().max(1000).nullable().optional(),
});
