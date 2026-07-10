"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Bell, ChevronRight, Plus, RefreshCw, Search } from "lucide-react";
import { editorialEase } from "@/components/marketing/motion-config";
import { useHrShell } from "./hr-shell-context";

const ROUTE_META: Record<
  string,
  { title: string; crumbs: string[]; searchPlaceholder?: string }
> = {
  "/dashboard": {
    title: "Recruitment Pipeline",
    crumbs: ["Productivity OS", "HR Workspace", "Pipeline"],
    searchPlaceholder: "Search candidates…",
  },
  "/dashboard/jobs": {
    title: "Position Inventory",
    crumbs: ["Productivity OS", "HR Workspace", "Jobs"],
    searchPlaceholder: "Search positions…",
  },
  "/dashboard/settings": {
    title: "Organization Settings",
    crumbs: ["Productivity OS", "HR Workspace", "Settings"],
  },
};

type HrHeaderProps = {
  onPrimaryAction?: () => void;
  primaryActionLabel?: string;
};

export function HrHeader({
  onPrimaryAction,
  primaryActionLabel,
}: HrHeaderProps) {
  const pathname = usePathname();
  const { searchQuery, setSearchQuery, triggerRefresh } = useHrShell();
  const [searchFocused, setSearchFocused] = useState(false);

  useEffect(() => {
    setSearchQuery("");
  }, [pathname, setSearchQuery]);

  const meta = useMemo(() => {
    if (pathname.startsWith("/dashboard/jobs")) {
      return ROUTE_META["/dashboard/jobs"];
    }
    if (pathname.startsWith("/dashboard/settings")) {
      return ROUTE_META["/dashboard/settings"];
    }
    return ROUTE_META["/dashboard"];
  }, [pathname]);

  const showSearch = meta.searchPlaceholder !== undefined;

  return (
    <header className="sticky top-0 z-20 border-b border-[#e5e5e0] bg-[rgba(250,250,248,0.85)] backdrop-blur-xl">
      <div className="flex h-20 items-center gap-4 px-6 md:px-8">
        <nav className="hidden min-w-0 items-center gap-1 lg:flex">
          {meta.crumbs.map((crumb, index) => {
            const isLast = index === meta.crumbs.length - 1;

            return (
              <span key={`${crumb}-${index}`} className="flex items-center gap-1">
                {index > 0 && (
                  <ChevronRight size={12} className="text-[#737373]" />
                )}
                <span
                  className={
                    isLast
                      ? "font-body text-[10px] font-bold tracking-[0.15em] text-[#0a0a0a] uppercase"
                      : "font-body text-[10px] font-bold tracking-[0.15em] text-[#737373] uppercase"
                  }
                >
                  {crumb}
                </span>
              </span>
            );
          })}
        </nav>

        <div className="min-w-0 flex-1 lg:hidden">
          <p className="font-heading truncate text-lg font-extrabold tracking-tight text-[#0a0a0a]">
            {meta.title}
          </p>
        </div>

        {showSearch && (
          <div className="mx-auto hidden flex-1 justify-center md:flex">
            <div
              className={`relative transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                searchFocused ? "w-80" : "w-64"
              }`}
            >
              <Search
                size={16}
                className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[#737373]"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                placeholder={meta.searchPlaceholder}
                className="font-body h-11 w-full rounded-full border border-[#e5e5e0] bg-white pr-4 pl-11 text-sm text-[#333333] outline-none transition-all focus:ring-2 focus:ring-[#0a0a0a]"
              />
            </div>
          </div>
        )}

        <div className="ml-auto flex items-center gap-2">
          {onPrimaryAction !== undefined && primaryActionLabel !== undefined && (
            <button
              type="button"
              onClick={onPrimaryAction}
              className="font-body hidden items-center gap-2 rounded-full bg-[#0a0a0a] px-5 py-2.5 text-[10px] font-bold tracking-[0.15em] text-[#fafaf8] uppercase sm:inline-flex"
            >
              <Plus size={14} />
              {primaryActionLabel}
            </button>
          )}
          <motion.button
            type="button"
            whileHover={{ scale: 1.1, rotate: 12 }}
            transition={{ duration: 0.35, ease: editorialEase }}
            onClick={triggerRefresh}
            className="flex size-10 items-center justify-center rounded-full border border-[#e5e5e0] bg-white text-[#737373] hover:text-[#0a0a0a]"
            aria-label="Refresh workspace data"
          >
            <RefreshCw size={16} strokeWidth={1.75} />
          </motion.button>
          <motion.button
            type="button"
            whileHover={{ scale: 1.1, rotate: 12 }}
            transition={{ duration: 0.35, ease: editorialEase }}
            className="flex size-10 items-center justify-center rounded-full border border-[#e5e5e0] bg-white text-[#737373] hover:text-[#0a0a0a]"
            aria-label="Notifications"
          >
            <Bell size={16} strokeWidth={1.75} />
          </motion.button>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto border-t border-[#e5e5e0] px-4 py-3 lg:hidden">
        <Link
          href="/dashboard"
          className={`font-body shrink-0 rounded-full px-4 py-2 text-[10px] font-bold tracking-[0.15em] uppercase ${
            pathname === "/dashboard"
              ? "bg-[#0a0a0a] text-[#fafaf8]"
              : "border border-[#e5e5e0] bg-white text-[#737373]"
          }`}
        >
          Pipeline
        </Link>
        <Link
          href="/dashboard/jobs"
          className={`font-body shrink-0 rounded-full px-4 py-2 text-[10px] font-bold tracking-[0.15em] uppercase ${
            pathname.startsWith("/dashboard/jobs")
              ? "bg-[#0a0a0a] text-[#fafaf8]"
              : "border border-[#e5e5e0] bg-white text-[#737373]"
          }`}
        >
          Jobs
        </Link>
        <Link
          href="/dashboard/settings"
          className={`font-body shrink-0 rounded-full px-4 py-2 text-[10px] font-bold tracking-[0.15em] uppercase ${
            pathname.startsWith("/dashboard/settings")
              ? "bg-[#0a0a0a] text-[#fafaf8]"
              : "border border-[#e5e5e0] bg-white text-[#737373]"
          }`}
        >
          Settings
        </Link>
        {onPrimaryAction !== undefined && primaryActionLabel !== undefined && (
          <button
            type="button"
            onClick={onPrimaryAction}
            className="font-body shrink-0 rounded-full bg-[#0a0a0a] px-4 py-2 text-[10px] font-bold tracking-[0.15em] text-[#fafaf8] uppercase"
          >
            {primaryActionLabel}
          </button>
        )}
      </div>
    </header>
  );
}
