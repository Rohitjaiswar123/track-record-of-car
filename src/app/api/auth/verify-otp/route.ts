import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, gt } from "drizzle-orm";
import { getDb } from "@/db";
import { otpRequests, users } from "@/db/schema";
import { verifyOtpSchema } from "@/lib/validation";
import { verifyTwoFactorOtp } from "@/lib/twofactor";
import { setSessionCookie } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = verifyOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    const { phone, otp } = parsed.data;
    const db = getDb();

    const [latestOtp] = await db
      .select()
      .from(otpRequests)
      .where(
        and(
          eq(otpRequests.phone, phone),
          eq(otpRequests.verified, false),
          gt(otpRequests.expiresAt, new Date())
        )
      )
      .orderBy(desc(otpRequests.createdAt))
      .limit(1);

    if (!latestOtp) {
      return NextResponse.json(
        { error: "No active OTP found. Please request a new OTP." },
        { status: 400 }
      );
    }

    const verification = await verifyTwoFactorOtp(
      latestOtp.twoFactorSessionId,
      otp
    );

    if (!verification.valid) {
      return NextResponse.json(
        { error: verification.message || "Invalid OTP" },
        { status: 401 }
      );
    }

    await db
      .update(otpRequests)
      .set({ verified: true })
      .where(eq(otpRequests.id, latestOtp.id));

    const [existingUser] = await db
      .select()
      .from(users)
      .where(eq(users.phone, phone))
      .limit(1);

    let user = existingUser;
    if (!user) {
      const [inserted] = await db
        .insert(users)
        .values({ phone })
        .returning();
      user = inserted;
    }

    await setSessionCookie({ userId: user.id, phone: user.phone });

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        phone: user.phone,
        name: user.name,
      },
    });
  } catch (error) {
    console.error("verify-otp error:", error);
    return NextResponse.json(
      { error: "Unable to verify OTP right now." },
      { status: 500 }
    );
  }
}
