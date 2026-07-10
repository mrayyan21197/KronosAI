"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { editorialEase } from "@/components/marketing/motion-config";

type SpringToggleProps = {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  "aria-label"?: string;
};

export function SpringToggle({
  checked,
  onCheckedChange,
  disabled = false,
  "aria-label": ariaLabel,
}: SpringToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "relative h-6 w-11 shrink-0 rounded-full border border-transparent transition-colors duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] focus-visible:ring-2 focus-visible:ring-[#0a0a0a] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
        checked ? "bg-[#047857]" : "bg-[#e5e5e0]",
      )}
    >
      <motion.span
        layout
        animate={{
          x: checked ? 20 : 2,
          scale: checked ? 1.1 : 1,
        }}
        transition={{ duration: 0.4, ease: editorialEase }}
        className="absolute top-[3px] block size-[18px] rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.2)]"
      />
    </button>
  );
}
