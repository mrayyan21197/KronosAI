"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Briefcase,
  KanbanSquare,
  Settings2,
  Shield,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth.store";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Recruitment Pipeline", icon: KanbanSquare },
  { href: "/dashboard/jobs", label: "Position Inventory", icon: Briefcase },
  { href: "/dashboard/settings", label: "Org Settings", icon: Settings2 },
] as const;

export function HrSidebar() {
  const pathname = usePathname();
  const user = useAuthStore((state) => state.user);
  const organization = useAuthStore((state) => state.organization);
  const logout = useAuthStore((state) => state.logout);

  return (
    <aside className="fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-[#e5e5e0] bg-[#f5f5f0] max-lg:hidden">
      <div className="px-6 py-7">
        <p className="font-body text-[10px] font-bold tracking-[0.25em] text-[#737373] uppercase">
          Productivity OS
        </p>
        <h1 className="font-heading mt-2 text-2xl font-extrabold tracking-tight text-[#0a0a0a]">
          Kronos HR
        </h1>
        <p className="font-body mt-2 truncate text-xs text-[#737373]">
          {organization?.name ?? "Workspace"}
        </p>
      </div>

      <nav className="flex flex-1 flex-col gap-1 px-3">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "font-body flex items-center gap-3 rounded-xl px-4 py-3 text-[10px] font-bold tracking-[0.15em] uppercase transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]",
                active
                  ? "shadow-floating border-r-[3px] border-r-[#0a0a0a] bg-white text-[#0a0a0a]"
                  : "text-[#737373] hover:bg-white/70 hover:text-[#0a0a0a]",
              )}
            >
              <Icon size={16} strokeWidth={1.75} />
              {item.label}
            </Link>
          );
        })}

        {user?.role === "super_admin" && (
          <Link
            href="/admin/dashboard"
            className="font-body mt-2 flex items-center gap-3 rounded-xl px-4 py-3 text-[10px] font-bold tracking-[0.15em] text-[#1351AA] uppercase transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:bg-white/70"
          >
            <Shield size={16} strokeWidth={1.75} />
            Platform Console
          </Link>
        )}
      </nav>

      <div className="border-t border-[#e5e5e0] p-4">
        <div className="shadow-floating rounded-[24px] border border-[#e5e5e0] bg-white p-4">
          <p className="font-heading text-sm font-extrabold tracking-tight text-[#0a0a0a]">
            {user?.name ?? "User"}
          </p>
          <p className="font-body mt-1 truncate text-xs text-[#737373]">
            {user?.email}
          </p>
          <span className="font-body mt-3 inline-flex rounded-full bg-[#0a0a0a] px-2.5 py-1 text-[10px] font-bold tracking-[0.15em] text-[#fafaf8] uppercase">
            {user?.role ?? "hr"}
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
