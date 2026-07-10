"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Bell, ChevronRight, RefreshCw, Search } from "lucide-react";
import { editorialEase } from "@/components/marketing/motion-config";

type AdminHeaderProps = {
  breadcrumb: string[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onRefresh?: () => void;
};

export function AdminHeader({
  breadcrumb,
  searchQuery,
  onSearchChange,
  onRefresh,
}: AdminHeaderProps) {
  const [searchFocused, setSearchFocused] = useState(false);

  return (
    <header className="sticky top-0 z-20 flex h-20 items-center gap-4 border-b border-[#e5e5e0] bg-[rgba(250,250,248,0.85)] px-6 backdrop-blur-xl md:px-8">
      <nav className="hidden min-w-0 items-center gap-1 md:flex">
        {breadcrumb.map((crumb, index) => {
          const isLast = index === breadcrumb.length - 1;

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

      <div className="mx-auto flex flex-1 justify-center">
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
            onChange={(event) => onSearchChange(event.target.value)}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            placeholder="Search tenants…"
            className="font-body h-11 w-full rounded-full border border-[#e5e5e0] bg-white pr-4 pl-11 text-sm text-[#333333] outline-none transition-all focus:ring-2 focus:ring-[#0a0a0a]"
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <motion.button
          type="button"
          whileHover={{ scale: 1.1, rotate: 12 }}
          transition={{ duration: 0.35, ease: editorialEase }}
          onClick={onRefresh}
          className="flex size-10 items-center justify-center rounded-full border border-[#e5e5e0] bg-white text-[#737373] hover:text-[#0a0a0a]"
          aria-label="Refresh platform data"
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
    </header>
  );
}
