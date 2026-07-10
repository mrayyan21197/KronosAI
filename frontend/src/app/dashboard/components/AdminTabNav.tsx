"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const ADMIN_TABS = [
  { href: "/dashboard", label: "Pipeline" },
  { href: "/dashboard/jobs", label: "Position Inventory" },
  { href: "/dashboard/settings", label: "Organization Settings" },
] as const;

export function AdminTabNav() {
  const pathname = usePathname();

  return (
    <nav className="flex flex-wrap items-center gap-1 rounded-full border border-[#e5e5e0] bg-white/65 p-1 backdrop-blur-[20px]">
      {ADMIN_TABS.map((tab) => {
        const active =
          tab.href === "/dashboard"
            ? pathname === "/dashboard"
            : pathname === tab.href || pathname.startsWith(`${tab.href}/`);

        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "font-body rounded-full px-5 py-2 text-xs font-semibold tracking-wider uppercase transition-all duration-200 ease-linear",
              active
                ? "bg-[#0a0a0a] text-[#fafaf8]"
                : "bg-transparent text-[#737373] hover:text-[#0a0a0a]",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
