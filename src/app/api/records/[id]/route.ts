import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { vehicleRecords } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { deleteVehiclePhoto } from "@/lib/supabase";

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const db = getDb();

    const [deleted] = await db
      .delete(vehicleRecords)
      .where(
        and(eq(vehicleRecords.id, id), eq(vehicleRecords.userId, user.userId))
      )
      .returning();

    if (!deleted) {
      return NextResponse.json({ error: "Record not found" }, { status: 404 });
    }

    if (deleted.photoPath) {
      await deleteVehiclePhoto(deleted.photoPath).catch((err) => {
        console.error("Failed to delete photo from storage:", err);
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/records/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete record" },
      { status: 500 }
    );
  }
}
