"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  LayoutDashboard,
  ScrollText,
  Settings2,
  UserPlus,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth.store";

const NAV_ITEMS = [
  { id: "overview", label: "Platform Overview", href: "/admin/dashboard", icon: LayoutDashboard },
  { id: "directory", label: "Tenant Directory", href: "/admin/dashboard#directory", icon: Building2 },
  { id: "activity", label: "System Activity", href: "/admin/dashboard#activity", icon: ScrollText },
  { id: "workspace", label: "HR Workspace", href: "/dashboard", icon: Settings2 },
] as const;

type AdminSidebarProps = {
  activeSection?: "overview" | "directory" | "activity" | "provision";
  onNavigate?: (section: "overview" | "directory" | "activity" | "provision") => void;
  onCreateHr?: () => void;
};

export function AdminSidebar({
  activeSection = "overview",
  onNavigate,
  onCreateHr,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  return (
      <aside className="fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-[#e5e5e0] bg-[#f5f5f0] max-lg:hidden">
      <div className="px-6 py-7">
        <p className="font-body text-[10px] font-bold tracking-[0.25em] text-[#737373] uppercase">
          Configuration Engine
        </p>
        <h1 className="font-heading mt-2 text-2xl font-extrabold tracking-tight text-[#0a0a0a]">
          Kronos Admin
        </h1>
      </div>

      <nav className="flex flex-1 flex-col gap-1 px-3">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isHash = item.href.includes("#");
          const sectionId = isHash
            ? (item.href.split("#")[1] as "directory" | "activity")
            : item.id === "overview"
              ? "overview"
              : null;

          const active =
            item.href === "/dashboard"
              ? false
              : sectionId !== null
                ? activeSection === sectionId ||
                  (sectionId === "overview" &&
                    activeSection === "overview" &&
                    pathname.startsWith("/admin/dashboard"))
                : false;

          if (item.href === "/dashboard") {
            return (
              <Link
                key={item.id}
                href={item.href}
                className="font-body flex items-center gap-3 rounded-xl px-4 py-3 text-[10px] font-bold tracking-[0.15em] text-[#737373] uppercase transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:bg-white/70 hover:text-[#0a0a0a]"
              >
                <Icon size={16} strokeWidth={1.75} />
                {item.label}
              </Link>
            );
          }

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (sectionId !== null) {
                  onNavigate?.(sectionId);
                  const el = document.getElementById(sectionId);
                  el?.scrollIntoView({ behavior: "smooth", block: "start" });
                }
              }}
              className={cn(
                "font-body flex items-center gap-3 rounded-xl px-4 py-3 text-left text-[10px] font-bold tracking-[0.15em] uppercase transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]",
                active
                  ? "shadow-floating border-r-[3px] border-r-[#0a0a0a] bg-white text-[#0a0a0a]"
                  : "text-[#737373] hover:bg-white/70 hover:text-[#0a0a0a]",
              )}
            >
              <Icon size={16} strokeWidth={1.75} />
              {item.label}
            </button>
          );
        })}

        <button
          type="button"
          onClick={onCreateHr}
          className="font-body mt-2 flex items-center gap-3 rounded-xl px-4 py-3 text-left text-[10px] font-bold tracking-[0.15em] text-[#1351AA] uppercase transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:bg-white/70"
        >
          <UserPlus size={16} strokeWidth={1.75} />
          Create HR Account
        </button>
      </nav>

      <div className="border-t border-[#e5e5e0] p-4">
        <div className="shadow-floating rounded-[24px] border border-[#e5e5e0] bg-white p-4">
          <p className="font-heading text-sm font-extrabold tracking-tight text-[#0a0a0a]">
            {user?.name ?? "Administrator"}
          </p>
          <p className="font-body mt-1 truncate text-xs text-[#737373]">
            {user?.email}
          </p>
          <span className="font-body mt-3 inline-flex rounded-full bg-[#0a0a0a] px-2.5 py-1 text-[10px] font-bold tracking-[0.15em] text-[#fafaf8] uppercase">
            super_admin
          </span>
          <button
            type="button"
            onClick={() => void logout()}
            className="font-body mt-4 w-full rounded-full border border-[#e5e5e0] px-3 py-2 text-[10px] font-bold tracking-[0.15em] text-[#737373] uppercase transition-colors hover:text-[#0a0a0a]"
          >
            Sign Out
          </button>
        </div>
      </div>
    </aside>
  );
}
