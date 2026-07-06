"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const ADMIN_TABS = [
  { href: "/dashboard/jobs", label: "Position Inventory" },
  { href: "/dashboard/settings", label: "Organization Settings" },
] as const;

export function AdminTabNav() {
  const pathname = usePathname();

  return (
    <nav className="flex flex-wrap gap-2">
      {ADMIN_TABS.map((tab) => {
        const active = pathname === tab.href;

        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "font-body rounded-full px-5 py-2.5 text-xs font-semibold tracking-wider uppercase transition-all duration-200 ease-linear",
              active
                ? "bg-[#0a0a0a] text-[#fafaf8]"
                : "border border-[#e5e5e0] bg-white text-[#0a0a0a] hover:bg-[#f5f5f0]",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
