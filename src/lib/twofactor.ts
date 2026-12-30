import { getRequiredEnv } from "./env";

interface TwoFactorApiResponse {
  Status: "Success" | "Error";
  Details: string;
}

const TWOFACTOR_BASE = "https://2factor.in/API/V1";

export async function sendTwoFactorOtp(phone: string): Promise<string> {
  const apiKey = getRequiredEnv("TWOFACTOR_API_KEY");
  const encodedPhone = encodeURIComponent(phone);
  const url = `${TWOFACTOR_BASE}/${encodeURIComponent(apiKey)}/SMS/${encodedPhone}/AUTOGEN`;

  const response = await fetch(url, {
    method: "GET",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`2Factor API HTTP ${response.status}`);
  }

  const data = (await response.json()) as TwoFactorApiResponse;
  if (data.Status !== "Success" || !data.Details) {
    throw new Error(data.Details || "Failed to send OTP via 2Factor");
  }

  return data.Details;
}

export async function verifyTwoFactorOtp(
  sessionId: string,
  otp: string
): Promise<{ valid: boolean; message: string }> {
  const apiKey = getRequiredEnv("TWOFACTOR_API_KEY");
  const url = `${TWOFACTOR_BASE}/${encodeURIComponent(apiKey)}/SMS/VERIFY/${encodeURIComponent(sessionId)}/${encodeURIComponent(otp)}`;

  const response = await fetch(url, {
    method: "GET",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`2Factor verify HTTP ${response.status}`);
  }

  const data = (await response.json()) as TwoFactorApiResponse;
  if (data.Status === "Success") {
    return { valid: true, message: data.Details };
  }

  return { valid: false, message: data.Details || "Invalid or expired OTP" };
}
