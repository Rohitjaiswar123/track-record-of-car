import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { getRequiredEnv } from "./env";

let supabaseAdmin: SupabaseClient | null = null;

function getSupabaseAdmin(): SupabaseClient {
  if (!supabaseAdmin) {
    supabaseAdmin = createClient(
      getRequiredEnv("SUPABASE_URL"),
      getRequiredEnv("SUPABASE_SERVICE_ROLE_KEY"),
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );
  }
  return supabaseAdmin;
}

function getBucketName(): string {
  return process.env.SUPABASE_STORAGE_BUCKET?.trim() || "vehicle-photos";
}

export async function uploadVehiclePhoto(
  buffer: Buffer,
  contentType: string,
  userId: string
): Promise<string> {
  const client = getSupabaseAdmin();
  const bucket = getBucketName();
  const ext = contentType === "image/png" ? "png" : contentType === "image/webp" ? "webp" : "jpg";
  const path = `${userId}/${Date.now()}-${crypto.randomUUID()}.${ext}`;

  const { error } = await client.storage.from(bucket).upload(path, buffer, {
    contentType,
    upsert: false,
  });

  if (error) {
    throw new Error(`Storage upload failed: ${error.message}`);
  }

  return path;
}

export async function createSignedPhotoUrl(
  photoPath: string | null
): Promise<string | null> {
  if (!photoPath) {
    return null;
  }
  const client = getSupabaseAdmin();
  const bucket = getBucketName();

  const { data, error } = await client.storage
    .from(bucket)
    .createSignedUrl(photoPath, 60 * 60); // 1 hour

  if (error || !data?.signedUrl) {
    return null;
  }
  return data.signedUrl;
}

export async function deleteVehiclePhoto(photoPath: string | null): Promise<void> {
  if (!photoPath) {
    return;
  }
  const client = getSupabaseAdmin();
  const bucket = getBucketName();
  await client.storage.from(bucket).remove([photoPath]);
}
