import { NextRequest, NextResponse } from "next/server";
import { and, eq, gte, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { otpRequests } from "@/db/schema";
import { sendOtpSchema } from "@/lib/validation";
import { sendTwoFactorOtp } from "@/lib/twofactor";

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_OTP_PER_WINDOW = 3;
const OTP_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = sendOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid phone number" },
        { status: 400 }
      );
    }

    const { phone } = parsed.data;
    const db = getDb();
    const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MS);

    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(otpRequests)
      .where(
        and(
          eq(otpRequests.phone, phone),
          gte(otpRequests.createdAt, windowStart)
        )
      );

    if (count >= MAX_OTP_PER_WINDOW) {
      return NextResponse.json(
        { error: "Too many OTP requests. Please wait a few minutes." },
        { status: 429 }
      );
    }

    const sessionId = await sendTwoFactorOtp(phone);
    const ipAddress =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;

    await db.insert(otpRequests).values({
      phone,
      twoFactorSessionId: sessionId,
      expiresAt: new Date(Date.now() + OTP_EXPIRY_MS),
      ipAddress,
    });

    return NextResponse.json({
      success: true,
      message: "OTP sent successfully",
    });
  } catch (error) {
    console.error("send-otp error:", error);
    return NextResponse.json(
      { error: "Unable to send OTP right now. Check server configuration." },
      { status: 500 }
    );
  }
}
