"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuthStore } from "@/store/auth.store";
import DashboardLoading from "./loading";
import { HrShellProvider } from "./components/hr-shell-context";
import { HrSidebar } from "./components/HrSidebar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const isLoading = useAuthStore((state) => state.isLoading);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const hasCheckedSession = useAuthStore((state) => state.hasCheckedSession);

  useEffect(() => {
    if (hasCheckedSession && !isLoading && !isAuthenticated) {
      router.replace("/login");
    }
  }, [hasCheckedSession, isLoading, isAuthenticated, router]);

  if (!hasCheckedSession || isLoading || user === null) {
    return <DashboardLoading />;
  }

  return (
    <HrShellProvider>
      <div className="font-body min-h-screen bg-[#fafaf8] text-[#0a0a0a]">
        <HrSidebar />
        <div className="flex min-h-screen flex-col lg:pl-64">{children}</div>
      </div>
    </HrShellProvider>
  );
}
