"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ShieldAlert } from "lucide-react";
import { useAuthStore } from "@/store/auth.store";

export default function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const isLoading = useAuthStore((state) => state.isLoading);
  const hasCheckedSession = useAuthStore((state) => state.hasCheckedSession);

  useEffect(() => {
    if (!hasCheckedSession || isLoading) {
      return;
    }

    if (user === null) {
      router.replace("/login");
      return;
    }

    if (user.role !== "super_admin") {
      toast.error("Super-Admin clearance required for this console");
      router.replace("/dashboard");
    }
  }, [user, isLoading, hasCheckedSession, router]);

  if (!hasCheckedSession || isLoading || user === null) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fafaf8]">
        <div className="relative h-px w-24 overflow-hidden bg-[#e5e5e0]">
          <span className="absolute inset-y-0 left-0 w-1/2 animate-[shimmer_1.2s_ease-in-out_infinite] bg-[#0a0a0a]" />
        </div>
      </div>
    );
  }

  if (user.role !== "super_admin") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fafaf8] px-6">
        <div className="shadow-floating max-w-md rounded-[32px] border border-[#e5e5e0] bg-white p-10 text-center">
          <ShieldAlert
            size={32}
            className="mx-auto mb-4 text-[#737373]"
            strokeWidth={1.5}
          />
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-[#0a0a0a] uppercase">
            Access Denied
          </h1>
          <p className="font-body mt-3 text-sm text-[#737373]">
            This root console is restricted to verified Super-Admin accounts.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
