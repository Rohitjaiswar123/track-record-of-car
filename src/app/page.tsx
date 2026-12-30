import { Suspense } from "react";
import { getSessionUser } from "@/lib/auth";
import OtpLoginForm from "@/components/OtpLoginForm";
import DashboardClient from "@/components/DashboardClient";

async function AuthGate() {
  const user = await getSessionUser();

  if (!user) {
    return <OtpLoginForm />;
  }

  return <DashboardClient userPhone={user.phone} />;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
          Loading...
        </div>
      }
    >
      <AuthGate />
    </Suspense>
  );
}
