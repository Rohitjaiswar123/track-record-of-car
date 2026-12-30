import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { getDb } from "@/db";
import { vehicleRecords } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { createRecordSchema } from "@/lib/validation";
import { createSignedPhotoUrl } from "@/lib/supabase";

export async function GET(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";
    const db = getDb();

    const baseFilter = eq(vehicleRecords.userId, user.userId);
    const whereClause = query
      ? and(
          baseFilter,
          or(
            ilike(vehicleRecords.vehicleNumber, `%${query}%`),
            ilike(vehicleRecords.phone, `%${query}%`),
            ilike(vehicleRecords.personName, `%${query}%`)
          )
        )
      : baseFilter;

    const rows = await db
      .select()
      .from(vehicleRecords)
      .where(whereClause)
      .orderBy(desc(vehicleRecords.createdAt))
      .limit(100);

    const records = await Promise.all(
      rows.map(async (row) => ({
        ...row,
        photoUrl: await createSignedPhotoUrl(row.photoPath),
      }))
    );

    return NextResponse.json({ records });
  } catch (error) {
    console.error("GET /api/records error:", error);
    return NextResponse.json(
      { error: "Failed to load records" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const parsed = createRecordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid record data" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const db = getDb();

    const [created] = await db
      .insert(vehicleRecords)
      .values({
        userId: user.userId,
        personName: data.personName,
        phone: data.phone,
        vehicleType: data.vehicleType,
        vehicleNumber: data.vehicleNumber,
        photoPath: data.photoPath ?? null,
        details: data.details || null,
      })
      .returning();

    const photoUrl = await createSignedPhotoUrl(created.photoPath);

    return NextResponse.json(
      { record: { ...created, photoUrl } },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/records error:", error);
    return NextResponse.json(
      { error: "Failed to save record" },
      { status: 500 }
    );
  }
}
